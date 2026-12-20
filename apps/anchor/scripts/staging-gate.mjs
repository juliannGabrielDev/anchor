export const STAGING_BASIC_USERNAME = 'anchor-staging';
export const STAGING_SERVICE_HEADER = 'x-anchor-staging-token';
export const STAGING_BASIC_REALM = 'Anchor Staging';
export const STAGING_BASIC_PASSWORD_ENV = 'ANCHOR_STAGING_BASIC_PASSWORD';
export const STAGING_SERVICE_TOKEN_ENV = 'ANCHOR_STAGING_SERVICE_TOKEN';
export const STAGING_MIN_SECRET_LENGTH = 32;
export const STAGING_MAX_HEADER_LENGTH = 4096;

const STAGING_NO_STORE = 'private, no-store';
const BASIC_HEADER_PATTERN = /^Basic ([A-Za-z0-9+/]+={0,2})$/;
const INVALID_TOKEN_PATTERN = /[\s,\r\n\0]/;
const INVALID_SECRET_PATTERN = /[\r\n\0]/;
const REQUIRED_VARY_TOKENS = ['Authorization', 'X-Anchor-Staging-Token'];

/**
 * Validates that a runtime secret binding is present, printable, untrimmed-free,
 * and meets the minimum entropy length requirement.
 *
 * @param {unknown} value
 * @returns {value is string}
 */
export function isValidStagingSecret(value) {
  return (
    typeof value === 'string' &&
    value.length >= STAGING_MIN_SECRET_LENGTH &&
    value.trim() === value &&
    !INVALID_SECRET_PATTERN.test(value)
  );
}

/**
 * Compares two strings via SHA-256 digests using a native constant-time
 * comparison API (`crypto.subtle.timingSafeEqual` on Cloudflare Workers, or
 * `node:crypto`'s `timingSafeEqual` under Node/Vitest).
 *
 * @param {string} candidate
 * @param {string} expected
 * @returns {Promise<boolean>}
 */
async function sha256Equal(candidate, expected) {
  const encoder = new TextEncoder();
  const [digestA, digestB] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(candidate)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]);
  const bytesA = new Uint8Array(digestA);
  const bytesB = new Uint8Array(digestB);
  if (bytesA.length !== bytesB.length) {
    return false;
  }

  const subtle =
    /** @type {SubtleCrypto & { timingSafeEqual?: (a: BufferSource, b: BufferSource) => boolean }} */ (
      crypto.subtle
    );
  if (typeof subtle.timingSafeEqual === 'function') {
    return subtle.timingSafeEqual(bytesA, bytesB);
  }

  const { timingSafeEqual } = await import('node:crypto');
  return timingSafeEqual(bytesA, bytesB);
}

/**
 * @param {Headers} headers
 */
function applyVaryTokens(headers) {
  const existing = headers.get('vary');
  const seen = new Set();
  const result = [];

  if (existing) {
    for (const part of existing.split(',')) {
      const token = part.trim();
      if (!token) continue;
      const lower = token.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        result.push(token);
      }
    }
  }

  for (const token of REQUIRED_VARY_TOKENS) {
    const lower = token.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      result.push(token);
    }
  }

  headers.set('vary', result.join(', '));
}

/**
 * @param {number} status
 * @param {string} message
 * @param {string} method
 * @param {{ challengeBasic?: boolean }} [options]
 * @returns {Response}
 */
function buildGateErrorResponse(status, message, method, options = {}) {
  const headers = new Headers({
    'content-type': 'text/plain; charset=utf-8',
    'cache-control': STAGING_NO_STORE,
    pragma: 'no-cache',
  });
  applyVaryTokens(headers);

  if (options.challengeBasic) {
    headers.set('www-authenticate', `Basic realm="${STAGING_BASIC_REALM}", charset="UTF-8"`);
  }

  return new Response(method === 'HEAD' ? null : `${message}\n`, {
    status,
    headers,
  });
}

/**
 * Clones downstream response headers so static assets or SSR responses cannot
 * be stored in shared caches on staging.
 *
 * @param {Response} response
 * @param {string} method
 * @returns {Response}
 */
