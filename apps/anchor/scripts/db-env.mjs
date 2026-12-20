export const DB_BINDING = 'DB';
export const COMPATIBILITY_DATE = '2026-01-01';
export const COMPATIBILITY_FLAGS = ['nodejs_compat'];
export const MIGRATIONS_DIR = './drizzle';
export const LOCAL_PERSIST_DIR = '.cloudflare/state';

export const LOCAL_WORKER_NAME = 'anchor-local-smoke';
export const LOCAL_DB_NAME = 'anchor-local-db';
export const LOCAL_DB_ID = '00000000-0000-4000-8000-000000000000';

export const TEST_WORKER_NAME = 'anchor-db-integration-fixture';

export const STAGING_WORKER_NAME = 'anchor-staging';
export const STAGING_DB_NAME = 'anchor-staging-db';

export const PRODUCTION_WORKER_NAME = 'anchor-production';
export const PRODUCTION_DB_NAME = 'anchor-production-db';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CLOUDFLARE_ACCOUNT_ID_PATTERN = /^[0-9a-f]{32}$/i;

/**
 * @typedef {'development' | 'test' | 'staging'} AnchorEnvironment
 */

/**
 * @typedef {{
 *   env: AnchorEnvironment;
 *   isRemote: boolean;
 *   workerName: string;
 *   dbName: string;
 *   dbId: string;
 *   binding: 'DB';
 *   compatibilityDate: string;
 *   compatibilityFlags: string[];
 *   migrationsDir: string;
 *   persistDir: string | null;
 * }} ResolvedTarget
 */

/**
 * Resolves and validates the Anchor runtime/database environment.
 * Defaults safely to `development` when `rawEnv` is unset or empty.
 * Vite's `NODE_ENV=production` or build mode `production` is intentionally ignored.
 *
 * @param {string | undefined} rawEnv
 * @param {Record<string, string | undefined>} [processEnv]
 * @returns {ResolvedTarget}
 */
export function resolveEnvironment(rawEnv = undefined, processEnv = {}) {
  const normalized = (rawEnv ?? '').trim().toLowerCase();

  if (normalized === '' || normalized === 'development') {
    return {
      env: 'development',
      isRemote: false,
      workerName: LOCAL_WORKER_NAME,
      dbName: LOCAL_DB_NAME,
      dbId: LOCAL_DB_ID,
      binding: DB_BINDING,
      compatibilityDate: COMPATIBILITY_DATE,
      compatibilityFlags: [...COMPATIBILITY_FLAGS],
      migrationsDir: MIGRATIONS_DIR,
      persistDir: LOCAL_PERSIST_DIR,
    };
  }

  if (normalized === 'test') {
    return {
      env: 'test',
      isRemote: false,
      workerName: TEST_WORKER_NAME,
      dbName: LOCAL_DB_NAME,
      dbId: LOCAL_DB_ID,
      binding: DB_BINDING,
      compatibilityDate: COMPATIBILITY_DATE,
      compatibilityFlags: [...COMPATIBILITY_FLAGS],
      migrationsDir: MIGRATIONS_DIR,
      persistDir: null,
    };
  }

  if (normalized === 'production') {
    throw new Error(
      'ANCHOR_ENV=production is reserved and disabled in this release. Production resources are not provisioned.',
    );
  }

  if (normalized !== 'staging') {
    throw new Error(
      `Unsupported ANCHOR_ENV "${rawEnv}". Allowed values: development, test, staging.`,
    );
  }

  const dbId = (processEnv.ANCHOR_STAGING_D1_DATABASE_ID ?? '').trim();
  if (!dbId) {
    throw new Error(
      'Missing ANCHOR_STAGING_D1_DATABASE_ID. Staging requires an explicit real D1 database UUID.',
    );
  }

  if (!UUID_PATTERN.test(dbId)) {
    throw new Error(
      'Invalid ANCHOR_STAGING_D1_DATABASE_ID format. Expected a standard UUID string.',
    );
  }

  if (dbId.toLowerCase() === LOCAL_DB_ID) {
    throw new Error('ANCHOR_STAGING_D1_DATABASE_ID cannot use the synthetic local database ID.');
  }

  const configuredDbName = (processEnv.ANCHOR_STAGING_D1_DATABASE_NAME ?? '').trim();
  if (configuredDbName && configuredDbName !== STAGING_DB_NAME) {
    throw new Error(`Mismatched ANCHOR_STAGING_D1_DATABASE_NAME. Expected "${STAGING_DB_NAME}".`);
  }

  const configuredWorkerName = (processEnv.ANCHOR_STAGING_WORKER_NAME ?? '').trim();
  if (configuredWorkerName && configuredWorkerName !== STAGING_WORKER_NAME) {
    throw new Error(`Mismatched ANCHOR_STAGING_WORKER_NAME. Expected "${STAGING_WORKER_NAME}".`);
  }

  return {
    env: 'staging',
    isRemote: true,
    workerName: STAGING_WORKER_NAME,
    dbName: STAGING_DB_NAME,
    dbId: dbId.toLowerCase(),
    binding: DB_BINDING,
    compatibilityDate: COMPATIBILITY_DATE,
    compatibilityFlags: [...COMPATIBILITY_FLAGS],
    migrationsDir: MIGRATIONS_DIR,
    persistDir: null,
  };
}

