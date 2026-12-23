import { type ChildProcess, spawn } from 'node:child_process';
import path from 'node:path';

const START_LIMIT_MS = 15000;

export interface FailureEntry {
  time: string;
  step: string;
  code: string;
  requestId: string;
}

/** The compiled application in its own process, as it runs in production, with all its output captured. */
export class RunningApplication {
  private output = '';

  private constructor(private readonly process: ChildProcess) {
    process.stdout?.on('data', (chunk) => (this.output += chunk));
    process.stderr?.on('data', (chunk) => (this.output += chunk));
  }

  url = '';

  static async start(databaseUrl: string): Promise<RunningApplication> {
    const child = spawn(
      process.execPath,
      [
        '--require',
        path.join(__dirname, 'record-connections.cjs'),
        path.join(process.env.TEST_BUILD_DIR ?? '', 'main.js'),
      ],
      { env: { PATH: process.env.PATH, DATABASE_URL: databaseUrl, PORT: '0' }, stdio: ['ignore', 'pipe', 'pipe'] },
    );
    const application = new RunningApplication(child);
    process.once('exit', () => child.kill('SIGKILL'));
    for (const end = Date.now() + START_LIMIT_MS; Date.now() < end; ) {
      const port = /Listening on port (\d+)/.exec(application.output)?.[1];
      if (port) {
        application.url = `http://127.0.0.1:${port}`;
        return application;
      }
      if (child.exitCode !== null) break;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    child.kill('SIGKILL');
    throw new Error(`The application did not start:\n${application.output}`);
  }

  /** Everything the process wrote to stdout and stderr since the last clearLog(). */
  log(): string {
    return this.output;
  }

  clearLog(): void {
    this.output = '';
  }

  /** The failure entries. Fails on any other output, so nothing can hide between them. */
  async failures(expected: number): Promise<FailureEntry[]> {
    const lines = () => this.output.split('\n').filter((line) => line && !line.startsWith('[connection] '));
    for (const end = Date.now() + 5000; lines().length < expected && Date.now() < end; ) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    return lines().map((line) => JSON.parse(line) as FailureEntry);
  }

  connections(): string[] {
    return [...this.output.matchAll(/^\[connection\] (.*)$/gm)].map(([, target]) => target);
  }

  async stop(): Promise<void> {
    if (this.process.exitCode !== null || this.process.signalCode !== null) return;
    const exited = new Promise((resolve) => this.process.once('exit', resolve));
    this.process.kill('SIGTERM');
    await exited;
  }
}
