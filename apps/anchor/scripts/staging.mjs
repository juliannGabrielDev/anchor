import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assertRemoteD1MatchesTarget,
  assertStagingWranglerConfig,
  assertWorkerConfigMatchesTarget,
  buildWranglerConfig,
  resolveStagingCommandTarget,
} from './db-env.mjs';

const APP_DIR = resolve(fileURLToPath(new URL('..', import.meta.url)));
const WRANGLER_BIN = resolve(APP_DIR, 'node_modules/wrangler/bin/wrangler.js');
const VITE_BIN = resolve(APP_DIR, 'node_modules/vite/bin/vite.js');
const MIGRATIONS_DIR = resolve(APP_DIR, 'drizzle');
const BUILT_WORKER_DIR = resolve(APP_DIR, '.cloudflare/output/v1/workers/default');
const BUILT_WORKER_CONFIG = resolve(BUILT_WORKER_DIR, 'worker.config.json');
const BUILT_WORKER_ENTRY = resolve(BUILT_WORKER_DIR, 'bundle/index.js');
const BUILT_ASSETS_DIR = resolve(BUILT_WORKER_DIR, 'assets');
const STAGING_GATE_MODULE = resolve(APP_DIR, 'scripts/staging-gate.mjs');

/**
 * Generates a staging-only Worker entrypoint wrapper that enforces the
 * admission gate before delegating to the built SvelteKit 3 Cloudflare Worker.
 *
 * @param {string} configDir
 * @param {string} workerEntryPath
 * @param {string} [gateModulePath]
 * @returns {string}
 */
export function writeStagingGateEntrypoint(
  configDir,
  workerEntryPath,
  gateModulePath = STAGING_GATE_MODULE,
) {
  if (!existsSync(gateModulePath)) {
    throw new Error(`Staging gate module is missing: ${gateModulePath}`);
  }
  const entryPath = join(configDir, 'staging-entry.mjs');
  /** @param {string} targetPath */
  const toRelativeImport = (targetPath) => {
    const rel = relative(configDir, targetPath).replaceAll('\\', '/');
    return rel.startsWith('.') ? rel : `./${rel}`;
  };
  const workerImport = toRelativeImport(workerEntryPath);
  const gateImport = toRelativeImport(gateModulePath);
  const source = [
    `import delegate from ${JSON.stringify(workerImport)};`,
    `import { createStagingGateHandler } from ${JSON.stringify(gateImport)};`,
    '',
    'export default createStagingGateHandler(delegate);',
    '',
  ].join('\n');
  writeFileSync(entryPath, source);
  return entryPath;
}

/**
 * @param {string} configDir
 * @param {Record<string, unknown>} config
 */
function writeTempWranglerConfig(configDir, config) {
  const configPath = join(configDir, 'wrangler.staging.json');
  writeFileSync(configPath, JSON.stringify(config, null, 2));
  return configPath;
}

/**
 * Performs a read-only Cloudflare D1 list query inside the explicit account
 * and asserts that `target.dbId` and `target.dbName` match before mutation.
 *
 * @param {ReturnType<typeof resolveStagingCommandTarget>} target
 * @param {NodeJS.ProcessEnv} childEnv
 * @param {(file: string, args: string[], options: import('node:child_process').ExecFileSyncOptions) => string | Buffer} [execFn]
 */
