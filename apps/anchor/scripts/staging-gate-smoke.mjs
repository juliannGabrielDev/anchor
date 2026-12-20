import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  LOCAL_DB_ID,
  LOCAL_DB_NAME,
  assertStagingWranglerConfig,
  buildWranglerConfig,
} from './db-env.mjs';
import { STAGING_BASIC_USERNAME } from './staging-gate.mjs';
import { writeStagingGateEntrypoint } from './staging.mjs';

const APP_DIR = resolve(fileURLToPath(new URL('..', import.meta.url)));
const WRANGLER_BIN = resolve(APP_DIR, 'node_modules/wrangler/bin/wrangler.js');
const BUILT_WORKER_DIR = resolve(APP_DIR, '.cloudflare/output/v1/workers/default');
const BUILT_WORKER_ENTRY = resolve(BUILT_WORKER_DIR, 'bundle/index.js');
const BUILT_ASSETS_DIR = resolve(BUILT_WORKER_DIR, 'assets');

function findFreePort() {
  return new Promise((res, rej) => {
    const server = createServer();
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      server.close(() => res(port));
    });
    server.on('error', rej);
  });
}

function findEmittedAssets() {
  const cssDir = join(BUILT_ASSETS_DIR, '_app/immutable/assets');
  const entryDir = join(BUILT_ASSETS_DIR, '_app/immutable/entry');
  const cssFile = readdirSync(cssDir).find((f) => f.endsWith('.css'));
  const jsFile = readdirSync(entryDir).find((f) => f.endsWith('.js'));
  if (!cssFile || !jsFile) {
    throw new Error('Could not locate emitted CSS/JS assets under built Worker output.');
  }
  return {
    css: `/_app/immutable/assets/${cssFile}`,
    js: `/_app/immutable/entry/${jsFile}`,
  };
}

function basicAuthHeader(username, password) {
  return `Basic ${Buffer.from(`${username}:${password}`, 'utf8').toString('base64')}`;
}

