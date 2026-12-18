import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export interface TestResult {
  file: string;
  name: string;
  passed: boolean;
  attempts: number;
  seconds: number;
  output: string;
  timedOut: boolean;
}

export interface RunOptions {
  timeoutMs: number;
  retries: number;
  workers: number;
  env: NodeJS.ProcessEnv;
  onResult?: (result: TestResult) => void;
}

const SCRIPT_PATTERN = /\.(sh|bash)$/;
const OUTPUT_LIMIT = 20_000;

export function discoverTests(inputs: string[]): string[] {
  const found: string[] = [];
  for (const input of inputs) {
    const stat = fs.statSync(input);
    if (stat.isDirectory()) {
      const entries = fs.readdirSync(input).sort();
      for (const entry of entries) {
        const full = path.join(input, entry);
        if (fs.statSync(full).isFile() && SCRIPT_PATTERN.test(entry)) found.push(full);
      }
    } else {
      found.push(input);
    }
  }
  return found;
}

export function testName(file: string): string {
  return path.basename(file).replace(SCRIPT_PATTERN, '');
}

function taskNameFor(name: string, attempt: number): string {
  return `test-${name.replace(/[^A-Za-z0-9_-]/g, '-')}-${process.pid}-${attempt}`;
}

function runAttempt(file: string, name: string, attempt: number, options: RunOptions): Promise<{ passed: boolean; output: string; timedOut: boolean }> {
  return new Promise((resolve) => {
    const task = taskNameFor(name, attempt);
    const env = { ...options.env, AGENTS_BROWSER_TASK: task, BROWSER_TEST_TASK: task, BROWSER_TEST_NAME: name, BROWSER_TEST_ATTEMPT: String(attempt) };
    const child = spawn('bash', [file], { env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    let output = '';
    let timedOut = false;
    const collect = (chunk: Buffer) => {
      output += chunk.toString();
      if (output.length > OUTPUT_LIMIT) output = output.slice(output.length - OUTPUT_LIMIT);
    };
    child.stdout.on('data', collect);
    child.stderr.on('data', collect);
    const timer = setTimeout(() => {
      timedOut = true;
      try {
        process.kill(-child.pid!, 'SIGKILL');
      } catch {
        child.kill('SIGKILL');
      }
    }, options.timeoutMs);
    child.on('error', (error) => {
      clearTimeout(timer);
      resolve({ passed: false, output: `${output}${error.message}\n`, timedOut });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ passed: code === 0 && !timedOut, output, timedOut });
    });
  });
}

async function runTest(file: string, options: RunOptions): Promise<TestResult> {
  const name = testName(file);
  const started = Date.now();
  let last = { passed: false, output: '', timedOut: false };
  let attempts = 0;
  while (attempts <= options.retries) {
    attempts += 1;
    last = await runAttempt(file, name, attempts, options);
    if (last.passed) break;
  }
  return { file, name, passed: last.passed, attempts, seconds: (Date.now() - started) / 1000, output: last.output, timedOut: last.timedOut };
}

export async function runTests(files: string[], options: RunOptions): Promise<TestResult[]> {
  const results: TestResult[] = new Array(files.length);
  let next = 0;
  const worker = async () => {
    while (next < files.length) {
      const index = next++;
      results[index] = await runTest(files[index]!, options);
      options.onResult?.(results[index]!);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(options.workers, files.length)) }, worker));
  return results;
}

function escapeXml(value: string): string {
  return value.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]!).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
}

export function junitXml(results: TestResult[]): string {
  const failures = results.filter((r) => !r.passed).length;
  const total = results.reduce((sum, r) => sum + r.seconds, 0).toFixed(3);
  const cases = results.map((r) => {
    const head = `<testcase name="${escapeXml(r.name)}" classname="browser" time="${r.seconds.toFixed(3)}"`;
    if (r.passed) return `${head}/>`;
    const message = r.timedOut ? 'timed out' : 'script exited non-zero';
    return `${head}><failure message="${message}">${escapeXml(r.output)}</failure></testcase>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<testsuite name="browser" tests="${results.length}" failures="${failures}" time="${total}">\n${cases.join('\n')}\n</testsuite>\n`;
}
