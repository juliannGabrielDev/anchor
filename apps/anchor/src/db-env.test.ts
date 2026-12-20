import { describe, expect, it, vi } from 'vitest';
import {
  LOCAL_DB_ID,
  LOCAL_DB_NAME,
  LOCAL_PERSIST_DIR,
  LOCAL_WORKER_NAME,
  STAGING_DB_NAME,
  STAGING_WORKER_NAME,
  assertRemoteD1MatchesTarget,
  assertStagingWranglerConfig,
  assertWorkerConfigMatchesTarget,
  buildWranglerConfig,
  resolveEnvironment,
  resolveStagingCommandTarget,
} from '../scripts/db-env.mjs';
import { runStagingCommand, verifyStagingDatabaseRemote } from '../scripts/staging.mjs';

const VALID_STAGING_UUID = '11111111-2222-4333-8444-555555555555';
const OTHER_UUID = '22222222-3333-4444-8555-666666666666';
const VALID_ACCOUNT_ID = '0123456789abcdef0123456789abcdef';

describe('database environment isolation and guards', () => {
  it('defaults to local development when ANCHOR_ENV is unset or empty', () => {
    for (const rawEnv of [undefined, '', '   ']) {
      const target = resolveEnvironment(rawEnv, { NODE_ENV: 'production' });
      expect(target.env).toBe('development');
      expect(target.isRemote).toBe(false);
      expect(target.workerName).toBe(LOCAL_WORKER_NAME);
      expect(target.dbName).toBe(LOCAL_DB_NAME);
      expect(target.dbId).toBe(LOCAL_DB_ID);
      expect(target.persistDir).toBe(LOCAL_PERSIST_DIR);
    }
  });

  it('resolves test environment to local non-remote fixture configuration', () => {
    const target = resolveEnvironment('test');
    expect(target.env).toBe('test');
    expect(target.isRemote).toBe(false);
    expect(target.dbId).toBe(LOCAL_DB_ID);
    expect(target.persistDir).toBeNull();
  });

  it('always blocks production environment requests', () => {
    expect(() => resolveEnvironment('production')).toThrow(/reserved and disabled/);
    expect(() =>
      resolveStagingCommandTarget({
        ANCHOR_ENV: 'production',
        ANCHOR_STAGING_D1_DATABASE_ID: VALID_STAGING_UUID,
      }),
    ).toThrow(/reserved and disabled/);
  });

  it('rejects unsupported ANCHOR_ENV values', () => {
    expect(() => resolveEnvironment('preview')).toThrow(/Unsupported ANCHOR_ENV/);
    expect(() => resolveEnvironment('prod')).toThrow(/Unsupported ANCHOR_ENV/);
  });

  it('fails closed when staging D1 database ID is missing, invalid, or synthetic local', () => {
    expect(() => resolveEnvironment('staging', {})).toThrow(
      /Missing ANCHOR_STAGING_D1_DATABASE_ID/,
    );
    expect(() =>
      resolveEnvironment('staging', { ANCHOR_STAGING_D1_DATABASE_ID: 'not-a-uuid' }),
    ).toThrow(/Invalid ANCHOR_STAGING_D1_DATABASE_ID/);
    expect(() =>
      resolveEnvironment('staging', { ANCHOR_STAGING_D1_DATABASE_ID: LOCAL_DB_ID }),
    ).toThrow(/synthetic local database ID/);
  });

  it('rejects mismatched staging database or Worker names', () => {
    expect(() =>
      resolveEnvironment('staging', {
        ANCHOR_STAGING_D1_DATABASE_ID: VALID_STAGING_UUID,
        ANCHOR_STAGING_D1_DATABASE_NAME: 'anchor-production-db',
      }),
    ).toThrow(/Mismatched ANCHOR_STAGING_D1_DATABASE_NAME/);

    expect(() =>
      resolveEnvironment('staging', {
        ANCHOR_STAGING_D1_DATABASE_ID: VALID_STAGING_UUID,
        ANCHOR_STAGING_WORKER_NAME: 'anchor-production',
      }),
    ).toThrow(/Mismatched ANCHOR_STAGING_WORKER_NAME/);
  });

  it('accepts valid explicit staging configuration and aligns Wrangler config', () => {
    const target = resolveStagingCommandTarget({
      ANCHOR_ENV: 'staging',
      CLOUDFLARE_ACCOUNT_ID: VALID_ACCOUNT_ID.toUpperCase(),
      ANCHOR_STAGING_D1_DATABASE_ID: VALID_STAGING_UUID.toUpperCase(),
      ANCHOR_STAGING_D1_DATABASE_NAME: STAGING_DB_NAME,
      ANCHOR_STAGING_WORKER_NAME: STAGING_WORKER_NAME,
    });

    expect(target.env).toBe('staging');
    expect(target.isRemote).toBe(true);
    expect(target.accountId).toBe(VALID_ACCOUNT_ID);
    expect(target.workerName).toBe(STAGING_WORKER_NAME);
    expect(target.dbName).toBe(STAGING_DB_NAME);
    expect(target.dbId).toBe(VALID_STAGING_UUID);

    const wrangler = buildWranglerConfig(target, {
      main: '/tmp/staging-entry.mjs',
      assetsDirectory: '/tmp/assets',
      runWorkerFirst: true,
      migrationsDir: './drizzle',
      workersDev: true,
      previewUrls: false,
    });
    expect(wrangler.name).toBe(STAGING_WORKER_NAME);
    expect(wrangler.workers_dev).toBe(true);
    expect(wrangler.preview_urls).toBe(false);
    expect(wrangler.assets).toEqual({
      binding: 'ASSETS',
      directory: '/tmp/assets',
      run_worker_first: true,
    });
    expect(wrangler.d1_databases).toEqual([
      {
        binding: 'DB',
        database_name: STAGING_DB_NAME,
        database_id: VALID_STAGING_UUID,
        migrations_dir: './drizzle',
      },
    ]);

    expect(() =>
      assertStagingWranglerConfig(wrangler, target, '/tmp/staging-entry.mjs'),
    ).not.toThrow();
    expect(() =>
      assertStagingWranglerConfig(
        { ...wrangler, preview_urls: true },
        target,
        '/tmp/staging-entry.mjs',
      ),
    ).toThrow(/preview_urls: false/);
    expect(() =>
      assertStagingWranglerConfig(
        { ...wrangler, assets: { binding: 'ASSETS', directory: '/tmp/assets' } },
        target,
        '/tmp/staging-entry.mjs',
      ),
    ).toThrow(/run_worker_first: true/);
    expect(() =>
      assertStagingWranglerConfig(
        { ...wrangler, main: '/app/.cloudflare/output/v1/workers/default/bundle/index.js' },
        target,
        '/app/.cloudflare/output/v1/workers/default/bundle/index.js',
      ),
    ).toThrow(/unprotected adapter bundle\/index\.js/);

    const migrateWrangler = buildWranglerConfig(target, {
      migrationsDir: './drizzle',
    });
    expect(migrateWrangler.preview_urls).toBeUndefined();
    expect(migrateWrangler.workers_dev).toBeUndefined();
  });

  it('rejects mismatched built worker.config.json against resolved target', () => {
    const target = resolveEnvironment('staging', {
      ANCHOR_STAGING_D1_DATABASE_ID: VALID_STAGING_UUID,
    });

    expect(() =>
      assertWorkerConfigMatchesTarget(
        {
          name: STAGING_WORKER_NAME,
          env: {
            DB: { type: 'd1', name: STAGING_DB_NAME, id: VALID_STAGING_UUID },
          },
        },
        target,
      ),
    ).not.toThrow();

    expect(() =>
      assertWorkerConfigMatchesTarget(
        {
          name: LOCAL_WORKER_NAME,
          env: {
            DB: { type: 'd1', name: STAGING_DB_NAME, id: VALID_STAGING_UUID },
          },
        },
        target,
      ),
    ).toThrow(/Worker name mismatch/);

    expect(() =>
      assertWorkerConfigMatchesTarget(
        {
          name: STAGING_WORKER_NAME,
          env: {
            DB: { type: 'd1', name: STAGING_DB_NAME, id: LOCAL_DB_ID },
          },
        },
        target,
      ),
    ).toThrow(/database ID does not match/);
  });

  it('rejects a valid staging UUID when ANCHOR_ENV=staging is omitted or account ID is missing/invalid', () => {
    expect(() =>
      resolveStagingCommandTarget({
        CLOUDFLARE_ACCOUNT_ID: VALID_ACCOUNT_ID,
        ANCHOR_STAGING_D1_DATABASE_ID: VALID_STAGING_UUID,
      }),
    ).toThrow(/requires explicit ANCHOR_ENV=staging/);

    expect(() =>
      resolveStagingCommandTarget({
        ANCHOR_ENV: '',
        CLOUDFLARE_ACCOUNT_ID: VALID_ACCOUNT_ID,
        ANCHOR_STAGING_D1_DATABASE_ID: VALID_STAGING_UUID,
      }),
    ).toThrow(/requires explicit ANCHOR_ENV=staging/);

    expect(() =>
      resolveStagingCommandTarget({
        ANCHOR_ENV: 'development',
        CLOUDFLARE_ACCOUNT_ID: VALID_ACCOUNT_ID,
        ANCHOR_STAGING_D1_DATABASE_ID: VALID_STAGING_UUID,
      }),
    ).toThrow(/requires explicit ANCHOR_ENV=staging/);

    expect(() =>
      resolveStagingCommandTarget({
        ANCHOR_ENV: 'staging',
        ANCHOR_STAGING_D1_DATABASE_ID: VALID_STAGING_UUID,
      }),
    ).toThrow(/Missing CLOUDFLARE_ACCOUNT_ID/);

    expect(() =>
      resolveStagingCommandTarget({
        ANCHOR_ENV: 'staging',
        CLOUDFLARE_ACCOUNT_ID: 'invalid-account',
        ANCHOR_STAGING_D1_DATABASE_ID: VALID_STAGING_UUID,
      }),
    ).toThrow(/Invalid CLOUDFLARE_ACCOUNT_ID/);
  });

  it('verifies remote D1 account, name, and UUID match and rejects mismatches', () => {
    const target = resolveStagingCommandTarget({
      ANCHOR_ENV: 'staging',
      CLOUDFLARE_ACCOUNT_ID: VALID_ACCOUNT_ID,
      ANCHOR_STAGING_D1_DATABASE_ID: VALID_STAGING_UUID,
    });

    expect(() =>
      assertRemoteD1MatchesTarget([{ name: STAGING_DB_NAME, uuid: VALID_STAGING_UUID }], target),
    ).not.toThrow();

    expect(() =>
      assertRemoteD1MatchesTarget(
        [{ name: 'anchor-production-db', uuid: VALID_STAGING_UUID }],
        target,
      ),
    ).toThrow(/belongs to database "anchor-production-db"/);

    expect(() =>
      assertRemoteD1MatchesTarget(
        [
          { name: STAGING_DB_NAME, uuid: OTHER_UUID },
          { name: 'unrelated-db', uuid: VALID_STAGING_UUID },
        ],
        target,
      ),
    ).toThrow(/belongs to database "unrelated-db"/);

    expect(() =>
      assertRemoteD1MatchesTarget([{ name: STAGING_DB_NAME, uuid: OTHER_UUID }], target),
    ).toThrow(/was not found in the target Cloudflare account/);

    expect(() => assertRemoteD1MatchesTarget({ invalid: true }, target)).toThrow(/expected array/);

    const mockExecOk = vi.fn(() =>
      JSON.stringify([{ name: STAGING_DB_NAME, uuid: VALID_STAGING_UUID }]),
    );
    expect(() =>
      verifyStagingDatabaseRemote(target, { CLOUDFLARE_ACCOUNT_ID: VALID_ACCOUNT_ID }, mockExecOk),
    ).not.toThrow();
    expect(mockExecOk).toHaveBeenCalledTimes(1);

    const mockExecMismatch = vi.fn(() =>
      JSON.stringify([{ name: 'wrong-db', uuid: VALID_STAGING_UUID }]),
    );
    expect(() =>
      runStagingCommand(
        'migrate',
        [],
        {
          ANCHOR_ENV: 'staging',
          CLOUDFLARE_ACCOUNT_ID: VALID_ACCOUNT_ID,
          ANCHOR_STAGING_D1_DATABASE_ID: VALID_STAGING_UUID,
        },
        { execFn: mockExecMismatch },
      ),
    ).toThrow(/belongs to database "wrong-db"/);
    // Must abort after the single read-only list call without running migrations.
    expect(mockExecMismatch).toHaveBeenCalledTimes(1);
  });

  it('blocks staging CLI pass-through arguments, unsupported commands, and missing staging IDs before spawning', () => {
    expect(() =>
      runStagingCommand('migrate', ['--local'], {
        ANCHOR_ENV: 'staging',
        CLOUDFLARE_ACCOUNT_ID: VALID_ACCOUNT_ID,
        ANCHOR_STAGING_D1_DATABASE_ID: VALID_STAGING_UUID,
      }),
    ).toThrow(/do not allow arbitrary pass-through flags/);

    expect(() =>
      runStagingCommand('reset', [], {
        ANCHOR_ENV: 'staging',
        CLOUDFLARE_ACCOUNT_ID: VALID_ACCOUNT_ID,
        ANCHOR_STAGING_D1_DATABASE_ID: VALID_STAGING_UUID,
      }),
    ).toThrow(/Unsupported staging command/);

    expect(() =>
      runStagingCommand('deploy', [], {
        ANCHOR_ENV: 'production',
        CLOUDFLARE_ACCOUNT_ID: VALID_ACCOUNT_ID,
        ANCHOR_STAGING_D1_DATABASE_ID: VALID_STAGING_UUID,
      }),
    ).toThrow(/reserved and disabled/);

    expect(() =>
      runStagingCommand('migrate', [], {
        ANCHOR_ENV: 'staging',
        CLOUDFLARE_ACCOUNT_ID: VALID_ACCOUNT_ID,
      }),
    ).toThrow(/Missing ANCHOR_STAGING_D1_DATABASE_ID/);
  });
});