function applyStagingCachePolicy(response, method) {
  const headers = new Headers(response.headers);
  headers.set('cache-control', STAGING_NO_STORE);
  headers.set('pragma', 'no-cache');
  applyVaryTokens(headers);

  return new Response(method === 'HEAD' ? null : response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/**
 * Parses a strict HTTP Basic authorization header.
 *
 * @param {string} rawHeader
 * @returns {{ username: string; password: string } | null}
 */
function parseBasicHeader(rawHeader) {
  if (rawHeader.length === 0 || rawHeader.length > STAGING_MAX_HEADER_LENGTH) {
    return null;
  }
  if (/[\r\n\0,]/.test(rawHeader)) {
    return null;
  }

  const match = BASIC_HEADER_PATTERN.exec(rawHeader);
  const encoded = match?.[1];
  if (!encoded) {
    return null;
  }

  let binary;
  try {
    binary = atob(encoded);
  } catch {
    return null;
  }

  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }

  let decoded;
  try {
    decoded = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }

  const separator = decoded.indexOf(':');
  if (separator === -1) {
    return null;
  }

  return {
    username: decoded.slice(0, separator),
    password: decoded.slice(separator + 1),
  };
}

/**
 * Wraps a Cloudflare Worker default export with the staging-only admission gate.
 * Always enforces authentication when selected, regardless of environment markers.
 *
 * @param {{ fetch: (request: Request, env: Record<string, unknown>, ctx?: unknown) => Promise<Response> | Response }} delegate
 */
export function createStagingGateHandler(delegate) {
  return {
    /**
     * @param {Request} request
     * @param {Record<string, unknown>} env
     * @param {unknown} [ctx]
     * @returns {Promise<Response>}
     */
    async fetch(request, env, ctx) {
      const method = request.method.toUpperCase();
      const basicPassword = env?.[STAGING_BASIC_PASSWORD_ENV];
      const serviceToken = env?.[STAGING_SERVICE_TOKEN_ENV];

      if (!isValidStagingSecret(basicPassword) || !isValidStagingSecret(serviceToken)) {
        return buildGateErrorResponse(503, 'Staging perimeter unavailable.', method);
      }

      // Dedicated service header path: never falls back to browser Basic auth if present.
      if (request.headers.has(STAGING_SERVICE_HEADER)) {
        const rawToken = request.headers.get(STAGING_SERVICE_HEADER) ?? '';
        if (
          rawToken.length === 0 ||
          rawToken.length > STAGING_MAX_HEADER_LENGTH ||
          INVALID_TOKEN_PATTERN.test(rawToken)
        ) {
          return buildGateErrorResponse(401, 'Unauthorized.', method);
        }

        const tokenValid = await sha256Equal(rawToken, serviceToken);
        if (!tokenValid) {
          return buildGateErrorResponse(401, 'Unauthorized.', method);
        }

        const sanitizedHeaders = new Headers(request.headers);
        sanitizedHeaders.delete(STAGING_SERVICE_HEADER);
        const sanitizedRequest = new Request(request, { headers: sanitizedHeaders });
        const response = await delegate.fetch(sanitizedRequest, env, ctx);
        return applyStagingCachePolicy(response, method);
      }

      // Interactive browser HTTP Basic auth path.
      const rawAuth = request.headers.get('authorization');
      if (rawAuth === null) {
        return buildGateErrorResponse(401, 'Unauthorized.', method, { challengeBasic: true });
      }

      const parsed = parseBasicHeader(rawAuth);
      if (!parsed) {
        return buildGateErrorResponse(401, 'Unauthorized.', method, { challengeBasic: true });
      }

      const [userValid, passValid] = await Promise.all([
        sha256Equal(parsed.username, STAGING_BASIC_USERNAME),
        sha256Equal(parsed.password, basicPassword),
      ]);
      if (!userValid || !passValid) {
        return buildGateErrorResponse(401, 'Unauthorized.', method, { challengeBasic: true });
      }

      const sanitizedHeaders = new Headers(request.headers);
      sanitizedHeaders.delete('authorization');
      const sanitizedRequest = new Request(request, { headers: sanitizedHeaders });
      const response = await delegate.fetch(sanitizedRequest, env, ctx);
      return applyStagingCachePolicy(response, method);
    },
  };
}
