import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { stopProcess } from './worker-smoke.mjs';

const execFileAsync = promisify(execFile);

const APP_DIR = resolve(fileURLToPath(new URL('..', import.meta.url)));
const WRANGLER_BIN = resolve(APP_DIR, 'node_modules/wrangler/bin/wrangler.js');
const PROBE_WORKER_ENTRY = resolve(APP_DIR, 'tests/db/probe-worker.ts');
const MIGRATIONS_DIR = resolve(APP_DIR, 'drizzle');
const HOST = '127.0.0.1';
const DB_NAME = 'anchor-local-db';
const DB_ID = '00000000-0000-4000-8000-000000000000';
const READINESS_TIMEOUT_MS = 30_000;
const REQUEST_TIMEOUT_MS = 5_000;
const POLL_INTERVAL_MS = 250;
const CMD_TIMEOUT_MS = 60_000;

/** @param {number} ms */
function sleep(ms) {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms));
}

/** @returns {Promise<number>} */
function getFreePort() {
  return new Promise((resolvePort, rejectPort) => {
    const server = createServer();
    server.unref();
    server.on('error', rejectPort);
    server.listen(0, HOST, () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        server.close(() => rejectPort(new Error('Failed to allocate a local port')));
        return;
      }
      const { port } = address;
      server.close(() => resolvePort(port));
    });
  });
}

/** @returns {NodeJS.ProcessEnv} */
function createCleanEnv() {
  const { ANCHOR_DISABLE_PLATFORM_PROXY: _disabledProxy, ...env } = process.env;
  env.NO_D1_WARNING = 'true';
  env.WRANGLER_SEND_METRICS = 'false';
  env.WRANGLER_HIDE_BANNER = 'true';
  return env;
}

/**
 * @param {string[]} args
 * @param {NodeJS.ProcessEnv} env
 */
async function runWranglerCommand(args, env) {
  const result = await execFileAsync(process.execPath, [WRANGLER_BIN, ...args], {
    cwd: APP_DIR,
    env,
    timeout: CMD_TIMEOUT_MS,
    maxBuffer: 1024 * 1024,
  });
  return `${result.stdout}\n${result.stderr}`;
}

/**
 * @param {string} configPath
 * @param {string} persistDir
 * @param {number} port
 * @param {NodeJS.ProcessEnv} env
 */
function startProbeWorker(configPath, persistDir, port, env) {
  const child = spawn(
    process.execPath,
    [
      WRANGLER_BIN,
      'dev',
      '--local',
      '--config',
      configPath,
      '--persist-to',
      persistDir,
      '--ip',
      HOST,
      '--port',
      String(port),
      '--show-interactive-dev-session=false',
    ],
    {
      cwd: APP_DIR,
      env,
      detached: process.platform !== 'win32',
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );

  /** @type {{ spawnError: Error | null; exitInfo: { code: number | null; signal: NodeJS.Signals | null } | null }} */
  const state = {
    spawnError: null,
    exitInfo: null,
  };
  /** @type {string[]} */
  const logs = [];

  child.once('error', (error) => {
    state.spawnError = error;
  });
  child.once('exit', (code, signal) => {
    state.exitInfo = { code, signal };
  });
  child.stdout?.on('data', (chunk) => logs.push(chunk.toString()));
  child.stderr?.on('data', (chunk) => logs.push(chunk.toString()));

  return { child, state, logs };
}

/**
 * @param {string} baseUrl
 * @param {() => { spawnError: Error | null; exitInfo: { code: number | null; signal: NodeJS.Signals | null } | null }} getState
 */
async function waitForHealth(baseUrl, getState) {
  const deadline = Date.now() + READINESS_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const state = getState();
    if (state.spawnError) {
      throw new Error(`Failed to start wrangler dev: ${state.spawnError.message}`, {
        cause: state.spawnError,
      });
    }
    if (state.exitInfo) {
      throw new Error(
        `wrangler dev exited prematurely (code ${state.exitInfo.code}, signal ${state.exitInfo.signal})`,
      );
    }
    try {
      const response = await fetch(`${baseUrl}/health`, {
        signal: AbortSignal.timeout(2_000),
      });
      if (response.ok) {
        return;
      }
    } catch {
      // Worker not ready yet; retry until deadline.
    }
    await sleep(POLL_INTERVAL_MS);
  }
  throw new Error(`Timed out waiting ${READINESS_TIMEOUT_MS}ms for probe Worker at ${baseUrl}`);
}

