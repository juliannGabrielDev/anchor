import { randomBytes } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import {
  STAGING_BASIC_PASSWORD_ENV,
  STAGING_BASIC_USERNAME,
  STAGING_SERVICE_TOKEN_ENV,
  createStagingGateHandler,
  isValidStagingSecret,
} from '../scripts/staging-gate.mjs';

const SYNTHETIC_PASSWORD = randomBytes(32).toString('base64url');
const SYNTHETIC_SERVICE_TOKEN = randomBytes(32).toString('base64url');

function basicAuth(username: string, password: string): string {
  return `Basic ${Buffer.from(`${username}:${password}`, 'utf8').toString('base64')}`;
}

function makeEnv(overrides: Record<string, unknown> = {}) {
  return {
    [STAGING_BASIC_PASSWORD_ENV]: SYNTHETIC_PASSWORD,
    [STAGING_SERVICE_TOKEN_ENV]: SYNTHETIC_SERVICE_TOKEN,
    ...overrides,
  };
}

describe('staging admission gate', () => {
  it('validates secret bindings strictly', () => {
    expect(isValidStagingSecret(SYNTHETIC_PASSWORD)).toBe(true);
    expect(isValidStagingSecret('')).toBe(false);
    expect(isValidStagingSecret('short-secret')).toBe(false);
    expect(isValidStagingSecret(` ${SYNTHETIC_PASSWORD}`)).toBe(false);
    expect(isValidStagingSecret(`${SYNTHETIC_PASSWORD}\n`)).toBe(false);
    expect(isValidStagingSecret(undefined)).toBe(false);
  });

  it('denies all requests with 503 non-cacheable when either secret is missing or invalid', async () => {
    const delegate = { fetch: vi.fn(() => new Response('secret app')) };
    const handler = createStagingGateHandler(delegate);

    for (const env of [
      {},
      { [STAGING_BASIC_PASSWORD_ENV]: SYNTHETIC_PASSWORD },
      { [STAGING_SERVICE_TOKEN_ENV]: SYNTHETIC_SERVICE_TOKEN },
      makeEnv({ [STAGING_BASIC_PASSWORD_ENV]: 'too-short' }),
      makeEnv({ [STAGING_SERVICE_TOKEN_ENV]: `${SYNTHETIC_SERVICE_TOKEN} ` }),
    ]) {
      const resGet = await handler.fetch(
        new Request('https://staging.example/', {
          headers: { authorization: basicAuth(STAGING_BASIC_USERNAME, SYNTHETIC_PASSWORD) },
        }),
        env,
      );
      expect(resGet.status).toBe(503);
      expect(resGet.headers.get('cache-control')).toBe('private, no-store');
      expect(resGet.headers.get('pragma')).toBe('no-cache');
      expect(await resGet.text()).toBe('Staging perimeter unavailable.\n');

      const resHead = await handler.fetch(
        new Request('https://staging.example/_app/immutable/app.js', {
          method: 'HEAD',
          headers: { 'x-anchor-staging-token': SYNTHETIC_SERVICE_TOKEN },
        }),
        env,
      );
      expect(resHead.status).toBe(503);
      expect(await resHead.text()).toBe('');
    }

    expect(delegate.fetch).not.toHaveBeenCalled();
  });

  it('rejects anonymous, wrong, malformed, oversized, and spoofed browser requests', async () => {
    const delegate = { fetch: vi.fn(() => new Response('secret app')) };
    const handler = createStagingGateHandler(delegate);
    const env = makeEnv();

    const cases: Array<{ url: string; headers?: Record<string, string>; method?: string }> = [
      { url: 'https://staging.example/' },
      { url: 'https://staging.example/?lang=es' },
      { url: 'https://staging.example/api/auth/callback/google' },
      { url: 'https://staging.example/.well-known/openid-configuration' },
      { url: 'https://staging.example/oauth/token', method: 'POST' },
      { url: 'https://staging.example/_app/immutable/assets/0.css' },
      {
        url: 'https://staging.example/',
        headers: {
          'cf-access-jwt-assertion': 'spoofed',
          'x-forwarded-for': '127.0.0.1',
          'x-anchor-bypass': 'true',
        },
      },
      {
        url: 'https://staging.example/',
        headers: { authorization: basicAuth('wrong-user', SYNTHETIC_PASSWORD) },
      },
      {
        url: 'https://staging.example/',
        headers: { authorization: basicAuth(STAGING_BASIC_USERNAME, 'wrong-password') },
      },
      {
        url: 'https://staging.example/',
        headers: { authorization: 'Bearer not-basic' },
      },
      {
        url: 'https://staging.example/',
        headers: { authorization: 'Basic !!!not-base64!!!' },
      },
      {
        url: 'https://staging.example/',
        headers: { authorization: `Basic ${Buffer.from('no-colon').toString('base64')}` },
      },
      {
        url: 'https://staging.example/',
        headers: {
          authorization: `${basicAuth(STAGING_BASIC_USERNAME, SYNTHETIC_PASSWORD)}, ${basicAuth(STAGING_BASIC_USERNAME, SYNTHETIC_PASSWORD)}`,
        },
      },
      {
        url: 'https://staging.example/',
        headers: { authorization: `Basic ${'A'.repeat(4200)}` },
      },
    ];

    for (const c of cases) {
      const res = await handler.fetch(
        new Request(c.url, { method: c.method ?? 'GET', headers: c.headers }),
        env,
      );
      expect(res.status).toBe(401);
      expect(res.headers.get('www-authenticate')).toBe(
        'Basic realm="Anchor Staging", charset="UTF-8"',
      );
      expect(res.headers.get('cache-control')).toBe('private, no-store');
      expect(res.headers.get('vary')).toContain('Authorization');
      expect(res.headers.get('vary')).toContain('X-Anchor-Staging-Token');
    }

    expect(delegate.fetch).not.toHaveBeenCalled();
  });

  it('allows valid Basic auth, strips perimeter Authorization, and overrides cache headers', async () => {
    let seenAuth: string | null = 'unset';
    const delegate = {
      fetch: vi.fn((req: Request) => {
        seenAuth = req.headers.get('authorization');
        return new Response('asset-body', {
          status: 200,
          headers: {
            'cache-control': 'public, max-age=31536000, immutable',
            vary: 'Accept-Encoding',
          },
        });
      }),
    };
    const handler = createStagingGateHandler(delegate);
    const env = makeEnv();

    const authorized = await handler.fetch(
      new Request('https://staging.example/_app/immutable/assets/0.css', {
        headers: { authorization: basicAuth(STAGING_BASIC_USERNAME, SYNTHETIC_PASSWORD) },
      }),
      env,
    );
    expect(authorized.status).toBe(200);
    expect(seenAuth).toBeNull();
    expect(authorized.headers.get('cache-control')).toBe('private, no-store');
    expect(authorized.headers.get('pragma')).toBe('no-cache');
    expect(authorized.headers.get('vary')).toBe(
      'Accept-Encoding, Authorization, X-Anchor-Staging-Token',
    );
    expect(await authorized.text()).toBe('asset-body');

    // Repeat anonymous request immediately after authorized request must still be rejected.
    const anonymous = await handler.fetch(
      new Request('https://staging.example/_app/immutable/assets/0.css'),
      env,
    );
    expect(anonymous.status).toBe(401);
    expect(anonymous.headers.get('cache-control')).toBe('private, no-store');
  });

  it('allows valid service token, strips it, and preserves OAuth Authorization unchanged', async () => {
    let seenServiceHeader: string | null = 'unset';
    let seenAuthHeader: string | null = 'unset';
    const oauthBasic = basicAuth('oidc-client-id', 'oidc-client-secret');

    const delegate = {
      fetch: vi.fn((req: Request) => {
        seenServiceHeader = req.headers.get('x-anchor-staging-token');
        seenAuthHeader = req.headers.get('authorization');
        return new Response('token-response', { status: 200 });
      }),
    };
    const handler = createStagingGateHandler(delegate);
    const env = makeEnv();

    const res = await handler.fetch(
      new Request('https://staging.example/oauth/token', {
        method: 'POST',
        headers: {
          'x-anchor-staging-token': SYNTHETIC_SERVICE_TOKEN,
          authorization: oauthBasic,
        },
        body: 'grant_type=authorization_code',
      }),
      env,
    );

    expect(res.status).toBe(200);
    expect(seenServiceHeader).toBeNull();
    expect(seenAuthHeader).toBe(oauthBasic);
    expect(res.headers.get('cache-control')).toBe('private, no-store');
  });

  it('rejects invalid, empty, duplicated, or oversized service tokens without falling back to valid Basic', async () => {
    const delegate = { fetch: vi.fn(() => new Response('secret app')) };
    const handler = createStagingGateHandler(delegate);
    const env = makeEnv();

    for (const token of [
      '',
      'wrong-token',
      `${SYNTHETIC_SERVICE_TOKEN}, ${SYNTHETIC_SERVICE_TOKEN}`,
      `${SYNTHETIC_SERVICE_TOKEN} extra`,
      'x'.repeat(4200),
    ]) {
      const res = await handler.fetch(
        new Request('https://staging.example/', {
          headers: {
            'x-anchor-staging-token': token,
            authorization: basicAuth(STAGING_BASIC_USERNAME, SYNTHETIC_PASSWORD),
          },
        }),
        env,
      );
      expect(res.status).toBe(401);
      expect(res.headers.get('www-authenticate')).toBeNull();
      expect(res.headers.get('cache-control')).toBe('private, no-store');
    }

    expect(delegate.fetch).not.toHaveBeenCalled();
  });
});