/**
 * Resolves staging strictly and requires explicit `ANCHOR_ENV=staging` plus `CLOUDFLARE_ACCOUNT_ID`.
 *
 * @param {Record<string, string | undefined>} [processEnv]
 * @returns {ResolvedTarget & { accountId: string }}
 */
export function resolveStagingCommandTarget(processEnv = {}) {
  const rawEnv = (processEnv.ANCHOR_ENV ?? '').trim().toLowerCase();
  if (rawEnv === 'production') {
    throw new Error(
      'ANCHOR_ENV=production is reserved and disabled in this release. Staging commands cannot target production.',
    );
  }
  if (rawEnv !== 'staging') {
    throw new Error(
      `Staging command requires explicit ANCHOR_ENV=staging, received "${processEnv.ANCHOR_ENV ?? ''}".`,
    );
  }

  const accountId = (processEnv.CLOUDFLARE_ACCOUNT_ID ?? '').trim();
  if (!accountId) {
    throw new Error(
      'Missing CLOUDFLARE_ACCOUNT_ID. Staging remote operations require an explicit Cloudflare account ID.',
    );
  }
  if (!CLOUDFLARE_ACCOUNT_ID_PATTERN.test(accountId)) {
    throw new Error(
      'Invalid CLOUDFLARE_ACCOUNT_ID format. Expected a 32-character hexadecimal account ID.',
    );
  }

  const target = resolveEnvironment('staging', processEnv);
  return { ...target, accountId: accountId.toLowerCase() };
}

/**
 * Validates that the remote Cloudflare D1 list output confirms the exact
 * staging database name and UUID inside the target account.
 *
 * @param {unknown} d1List
 * @param {ResolvedTarget & { accountId: string }} target
 */
export function assertRemoteD1MatchesTarget(d1List, target) {
  if (!Array.isArray(d1List)) {
    throw new Error(
      'Unexpected response from read-only Cloudflare D1 list check (expected array).',
    );
  }

  const matchesById = d1List.filter(
    (entry) =>
      entry &&
      typeof entry === 'object' &&
      typeof entry.uuid === 'string' &&
      entry.uuid.toLowerCase() === target.dbId.toLowerCase(),
  );

  if (matchesById.length === 0) {
    throw new Error(
      'Remote D1 verification failed: configured staging UUID was not found in the target Cloudflare account.',
    );
  }

  const matched = /** @type {Record<string, unknown>} */ (matchesById[0]);
  if (matched.name !== target.dbName) {
    throw new Error(
      `Remote D1 verification failed: configured UUID belongs to database "${String(matched.name)}", expected "${target.dbName}".`,
    );
  }

  const matchesByName = d1List.filter(
    (entry) => entry && typeof entry === 'object' && entry.name === target.dbName,
  );
  if (
    matchesByName.length !== 1 ||
    typeof matchesByName[0].uuid !== 'string' ||
    matchesByName[0].uuid.toLowerCase() !== target.dbId.toLowerCase()
  ) {
    throw new Error(
      `Remote D1 verification failed: database name "${target.dbName}" does not uniquely match the configured staging UUID.`,
    );
  }
}

/**
 * Builds a Wrangler JSON configuration object aligned with a resolved target.
 *
 * @param {ResolvedTarget} target
 * @param {{
 *   main?: string;
 *   assetsDirectory?: string;
 *   runWorkerFirst?: boolean;
 *   migrationsDir?: string;
 *   workersDev?: boolean;
 *   previewUrls?: boolean;
 * }} [options]
 */
export function buildWranglerConfig(target, options = {}) {
  /** @type {Record<string, unknown>} */
  const d1Entry = {
    binding: target.binding,
    database_name: target.dbName,
    database_id: target.dbId,
  };

  if (options.migrationsDir) {
    d1Entry.migrations_dir = options.migrationsDir;
  }

  /** @type {Record<string, unknown>} */
  const config = {
    name: target.workerName,
    compatibility_date: target.compatibilityDate,
    compatibility_flags: [...target.compatibilityFlags],
    d1_databases: [d1Entry],
  };

  if (options.main) {
    config.main = options.main;
  }

  if (options.assetsDirectory) {
    /** @type {Record<string, unknown>} */
    const assetsConfig = {
      binding: 'ASSETS',
      directory: options.assetsDirectory,
    };
    if (typeof options.runWorkerFirst === 'boolean') {
      assetsConfig.run_worker_first = options.runWorkerFirst;
    }
    config.assets = assetsConfig;
  }

  if (options.workersDev === true) {
    config.workers_dev = true;
  }

  if (typeof options.previewUrls === 'boolean') {
    config.preview_urls = options.previewUrls;
  }

  return config;
}