/**
 * @param {string} baseUrl
 * @param {string} path
 * @param {RequestInit} [init]
 */
async function requestJson(baseUrl, path, init = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const text = await response.text();
  return { status: response.status, body: JSON.parse(text) };
}

/**
 * @param {string} configPath
 * @param {string} persistDir
 * @param {string} sql
 * @param {NodeJS.ProcessEnv} env
 */
async function queryLocalD1(configPath, persistDir, sql, env) {
  const result = await execFileAsync(
    process.execPath,
    [
      WRANGLER_BIN,
      'd1',
      'execute',
      'DB',
      '--local',
      '--json',
      '--config',
      configPath,
      '--persist-to',
      persistDir,
      '--command',
      sql,
    ],
    {
      cwd: APP_DIR,
      env,
      timeout: CMD_TIMEOUT_MS,
      maxBuffer: 1024 * 1024,
    },
  );
  const parsed = JSON.parse(result.stdout);
  return parsed[0]?.results ?? [];
}

/**
 * @param {{
 *   child: import('./worker-smoke.mjs').ManagedChild;
 *   state: { spawnError: Error | null; exitInfo: { code: number | null; signal: NodeJS.Signals | null } | null };
 * }} worker
 * @param {import('./worker-smoke.mjs').StopOptions} [stopOptions]
 */
export async function stopWorkerAndConfirmExit(worker, stopOptions = {}) {
  const { platform = process.platform, killFn = process.kill.bind(process) } = stopOptions;
  await stopProcess(worker.child, stopOptions);

  const pid = worker.child?.pid;
  const childExited =
    worker.child.exitCode !== null ||
    worker.child.signalCode !== null ||
    worker.state.exitInfo !== null;

  if (!childExited) {
    throw new Error(
      `Timed out waiting for Worker process${pid ? ` (pid ${pid})` : ''} to exit before restart`,
    );
  }

  if (platform !== 'win32' && typeof pid === 'number' && pid > 0) {
    try {
      killFn(-pid, 0);
      throw new Error(
        `Worker process group (-${pid}) is still alive after shutdown timeout; refusing restart`,
      );
    } catch (error) {
      if (!(error && typeof error === 'object' && 'code' in error && error.code === 'ESRCH')) {
        throw error;
      }
    }
  }
}

/**
 * @param {string} configPath
 * @param {string} persistDir
 * @param {NodeJS.ProcessEnv} env
 * @param {(baseUrl: string) => Promise<void>} fn
 */
async function withProbeWorker(configPath, persistDir, env, fn) {
  const port = await getFreePort();
  const baseUrl = `http://${HOST}:${port}`;
  const worker = startProbeWorker(configPath, persistDir, port, env);
  let bodyError = null;
  try {
    await waitForHealth(baseUrl, () => worker.state);
    await fn(baseUrl);
  } catch (error) {
    bodyError = error;
    const output = worker.logs.join('').trim();
    if (output) {
      console.error('--- wrangler dev output ---');
      console.error(output);
      console.error('--- End wrangler dev output ---');
    }
  }

  let stopError = null;
  try {
    await stopWorkerAndConfirmExit(worker);
  } catch (error) {
    stopError = error;
  }

  if (bodyError) {
    throw bodyError;
  }
  if (stopError) {
    throw stopError;
  }
}

