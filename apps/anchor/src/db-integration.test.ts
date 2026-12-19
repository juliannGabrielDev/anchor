import { EventEmitter } from 'node:events';
import { describe, expect, it, vi } from 'vitest';
import { stopWorkerAndConfirmExit } from '../scripts/db-integration.mjs';

class FakeChild extends EventEmitter {
  pid: number;
  exitCode: number | null = null;
  signalCode: NodeJS.Signals | null = null;
  kill = vi.fn(() => true);

  constructor(pid = 1234) {
    super();
    this.pid = pid;
  }
}

function esrchError(): NodeJS.ErrnoException {
  const err: NodeJS.ErrnoException = new Error('kill ESRCH');
  err.code = 'ESRCH';
  return err;
}

describe('db-integration shutdown verification', () => {
  it('fails if a child process does not exit after SIGKILL on Windows', async () => {
    const child = new FakeChild(2222);
    const worker: {
      child: FakeChild;
      state: {
        spawnError: Error | null;
        exitInfo: { code: number | null; signal: NodeJS.Signals | null } | null;
      };
    } = {
      child,
      state: { spawnError: null, exitInfo: null },
    };

    await expect(
      stopWorkerAndConfirmExit(worker, {
        platform: 'win32',
        graceMs: 20,
        forceWaitMs: 20,
        pollMs: 5,
      }),
    ).rejects.toThrow(/Timed out waiting for Worker process \(pid 2222\) to exit/);
  });

  it('fails on POSIX if the process group remains alive after shutdown timeout', async () => {
    const child = new FakeChild(3333);
    child.exitCode = 0;
    const worker = {
      child,
      state: { spawnError: null, exitInfo: { code: 0, signal: null } },
    };

    const killFn = vi.fn(() => true);

    await expect(
      stopWorkerAndConfirmExit(worker, {
        platform: 'linux',
        killFn,
        graceMs: 20,
        forceWaitMs: 20,
        pollMs: 5,
      }),
    ).rejects.toThrow(/process group \(-3333\) is still alive/);
  });

  it('succeeds on POSIX when child exited and process group is gone', async () => {
    const child = new FakeChild(4444);
    const worker: {
      child: FakeChild;
      state: {
        spawnError: Error | null;
        exitInfo: { code: number | null; signal: NodeJS.Signals | null } | null;
      };
    } = {
      child,
      state: { spawnError: null, exitInfo: null },
    };

    const killFn = vi.fn((_pid: number, signal?: NodeJS.Signals | number) => {
      if (signal === 'SIGTERM') {
        child.exitCode = 0;
        worker.state.exitInfo = { code: 0, signal: null };
        child.emit('exit', 0, null);
        return true;
      }
      throw esrchError();
    });

    await expect(
      stopWorkerAndConfirmExit(worker, {
        platform: 'linux',
        killFn,
        graceMs: 50,
        forceWaitMs: 20,
        pollMs: 5,
      }),
    ).resolves.toBeUndefined();
  });
});
