import { afterAll, beforeAll, expect, it } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { discoverTests, junitXml, runTests, testName } from './test-runner.js';

let dir: string;
const write = (name: string, body: string) => {
  const file = path.join(dir, name);
  fs.writeFileSync(file, body);
  return file;
};

beforeAll(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'browser-test-runner-'));
});
afterAll(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

const options = { timeoutMs: 5000, retries: 0, workers: 1, env: process.env };

it('passes a script that exits 0 and fails one that exits 1, with its output', async () => {
  const ok = write('ok.sh', 'echo fine\n');
  const bad = write('bad.sh', 'echo "Expected text not met" >&2\nexit 1\n');
  const [a, b] = await runTests([ok, bad], options);
  expect(a!.passed).toBe(true);
  expect(b!.passed).toBe(false);
  expect(b!.output).toContain('Expected text not met');
});

it('gives each script its own browser task name', async () => {
  const show = write('task.sh', 'echo "$AGENTS_BROWSER_TASK $BROWSER_TEST_NAME"\n');
  const other = write('other.sh', 'echo "$AGENTS_BROWSER_TASK $BROWSER_TEST_NAME"\n');
  const [a, b] = await runTests([show, other], { ...options, workers: 2 });
  expect(a!.output).toMatch(/^test-task-\d+-1 task/);
  expect(b!.output).toMatch(/^test-other-\d+-1 other/);
  expect(a!.output.split(' ')[0]).not.toBe(b!.output.split(' ')[0]);
});

it('retries a failing script and reports the attempts', async () => {
  const marker = path.join(dir, 'marker');
  const flaky = write('flaky.sh', `if [ -e ${marker} ]; then exit 0; fi\ntouch ${marker}\nexit 1\n`);
  const [r] = await runTests([flaky], { ...options, retries: 1 });
  expect(r!.passed).toBe(true);
  expect(r!.attempts).toBe(2);
});

it('kills a script that runs past the timeout', async () => {
  const hang = write('hang.sh', 'sleep 30\n');
  const [r] = await runTests([hang], { ...options, timeoutMs: 300 });
  expect(r!.passed).toBe(false);
  expect(r!.timedOut).toBe(true);
});

it('finds scripts in a directory and writes JUnit XML', async () => {
  const sub = fs.mkdtempSync(path.join(dir, 'suite-'));
  fs.writeFileSync(path.join(sub, 'b.sh'), 'exit 1\n');
  fs.writeFileSync(path.join(sub, 'a.sh'), 'exit 0\n');
  fs.writeFileSync(path.join(sub, 'notes.txt'), 'x');
  const files = discoverTests([sub]);
  expect(files.map(testName)).toEqual(['a', 'b']);
  const xml = junitXml(await runTests(files, options));
  expect(xml).toContain('tests="2" failures="1"');
  expect(xml).toContain('<testcase name="a"');
  expect(xml).toContain('<failure message="script exited non-zero">');
});

it('registers test with its run options', async () => {
  const { buildProgram } = await import('../index.js');
  const cmd = buildProgram().commands.find((c) => c.name() === 'test')!;
  expect(cmd.options.map((o) => o.long)).toEqual(expect.arrayContaining(['--retries', '--timeout', '--workers', '--junit']));
});