async function main() {
  assert.ok(existsSync(WRANGLER_BIN), `Wrangler binary not found at ${WRANGLER_BIN}`);
  assert.ok(existsSync(PROBE_WORKER_ENTRY), `Probe Worker not found at ${PROBE_WORKER_ENTRY}`);
  assert.ok(existsSync(MIGRATIONS_DIR), `Migrations directory not found at ${MIGRATIONS_DIR}`);

  const sqlFiles = readdirSync(MIGRATIONS_DIR).filter((name) => name.endsWith('.sql'));
  assert.ok(sqlFiles.length >= 1, 'Expected at least one generated SQL migration file');

  const env = createCleanEnv();
  const tempRoot = mkdtempSync(join(tmpdir(), 'anchor-db-test-'));
  const persistDir = join(tempRoot, 'state');
  const configPath = join(tempRoot, 'wrangler.db-test.json');
  const probeId = 'probe-db-001';
  const initialValue = 'initial-value';
  const updatedValue = 'updated-after-write';

  try {
    writeFileSync(
      configPath,
      JSON.stringify(
        {
          name: 'anchor-db-integration-fixture',
          main: PROBE_WORKER_ENTRY,
          compatibility_date: '2026-01-01',
          compatibility_flags: ['nodejs_compat'],
          d1_databases: [
            {
              binding: 'DB',
              database_name: DB_NAME,
              database_id: DB_ID,
              migrations_dir: MIGRATIONS_DIR,
            },
          ],
        },
        null,
        2,
      ),
    );
    console.log(`PASS 1/8 allocated isolated test state directory: ${tempRoot}`);

    const firstApply = await runWranglerCommand(
      [
        'd1',
        'migrations',
        'apply',
        'DB',
        '--local',
        '--force',
        '--config',
        configPath,
        '--persist-to',
        persistDir,
      ],
      env,
    );
    for (const file of sqlFiles) {
      assert.ok(
        firstApply.includes(file),
        `Expected first migration run to discover and apply ${file}`,
      );
    }
    const migrationRowsAfterFirst = await queryLocalD1(
      configPath,
      persistDir,
      'SELECT name FROM d1_migrations ORDER BY name;',
      env,
    );
    assert.equal(
      migrationRowsAfterFirst.length,
      sqlFiles.length,
      `Expected ${sqlFiles.length} registered migration(s), found ${migrationRowsAfterFirst.length}`,
    );
    console.log(
      `PASS 2/8 applied ${sqlFiles.length} migration(s) and verified d1_migrations registration`,
    );

    const secondApply = await runWranglerCommand(
      [
        'd1',
        'migrations',
        'apply',
        'DB',
        '--local',
        '--force',
        '--config',
        configPath,
        '--persist-to',
        persistDir,
      ],
      env,
    );
    assert.ok(
      secondApply.includes('No migrations to apply'),
      'Expected second migration run to be a no-op',
    );
    const migrationRowsAfterSecond = await queryLocalD1(
      configPath,
      persistDir,
      'SELECT name FROM d1_migrations ORDER BY name;',
      env,
    );
    assert.equal(
      migrationRowsAfterSecond.length,
      sqlFiles.length,
      'Expected no duplicate migrations after second apply',
    );
    console.log('PASS 3/8 repeat migration apply was a no-op with no duplicates');

    await withProbeWorker(configPath, persistDir, env, async (baseUrl) => {
      const created = await requestJson(baseUrl, '/probe', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: probeId, value: initialValue }),
      });
      assert.equal(created.status, 201);
      assert.deepEqual(created.body, { id: probeId, value: initialValue });
      console.log(`PASS 4/8 inserted synthetic record via Drizzle in workerd (${probeId})`);

      const readInitial = await requestJson(baseUrl, `/probe?id=${encodeURIComponent(probeId)}`);
      assert.equal(readInitial.status, 200);
      assert.deepEqual(readInitial.body, { id: probeId, value: initialValue });

      const updated = await requestJson(baseUrl, '/probe', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: probeId, value: updatedValue }),
      });
      assert.equal(updated.status, 200);
      assert.deepEqual(updated.body, { id: probeId, value: updatedValue });

      const readUpdated = await requestJson(baseUrl, `/probe?id=${encodeURIComponent(probeId)}`);
      assert.equal(readUpdated.status, 200);
      assert.deepEqual(readUpdated.body, { id: probeId, value: updatedValue });
      console.log('PASS 5/8 read, updated, and re-read record with unchanged id');
    });
    console.log('PASS 6/8 stopped Worker runtime cleanly; restarting against same state');

    await withProbeWorker(configPath, persistDir, env, async (baseUrl) => {
      const persisted = await requestJson(baseUrl, `/probe?id=${encodeURIComponent(probeId)}`);
      assert.equal(persisted.status, 200);
      assert.deepEqual(persisted.body, { id: probeId, value: updatedValue });
      console.log('PASS 7/8 updated record persisted across real Worker runtime restart');
    });
  } finally {
    rmSync(tempRoot, { recursive: true, force: true });
    assert.ok(!existsSync(tempRoot), `Failed to remove temporary test state at ${tempRoot}`);
    console.log('PASS 8/8 cleaned up test-owned temporary state');
  }
}

const isEntrypoint =
  process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isEntrypoint) {
  main().catch((error) => {
    console.error(`DB integration test failed: ${error instanceof Error ? error.message : error}`);
    process.exit(1);
  });
}
