import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP_DIR = resolve(fileURLToPath(new URL('..', import.meta.url)));
const WORKER_ENTRY = resolve(APP_DIR, '.svelte-kit/cloudflare/_worker.js');
const WRANGLER_BIN = resolve(APP_DIR, 'node_modules/wrangler/bin/wrangler.js');
const HOST = '127.0.0.1';
const READINESS_TIMEOUT_MS = 30_000;
const POLL_INTERVAL_MS = 250;
const GRACE_TIMEOUT_MS = 5_000;
const FORCE_WAIT_MS = 2_000;

/**
 * @typedef {{
 *   pid?: number;
 *   exitCode: number | null;
 *   signalCode: NodeJS.Signals | null;
 *   stdout?: import('node:events').EventEmitter | null;
 *   stderr?: import('node:events').EventEmitter | null;
 *   kill: (signal?: NodeJS.Signals | number) => boolean;
 *   once: (event: string, listener: (...args: any[]) => void) => any;
 * }} ManagedChild
 */

/**
 * @typedef {{
 *   platform?: NodeJS.Platform;
 *   killFn?: (pid: number, signal?: NodeJS.Signals | number) => boolean;
 *   graceMs?: number;
 *   forceWaitMs?: number;
 *   pollMs?: number;
 * }} StopOptions
 */

/**
 * @typedef {{
 *   spawnError: Error | null;
 *   exitInfo: { code: number | null; signal: NodeJS.Signals | null } | null;
 * }} ChildState
 */

/**
 * @typedef {{
 *   ok: boolean;
 *   status: number;
 *   text: () => Promise<string>;
 * }} FetchLikeResponse
 */

/**
 * @typedef {(input: string | URL, init?: RequestInit) => Promise<FetchLikeResponse>} FetchLike
 */

/**
 * @typedef {{
 *   path: string;
 *   expectedLang: string;
 *   expectedText: string;
 * }} SmokeCheck
 */

/** @type {SmokeCheck[]} */
export const SMOKE_CHECKS = [
  {
    path: '/?lang=en',
    expectedLang: 'en',
    expectedText: 'One identity across first-party apps.',
  },
  {
    path: '/?lang=es',
    expectedLang: 'es',
    expectedText: 'Una identidad para nuestras aplicaciones propias.',
  },
];

/** @param {number} ms */
function sleep(ms) {
  return new Promise((resolveSleep) => setTimeout(resolveSleep, ms));
}

/** @param {unknown} error */
function isEsrch(error) {
  return Boolean(error && typeof error === 'object' && 'code' in error && error.code === 'ESRCH');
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

/**
 * @param {number} targetPid
 * @param {NodeJS.Signals | number} signal
 * @param {(pid: number, signal?: NodeJS.Signals | number) => boolean} killFn
 */
function sendSignal(targetPid, signal, killFn) {
  try {
    killFn(targetPid, signal);
    return true;
  } catch (error) {
    if (isEsrch(error)) {
      return false;
    }
    throw error;
  }
}

/**
 * @param {ManagedChild | null | undefined} child
 * @param {StopOptions} [options]
 */
export async function stopProcess(
  child,
  {
    platform = process.platform,
    killFn = process.kill.bind(process),
    graceMs = GRACE_TIMEOUT_MS,
    forceWaitMs = FORCE_WAIT_MS,
    pollMs = 100,
  } = {},
) {
  const pid = child?.pid;
  if (!child || typeof pid !== 'number' || pid <= 0) {
    return;
  }

  const exitPromise =
    child.exitCode !== null || child.signalCode !== null
      ? Promise.resolve()
      : new Promise((resolveExit) => {
          child.once('exit', resolveExit);
          child.once('error', resolveExit);
        });

  if (platform === 'win32') {
    if (child.exitCode === null && child.signalCode === null) {
      try {
        child.kill('SIGTERM');
      } catch (error) {
        if (!isEsrch(error)) {
          throw error;
        }
      }
    }

    const gracefulOutcome = await Promise.race([
      exitPromise.then(() => 'exited'),
      sleep(graceMs).then(() => 'timeout'),
    ]);

    if (gracefulOutcome === 'timeout' && child.exitCode === null && child.signalCode === null) {
      try {
        child.kill('SIGKILL');
      } catch (error) {
        if (!isEsrch(error)) {
          throw error;
        }
      }
      await Promise.race([exitPromise, sleep(forceWaitMs)]);
    }
    return;
  }

  // On POSIX/Linux, target the dedicated detached process group (-pid)
  // even if the Wrangler parent process has already exited.
  const groupPid = -pid;
  const groupStillAlive = () => sendSignal(groupPid, 0, killFn);

  if (!sendSignal(groupPid, 'SIGTERM', killFn)) {
    await Promise.race([exitPromise, sleep(pollMs)]);
    return;
  }

  const deadline = Date.now() + graceMs;
  while (Date.now() < deadline) {
    if (!groupStillAlive()) {
      await Promise.race([exitPromise, sleep(pollMs)]);
      return;
    }
    await sleep(pollMs);
  }

  if (groupStillAlive()) {
    sendSignal(groupPid, 'SIGKILL', killFn);
    const forceDeadline = Date.now() + forceWaitMs;
    while (Date.now() < forceDeadline && groupStillAlive()) {
      await sleep(pollMs);
    }
  }

  await Promise.race([exitPromise, sleep(pollMs)]);
}

/**
 * @param {string} baseUrl
 * @param {() => ChildState} getState
 * @param {{ timeoutMs?: number; pollMs?: number; fetchFn?: FetchLike }} [options]
 */
export async function waitForServer(
  baseUrl,
  getState,
  { timeoutMs = READINESS_TIMEOUT_MS, pollMs = POLL_INTERVAL_MS, fetchFn = fetch } = {},
) {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const state = getState();
    if (state.spawnError) {
      throw new Error(`Failed to start Wrangler: ${state.spawnError.message}`, {
        cause: state.spawnError,
      });
    }
    if (state.exitInfo) {
      const detail =
        state.exitInfo.signal !== null
          ? `signal ${state.exitInfo.signal}`
          : `code ${state.exitInfo.code}`;
      throw new Error(`Wrangler exited prematurely with ${detail}`);
    }

    try {
      const response = await fetchFn(`${baseUrl}/?lang=en`, {
        signal: AbortSignal.timeout(2_000),
      });
      if (response.ok) {
        return;
      }
    } catch {
      // Server not ready yet; continue polling until deadline.
    }

    await sleep(pollMs);
  }

  throw new Error(`Timed out waiting ${timeoutMs}ms for Wrangler Worker at ${baseUrl}`);
}