export function verifyStagingDatabaseRemote(target, childEnv, execFn = execFileSync) {
  const raw = execFn(process.execPath, [WRANGLER_BIN, 'd1', 'list', '--json'], {
    cwd: APP_DIR,
    env: {
      ...childEnv,
      CLOUDFLARE_ACCOUNT_ID: target.accountId,
    },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  /** @type {unknown} */
  let parsed;
  try {
    parsed = JSON.parse(typeof raw === 'string' ? raw : raw.toString('utf8'));
  } catch {
    throw new Error('Failed to parse JSON output from read-only "wrangler d1 list --json" check.');
  }

  assertRemoteD1MatchesTarget(parsed, target);
}

/**
 * @param {string} command
 * @param {string[]} extraArgs
 * @param {NodeJS.ProcessEnv} processEnv
 * @param {{ verifyRemoteFn?: typeof verifyStagingDatabaseRemote; execFn?: (file: string, args: string[], options: import('node:child_process').ExecFileSyncOptions) => string | Buffer }} [deps]
 */
export function runStagingCommand(command, extraArgs = [], processEnv = process.env, deps = {}) {
  const { verifyRemoteFn = verifyStagingDatabaseRemote, execFn = execFileSync } = deps;

  if (extraArgs.length > 0) {
    throw new Error(
      `Unexpected extra arguments (${extraArgs.join(' ')}). Staging commands do not allow arbitrary pass-through flags.`,
    );
  }

  if (command !== 'migrate' && command !== 'deploy') {
    throw new Error(`Unsupported staging command "${command}". Use "migrate" or "deploy".`);
  }

  // Fails closed before creating temp files, building, or invoking Wrangler.
  const target = resolveStagingCommandTarget(processEnv);
  const childEnv = {
    ...processEnv,
    ANCHOR_ENV: 'staging',
    CLOUDFLARE_ACCOUNT_ID: target.accountId,
    ANCHOR_DISABLE_PLATFORM_PROXY: '',
    NO_D1_WARNING: 'true',
    WRANGLER_SEND_METRICS: 'false',
    WRANGLER_HIDE_BANNER: 'true',
  };

  // Read-only verification against Cloudflare before any remote migration or deployment.
  verifyRemoteFn(target, childEnv, execFn);

  const tempDir = mkdtempSync(join(tmpdir(), 'anchor-staging-'));
  try {
    if (command === 'migrate') {
      const wranglerConfig = buildWranglerConfig(target, {
        migrationsDir: MIGRATIONS_DIR,
      });
      const configPath = writeTempWranglerConfig(tempDir, wranglerConfig);
      console.log(
        `Applying D1 migrations to verified remote staging target (${target.workerName} / ${target.dbName})...`,
      );
      execFn(
        process.execPath,
        [
          WRANGLER_BIN,
          'd1',
          'migrations',
          'apply',
          target.binding,
          '--remote',
          '--config',
          configPath,
        ],
        {
          cwd: APP_DIR,
          env: childEnv,
          stdio: 'inherit',
        },
      );
      return;
    }

    console.log(`Building Anchor for staging target (${target.workerName} / ${target.dbName})...`);
    execFn(process.execPath, [VITE_BIN, 'build'], {
      cwd: APP_DIR,
      env: childEnv,
      stdio: 'inherit',
    });

    if (!existsSync(BUILT_WORKER_CONFIG) || !existsSync(BUILT_WORKER_ENTRY)) {
      throw new Error('Built SvelteKit 3 Cloudflare Worker output is missing after vite build.');
    }

    const builtConfig = JSON.parse(readFileSync(BUILT_WORKER_CONFIG, 'utf8'));
    assertWorkerConfigMatchesTarget(builtConfig, target);

    const stagingEntryPath = writeStagingGateEntrypoint(tempDir, BUILT_WORKER_ENTRY);
    const wranglerConfig = buildWranglerConfig(target, {
      main: stagingEntryPath,
      assetsDirectory: BUILT_ASSETS_DIR,
      runWorkerFirst: true,
      workersDev: true,
      previewUrls: false,
    });
    assertStagingWranglerConfig(wranglerConfig, target, stagingEntryPath);
    const configPath = writeTempWranglerConfig(tempDir, wranglerConfig);

    console.log(`Deploying Anchor to staging Worker (${target.workerName} / ${target.dbName})...`);
    execFn(process.execPath, [WRANGLER_BIN, 'deploy', '--config', configPath], {
      cwd: APP_DIR,
      env: childEnv,
      stdio: 'inherit',
    });
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

const isEntrypoint =
  process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isEntrypoint) {
  try {
    const [command = '', ...extraArgs] = process.argv.slice(2);
    runStagingCommand(command, extraArgs, process.env);
  } catch (error) {
    console.error(`Staging command failed: ${error instanceof Error ? error.message : error}`);
    process.exit(1);
  }
}
