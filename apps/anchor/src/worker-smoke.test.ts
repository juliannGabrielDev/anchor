import { EventEmitter } from 'node:events';
import { describe, expect, it, vi } from 'vitest';
import { runSmoke, stopProcess } from '../scripts/worker-smoke.mjs';

class FakeChildProcess extends EventEmitter {
  pid: number;
  exitCode: number | null = null;
  signalCode: NodeJS.Signals | null = null;
  stdout = new EventEmitter();
  stderr = new EventEmitter();
  kill = vi.fn(() => {
    this.exitCode = 0;
    this.emit('exit', 0, null);
    return true;
  });

  constructor(pid = 4321) {
    super();
    this.pid = pid;
  }
}

function esrchError(): NodeJS.ErrnoException {
  const err: NodeJS.ErrnoException = new Error('kill ESRCH');
  err.code = 'ESRCH';
  return err;
}

describe('worker-smoke process lifecycle', () => {
  it('terminates the process group cleanly on normal Linux shutdown', async () => {
    const child = new FakeChildProcess(5001);
    const signals: Array<[number, string | number | undefined]> = [];
    let checksAfterTerm = 0;

    const killFn = (pid: number, signal?: string | number) => {
      signals.push([pid, signal]);
      if (signal === 'SIGTERM') {
        child.exitCode = 0;
        child.emit('exit', 0, null);
        return true;
      }
      if (signal === 0) {
        checksAfterTerm += 1;
        if (checksAfterTerm >= 1) {
          throw esrchError();
        }
      }
      return true;
    };

    await stopProcess(child, {
      platform: 'linux',
      killFn,
      graceMs: 200,
      forceWaitMs: 100,
      pollMs: 10,
    });

    expect(signals[0]).toEqual([-5001, 'SIGTERM']);
    expect(signals.some(([, sig]) => sig === 'SIGKILL')).toBe(false);
  });

  it('terminates remaining process group on Linux even after parent exited', async () => {
    const child = new FakeChildProcess(6002);
    child.exitCode = 0;

    const signals: Array<[number, string | number | undefined]> = [];
    let groupAlive = true;

    const killFn = (pid: number, signal?: string | number) => {
      signals.push([pid, signal]);
      if (signal === 0 && !groupAlive) {
        throw esrchError();
      }
      if (signal === 'SIGKILL') {
        groupAlive = false;
        return true;
      }
      return true;
    };

    await stopProcess(child, {
      platform: 'linux',
      killFn,
      graceMs: 40,
      forceWaitMs: 100,
      pollMs: 10,
    });

    expect(signals[0]).toEqual([-6002, 'SIGTERM']);
    expect(signals.some(([pid, sig]) => pid === -6002 && sig === 'SIGKILL')).toBe(true);
  });

  it('treats ESRCH as an expected cleanup condition when the group already exited', async () => {
    const child = new FakeChildProcess(7003);
    child.exitCode = 0;

    const killFn = vi.fn(() => {
      throw esrchError();
    });

    await expect(
      stopProcess(child, {
        platform: 'linux',
        killFn,
        graceMs: 50,
        forceWaitMs: 50,
        pollMs: 10,
      }),
    ).resolves.toBeUndefined();

    expect(killFn).toHaveBeenCalledWith(-7003, 'SIGTERM');
  });

  it('fails immediately on child process startup error', async () => {
    const child = new FakeChildProcess(8004);
    const killFn = vi.fn(() => {
      throw esrchError();
    });

    const spawnFn = vi.fn(() => {
      queueMicrotask(() => {
        child.emit('error', new Error('spawn ENOENT'));
      });
      return child;
    });

    await expect(
      runSmoke({
        spawnFn,
        port: 9999,
        readinessTimeoutMs: 500,
        pollMs: 10,
        stopOptions: { platform: 'linux', killFn, graceMs: 50, forceWaitMs: 50, pollMs: 10 },
        logFn: () => {},
        errorLogFn: () => {},
      }),
    ).rejects.toThrow('Failed to start Wrangler: spawn ENOENT');

    expect(killFn).toHaveBeenCalledWith(-8004, 'SIGTERM');
  });

  it('cleans up the process group after a failed smoke assertion', async () => {
    const child = new FakeChildProcess(9005);
    const signals: Array<[number, string | number | undefined]> = [];

    const killFn = (pid: number, signal?: string | number) => {
      signals.push([pid, signal]);
      if (signal === 'SIGTERM') {
        child.exitCode = 0;
        child.emit('exit', 0, null);
        return true;
      }
      if (signal === 0) {
        throw esrchError();
      }
      return true;
    };

    const spawnFn = vi.fn(() => child);
    const fetchFn = vi.fn(async () => ({
      ok: true,
      status: 200,
      text: async () => '<html><body>Unexpected content</body></html>',
    }));

    await expect(
      runSmoke({
        spawnFn,
        fetchFn,
        port: 9998,
        readinessTimeoutMs: 500,
        pollMs: 10,
        stopOptions: { platform: 'linux', killFn, graceMs: 100, forceWaitMs: 50, pollMs: 10 },
        logFn: () => {},
        errorLogFn: () => {},
      }),
    ).rejects.toThrow('Expected <html lang="en">');

    expect(signals[0]).toEqual([-9005, 'SIGTERM']);
  });
});