/**
 * @param {{
 *   spawnFn?: (command: string, args: string[], options: import('node:child_process').SpawnOptions) => ManagedChild;
 *   fetchFn?: FetchLike;
 *   port?: number;
 *   checks?: SmokeCheck[];
 *   readinessTimeoutMs?: number;
 *   pollMs?: number;
 *   stopOptions?: StopOptions;
 *   logFn?: (message: string) => void;
 *   errorLogFn?: (message: string) => void;
 * }} [options]
 */
export async function runSmoke({
  spawnFn = spawn,
  fetchFn = fetch,
  port: requestedPort,
  checks = SMOKE_CHECKS,
  readinessTimeoutMs = READINESS_TIMEOUT_MS,
  pollMs = POLL_INTERVAL_MS,
  stopOptions = {},
  logFn = console.log,
  errorLogFn = console.error,
} = {}) {
  const port = requestedPort ?? (await getFreePort());
  const baseUrl = `http://${HOST}:${port}`;
  const { ANCHOR_DISABLE_PLATFORM_PROXY: _disabledProxy, ...env } = process.env;
  env.NO_D1_WARNING = 'true';

  const child = spawnFn(
    process.execPath,
    [
      WRANGLER_BIN,
      'dev',
      '--local',
      '--config',
      'wrangler.jsonc',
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

  /** @type {ChildState} */
  const state = {
    spawnError: null,
    exitInfo: null,
  };

  child.once('error', (error) => {
    state.spawnError = error;
  });
  child.once('exit', (code, signal) => {
    state.exitInfo = { code, signal };
  });

  /** @type {string[]} */
  const logs = [];
  child.stdout?.on('data', (chunk) => logs.push(chunk.toString()));
  child.stderr?.on('data', (chunk) => logs.push(chunk.toString()));

  try {
    await waitForServer(baseUrl, () => state, {
      timeoutMs: readinessTimeoutMs,
      pollMs,
      fetchFn,
    });

    for (const check of checks) {
      if (state.spawnError) {
        throw new Error(`Wrangler process error: ${state.spawnError.message}`, {
          cause: state.spawnError,
        });
      }
      if (state.exitInfo) {
        throw new Error(
          `Wrangler exited unexpectedly with code ${state.exitInfo.code} / signal ${state.exitInfo.signal}`,
        );
      }

      const url = `${baseUrl}${check.path}`;
      const response = await fetchFn(url, { signal: AbortSignal.timeout(5_000) });

      if (response.status !== 200) {
        throw new Error(`Expected HTTP 200 for ${url}, received ${response.status}`);
      }

      const html = await response.text();
      const langTag = `<html lang="${check.expectedLang}">`;

      if (!html.includes(langTag)) {
        throw new Error(`Expected ${langTag} in SSR HTML for ${url}`);
      }

      if (!html.includes(check.expectedText)) {
        throw new Error(`Expected "${check.expectedText}" in SSR HTML for ${url}`);
      }

      logFn(`PASS ${check.path} -> HTTP 200, ${langTag}, expected SSR copy present`);
    }
  } catch (error) {
    const output = logs.join('').trim();
    if (output) {
      errorLogFn('--- Wrangler output ---');
      errorLogFn(output);
      errorLogFn('--- End Wrangler output ---');
    }
    throw error;
  } finally {
    await stopProcess(child, stopOptions);
  }
}

async function main() {
  if (!existsSync(WORKER_ENTRY)) {
    throw new Error(
      `Cloudflare Worker bundle not found at ${WORKER_ENTRY}. Run "bun run build" first.`,
    );
  }

  if (!existsSync(WRANGLER_BIN)) {
    throw new Error(`Local Wrangler binary not found at ${WRANGLER_BIN}. Run "bun install" first.`);
  }

  await runSmoke();
}

const isEntrypoint =
  process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isEntrypoint) {
  main().catch((error) => {
    console.error(`Worker smoke test failed: ${error instanceof Error ? error.message : error}`);
    process.exit(1);
  });
}