async function waitForServer(baseUrl, child, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (child.exitCode !== null) {
      throw new Error(`workerd exited early with code ${child.exitCode}`);
    }
    try {
      await fetch(baseUrl, { redirect: 'manual' });
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  throw new Error(`Timed out waiting for local workerd server at ${baseUrl}`);
}

function stopProcess(child) {
  return new Promise((res) => {
    if (!child || child.exitCode !== null) {
      res();
      return;
    }
    child.once('exit', () => res());
    child.kill('SIGTERM');
    setTimeout(() => {
      if (child.exitCode === null) {
        child.kill('SIGKILL');
      }
      res();
    }, 3000);
  });
}

function assertNoStore(res, label) {
  const cc = res.headers.get('cache-control') ?? '';
  if (!cc.includes('private') || !cc.includes('no-store')) {
    throw new Error(`${label}: expected private, no-store Cache-Control, got "${cc}"`);
  }
}

async function runCase({ label, tempDir, port, secrets, checks }) {
  const persistDir = join(tempDir, 'state');
  const entryPath = writeStagingGateEntrypoint(tempDir, BUILT_WORKER_ENTRY);
  const target = {
    env: 'staging',
    isRemote: false,
    workerName: 'anchor-staging',
    dbName: LOCAL_DB_NAME,
    dbId: LOCAL_DB_ID,
    binding: 'DB',
    compatibilityDate: '2026-01-01',
    compatibilityFlags: ['nodejs_compat'],
    migrationsDir: './drizzle',
    persistDir: null,
  };
  const config = buildWranglerConfig(target, {
    main: entryPath,
    assetsDirectory: BUILT_ASSETS_DIR,
    runWorkerFirst: true,
    workersDev: true,
    previewUrls: false,
  });
  assertStagingWranglerConfig(config, target, entryPath);

  const configPath = join(tempDir, 'wrangler.gate-smoke.json');
  writeFileSync(configPath, JSON.stringify(config, null, 2));

  const devVarsLines = Object.entries(secrets).map(([k, v]) => `${k}=${v}`);
  writeFileSync(join(tempDir, '.dev.vars'), `${devVarsLines.join('\n')}\n`);

  const args = [
    WRANGLER_BIN,
    'dev',
    '--local',
    '--config',
    configPath,
    '--persist-to',
    persistDir,
    '--ip',
    '127.0.0.1',
    '--port',
    String(port),
    '--inspector-port',
    '0',
  ];

  const child = spawn(process.execPath, args, {
    cwd: tempDir,
    env: {
      ...process.env,
      WRANGLER_SEND_METRICS: 'false',
      WRANGLER_HIDE_BANNER: 'true',
      NO_D1_WARNING: 'true',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let stderr = '';
  child.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
  });

  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await waitForServer(baseUrl, child);
    await checks(baseUrl);
    console.log(`PASS ${label}`);
  } catch (err) {
    console.error(`FAIL ${label}: ${err instanceof Error ? err.message : err}`);
    if (stderr.trim()) {
      console.error(stderr.trim().slice(-1000));
    }
    throw err;
  } finally {
    await stopProcess(child);
  }
}

async function main() {
  if (!existsSync(BUILT_WORKER_ENTRY)) {
    throw new Error('Built Worker output not found. Run "bun run build" first.');
  }

  const assets = findEmittedAssets();
  const basicPassword = randomBytes(32).toString('base64url');
  const serviceToken = randomBytes(32).toString('base64url');

  // Case 1: Missing secrets must fail closed with 503 on SSR, assets, and HEAD.
  const tempMissing = mkdtempSync(join(tmpdir(), 'anchor-gate-missing-'));
  try {
    const port = await findFreePort();
    await runCase({
      label: 'missing-secrets fail closed (503 on SSR, assets, HEAD)',
      tempDir: tempMissing,
      port,
      secrets: {},
      checks: async (baseUrl) => {
        for (const [path, method] of [
          ['/', 'GET'],
          [assets.css, 'GET'],
          [assets.js, 'GET'],
          ['/', 'HEAD'],
        ]) {
          const res = await fetch(`${baseUrl}${path}`, { method, redirect: 'manual' });
          if (res.status !== 503) {
            throw new Error(`${method} ${path}: expected 503, got ${res.status}`);
          }
          assertNoStore(res, `${method} ${path}`);
        }
      },
    });
  } finally {
    rmSync(tempMissing, { recursive: true, force: true });
  }

  // Case 2: Valid synthetic secrets enforce perimeter across SSR, assets, reserved paths, and internal 404s.
  const tempActive = mkdtempSync(join(tmpdir(), 'anchor-gate-active-'));
  try {
    const port = await findFreePort();
    await runCase({
      label: 'configured gate enforces auth on SSR, assets, reserved paths, and internal 404s',
      tempDir: tempActive,
      port,
      secrets: {
        ANCHOR_STAGING_BASIC_PASSWORD: basicPassword,
        ANCHOR_STAGING_SERVICE_TOKEN: serviceToken,
      },
      checks: async (baseUrl) => {
        // Anonymous rejections across root, deep link, reserved paths, and real assets.
        for (const path of [
          '/',
          '/?lang=es',
          '/oauth/authorize',
          '/api/auth/callback/google',
          '/.well-known/openid-configuration',
          assets.css,
          assets.js,
        ]) {
          const res = await fetch(`${baseUrl}${path}`, { redirect: 'manual' });
          if (res.status !== 401) {
            throw new Error(`anonymous GET ${path}: expected 401, got ${res.status}`);
          }
          assertNoStore(res, `anonymous GET ${path}`);
          const body = await res.text();
          if (body.includes('<html') || body.includes('Anchor')) {
            throw new Error(`anonymous GET ${path}: leaked application content`);
          }
        }

        // Wrong service token with valid Basic must NOT fall back to Basic.
        const badService = await fetch(`${baseUrl}/`, {
          redirect: 'manual',
          headers: {
            authorization: basicAuthHeader(STAGING_BASIC_USERNAME, basicPassword),
            'x-anchor-staging-token': 'invalid-service-token',
          },
        });
        if (badService.status !== 401) {
          throw new Error(
            `invalid service token + valid basic: expected 401, got ${badService.status}`,
          );
        }
        assertNoStore(badService, 'invalid service token + valid basic');

        // Valid Basic reaches SSR EN/ES and real emitted assets with private, no-store.
        const basicHeaders = {
          authorization: basicAuthHeader(STAGING_BASIC_USERNAME, basicPassword),
        };
        const enRes = await fetch(`${baseUrl}/?lang=en`, { headers: basicHeaders });
        const enHtml = await enRes.text();
        if (enRes.status !== 200 || !enHtml.includes('<html lang="en">')) {
          throw new Error(`basic EN SSR failed: status=${enRes.status}`);
        }
        assertNoStore(enRes, 'basic EN SSR');

        const esRes = await fetch(`${baseUrl}/?lang=es`, { headers: basicHeaders });
        const esHtml = await esRes.text();
        if (esRes.status !== 200 || !esHtml.includes('<html lang="es">')) {
          throw new Error(`basic ES SSR failed: status=${esRes.status}`);
        }
        assertNoStore(esRes, 'basic ES SSR');

        for (const assetPath of [assets.css, assets.js]) {
          const assetRes = await fetch(`${baseUrl}${assetPath}`, { headers: basicHeaders });
          if (assetRes.status !== 200) {
            throw new Error(`basic asset ${assetPath} failed: status=${assetRes.status}`);
          }
          assertNoStore(assetRes, `basic asset ${assetPath}`);
        }

        // Internal sensitive paths still return 404 when authorized.
        for (const internalPath of ['/_worker.js', '/wrangler.jsonc', '/package.json']) {
          const intRes = await fetch(`${baseUrl}${internalPath}`, { headers: basicHeaders });
          if (intRes.status !== 404) {
            throw new Error(
              `authorized internal ${internalPath}: expected 404, got ${intRes.status}`,
            );
          }
          assertNoStore(intRes, `authorized internal ${internalPath}`);
        }

        // Repeat anonymous request after authorized requests must still be 401.
        const repeatAnon = await fetch(`${baseUrl}${assets.css}`, { redirect: 'manual' });
        if (repeatAnon.status !== 401) {
          throw new Error(`repeat anonymous asset: expected 401, got ${repeatAnon.status}`);
        }
        assertNoStore(repeatAnon, 'repeat anonymous asset');

        // Valid service token reaches SSR and assets.
        const svcRes = await fetch(`${baseUrl}/?lang=en`, {
          headers: { 'x-anchor-staging-token': serviceToken },
        });
        if (svcRes.status !== 200) {
          throw new Error(`service token SSR failed: status=${svcRes.status}`);
        }
        assertNoStore(svcRes, 'service token SSR');
      },
    });
  } finally {
    rmSync(tempActive, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
