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
  const url = 'data:text/html,<title>t</title><label>Email <input id=e></label>';
  const { targetId } = await cdp.send('Target.createTarget', { url }) as { targetId: string };
  await Bun.sleep(500);
  const key = 'empty@endpoint-0';
  const task = { id: 'empty', name: 'empty', profile: key, tabs: { a: targetId },
    currentTabId: 'a', createdAt: Date.now(), lastActionAt: Date.now(), pid: browser.pid };
  const service = new BrowserService();
  (service as any).connections.set(key, { cdp, backend: 'cdp', browserType: 'chrome', key,
    profile: 'empty', pid: browser.pid, tasks: new Map([['empty', task]]), sessionCache: new Map() });

  const read = () => service.evaluate('empty', 'a', 'document.getElementById("e").value');
  let typed: unknown = '';
  for (let attempt = 0; attempt < 100 && typed !== 'ada@contoh.id'; attempt++) {
    await service.type('empty', 'Email', 'ada@contoh.id').catch(() => {});
    typed = await read().catch(() => '');
    await Bun.sleep(25);
  }
  await service.type('empty', 'Email', '-more');
  const appended = await read();
  await service.type('empty', 'Email', 'replaced', undefined, true);
  const replaced = await read();
  await service.type('empty', 'Email', '', undefined, true);
  console.log(JSON.stringify({ typed, appended, replaced, cleared: await read() }));
} finally {
  clearTimeout(deadline);
  await cdp.close();
  browser.kill();
  await browser.exited;
}