/**
 * Verifies the final staging Wrangler deploy configuration enforces the
 * admission gate entrypoint, `assets.run_worker_first: true`, and `preview_urls: false`.
 *
 * @param {unknown} wranglerConfig
 * @param {ResolvedTarget} target
 * @param {string} expectedEntrypoint
 */
export function assertStagingWranglerConfig(wranglerConfig, target, expectedEntrypoint) {
  if (!wranglerConfig || typeof wranglerConfig !== 'object') {
    throw new Error('Staging Wrangler config is missing or invalid.');
  }

  const cfg = /** @type {Record<string, unknown>} */ (wranglerConfig);
  if (cfg.name !== target.workerName) {
    throw new Error(
      `Staging Wrangler Worker name mismatch: expected "${target.workerName}", received "${String(cfg.name)}".`,
    );
  }

  if (typeof cfg.main !== 'string' || !expectedEntrypoint || cfg.main !== expectedEntrypoint) {
    throw new Error(
      'Staging Wrangler config must use the guarded staging gate wrapper entrypoint.',
    );
  }

  if (cfg.main.replaceAll('\\', '/').endsWith('/bundle/index.js')) {
    throw new Error(
      'Staging Wrangler config cannot deploy the unprotected adapter bundle/index.js directly.',
    );
  }

  if (cfg.preview_urls !== false) {
    throw new Error('Staging Wrangler config must explicitly set preview_urls: false.');
  }

  const assets = cfg.assets;
  if (!assets || typeof assets !== 'object') {
    throw new Error('Staging Wrangler config is missing the assets configuration.');
  }
  const assetsCfg = /** @type {Record<string, unknown>} */ (assets);
  if (assetsCfg.binding !== 'ASSETS' || assetsCfg.run_worker_first !== true) {
    throw new Error('Staging Wrangler config must set assets.run_worker_first: true.');
  }

  const d1Databases = cfg.d1_databases;
  if (!Array.isArray(d1Databases) || d1Databases.length !== 1) {
    throw new Error('Staging Wrangler config must define exactly one D1 binding.');
  }
  const db = /** @type {Record<string, unknown>} */ (d1Databases[0]);
  if (
    db.binding !== target.binding ||
    db.database_name !== target.dbName ||
    typeof db.database_id !== 'string' ||
    db.database_id.toLowerCase() !== target.dbId.toLowerCase()
  ) {
    throw new Error('Staging Wrangler D1 binding does not match the validated staging target.');
  }
}

/**
 * Verifies that a built Cloudflare Worker config matches the resolved target.
 * Prevents deploying a bundle built with a mismatched Worker name or D1 database ID.
 *
 * @param {unknown} workerConfig
 * @param {ResolvedTarget} target
 */
export function assertWorkerConfigMatchesTarget(workerConfig, target) {
  if (!workerConfig || typeof workerConfig !== 'object') {
    throw new Error('Built worker.config.json is missing or invalid.');
  }

  const cfg = /** @type {Record<string, unknown>} */ (workerConfig);
  if (cfg.name !== target.workerName) {
    throw new Error(
      `Built Worker name mismatch: expected "${target.workerName}", received "${String(cfg.name)}".`,
    );
  }

  const env = cfg.env;
  if (!env || typeof env !== 'object') {
    throw new Error('Built worker.config.json is missing env bindings.');
  }

  const dbBinding = /** @type {Record<string, unknown>} */ (env)[target.binding];
  if (!dbBinding || typeof dbBinding !== 'object') {
    throw new Error(`Built worker.config.json is missing D1 binding "${target.binding}".`);
  }

  const db = /** @type {Record<string, unknown>} */ (dbBinding);
  if (db.type !== 'd1') {
    throw new Error(`Binding "${target.binding}" has unexpected type "${String(db.type)}".`);
  }

  if (db.name !== target.dbName) {
    throw new Error(
      `Built D1 database name mismatch: expected "${target.dbName}", received "${String(db.name)}".`,
    );
  }

  if (typeof db.id !== 'string' || db.id.toLowerCase() !== target.dbId.toLowerCase()) {
    throw new Error('Built D1 database ID does not match the validated staging target.');
  }
}
