import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { BrowserService } from '../service.js';
import { CDPClient } from '../cdp.js';

const directory = process.env.AGENTS_HOME!;
const browser = Bun.spawn([
  process.argv[2]!, '--headless', '--remote-debugging-port=0', '--use-mock-keychain', '--password-store=basic',
  `--user-data-dir=${join(directory, 'chrome')}`, 'about:blank',
], { stdout: 'ignore', stderr: 'ignore' });
const cdp = new CDPClient();
const deadline = setTimeout(() => { browser.kill(); process.exit(2); }, 20_000);

try {
  let address = '';
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      const [port, endpoint] = (await readFile(join(directory, 'chrome/DevToolsActivePort'), 'utf8')).trim().split('\n');
      address = `ws://127.0.0.1:${port}${endpoint}`;
      break;
    } catch { await Bun.sleep(50); }
  }
  assert.ok(address, 'Chromium must expose its real CDP endpoint');
  await cdp.connect(address);
  const url = `file://${join(import.meta.dir, 'console-early.html')}`;
  const { targetId } = await cdp.send('Target.createTarget', { url }) as { targetId: string };
  await Bun.sleep(500);
  const key = 'early@endpoint-0';
  const task = { id: 'early', name: 'early', profile: key, tabs: { a: targetId },
    currentTabId: 'a', createdAt: Date.now(), lastActionAt: Date.now(), pid: browser.pid };
  const service = new BrowserService();
  (service as any).connections.set(key, { cdp, backend: 'cdp', browserType: 'chrome', key,
    profile: 'early', pid: browser.pid, tasks: new Map([['early', task]]), sessionCache: new Map() });

  let logs: { text: string }[] = [];
  let errors: { message: string }[] = [];
  for (let attempt = 0; attempt < 100 && (logs.length === 0 || errors.length === 0); attempt++) {
    logs = await service.getConsoleLogs('early', { level: 'error' });
    errors = await service.getErrors('early');
    await Bun.sleep(25);
  }
  console.log(JSON.stringify({
    logs: logs.map((l) => l.text),
    errors: errors.map((e) => e.message.split('\n')[0]),
  }));
} finally {
  clearTimeout(deadline);
  await cdp.close();
  browser.kill();
  await browser.exited;
}
