import { expect, it } from 'bun:test';
import { buildExpectation, describeConsoleProblems, hasPageConditions } from './expect.js';
import { buildProgram } from '../index.js';

type El = { visible: boolean; text?: string; value?: string; attrs?: Record<string, string>; disabled?: boolean; checked?: boolean };
type Page = { text: string; title: string; href: string; elements: Record<string, El[]> };

function run(expression: string, page: Page): unknown {
  const find = (css: string) => page.elements[css] ?? [];
  const document = {
    body: { innerText: page.text },
    title: page.title,
    querySelector: (css: string) => {
      const first = find(css)[0];
      if (!first) return null;
      return {
        offsetWidth: first.visible ? 1 : 0,
        offsetHeight: 0,
        getClientRects: () => [],
        textContent: first.text ?? '',
        value: first.value,
        disabled: first.disabled ?? false,
        checked: first.checked ?? false,
        hasAttribute: (n: string) => n in (first.attrs ?? {}),
        getAttribute: (n: string) => first.attrs?.[n] ?? null,
      };
    },
    querySelectorAll: (css: string) => find(css),
  };
  return new Function('document', 'location', `return ${expression}`)(document, { href: page.href });
}

const page: Page = {
  text: 'Daftar tagihan Januari',
  title: 'Beranda - Toko',
  href: 'https://localhost:3000/tagihan-saya?x=1',
  elements: {
    'a.unduh': [{ visible: true }, { visible: false }],
    '.sembunyi': [{ visible: false }],
    '#email': [{ visible: true, value: 'a@b.id', attrs: { type: 'email', required: '' } }],
    '#kirim': [{ visible: true, disabled: true, text: 'Kirim' }],
    '#setuju': [{ visible: true, checked: true }],
    '#galat-email': [{ visible: true, text: 'Alamat email wajib diisi' }],
  },
};

it('builds text, title, url and selector conditions', () => {
  expect(run(buildExpectation({ text: 'tagihan' }).expression, page)).toBe(true);
  expect(run(buildExpectation({ text: 'tidak ada' }).expression, page)).toBe(false);
  expect(run(buildExpectation({ title: 'Toko' }).expression, page)).toBe(true);
  expect(run(buildExpectation({ url: '*/tagihan-saya*' }).expression, page)).toBe(true);
  expect(run(buildExpectation({ url: '/unggah' }).expression, page)).toBe(false);
  expect(run(buildExpectation({ selector: 'a.unduh' }).expression, page)).toBe(true);
  expect(run(buildExpectation({ selector: 'a.unduh', count: 2 }).expression, page)).toBe(true);
  expect(run(buildExpectation({ selector: 'a.unduh', count: 3 }).expression, page)).toBe(false);
  expect(run(buildExpectation({ selector: 'a.unduh', visible: true }).expression, page)).toBe(true);
  expect(run(buildExpectation({ selector: '.sembunyi', visible: true }).expression, page)).toBe(false);
});

it('requires every condition and inverts with --not', () => {
  expect(run(buildExpectation({ text: 'tagihan', title: 'Lain' }).expression, page)).toBe(false);
  expect(run(buildExpectation({ text: 'tagihan', title: 'Beranda' }).expression, page)).toBe(true);
  expect(run(buildExpectation({ text: 'galat', not: true }).expression, page)).toBe(true);
  expect(run(buildExpectation({ text: 'tagihan', not: true }).expression, page)).toBe(false);
});

it('rejects an expectation with nothing to check', () => {
  expect(() => buildExpectation({})).toThrow('at least one');
  expect(() => buildExpectation({ count: 2 })).toThrow('--selector');
  expect(() => buildExpectation({ text: 'a', visible: true })).toThrow('--selector');
});

it('registers expect with the task and tab options', () => {
  const cmd = buildProgram().commands.find((c) => c.name() === 'expect')!;
  const flags = cmd.options.map((o) => o.long);
  expect(flags).toEqual(expect.arrayContaining(['--task', '--tab', '--text', '--url', '--selector', '--not', '--timeout']));
});

it('checks the state of the first matching element', () => {
  const ok = (c: Parameters<typeof buildExpectation>[0]) => run(buildExpectation(c).expression, page);
  expect(ok({ selector: '#email', value: 'a@b.id' })).toBe(true);
  expect(ok({ selector: '#email', value: 'lain' })).toBe(false);
  expect(ok({ selector: '#email', attr: 'type=email' })).toBe(true);
  expect(ok({ selector: '#email', attr: 'required' })).toBe(true);
  expect(ok({ selector: '#email', attr: 'type=text' })).toBe(false);
  expect(ok({ selector: '#kirim', disabled: true })).toBe(true);
  expect(ok({ selector: '#kirim', enabled: true })).toBe(false);
  expect(ok({ selector: '#setuju', checked: true })).toBe(true);
  expect(ok({ selector: '#galat-email', visible: true, hasText: 'wajib' })).toBe(true);
  expect(ok({ selector: '#galat-email', hasText: 'salah' })).toBe(false);
  expect(ok({ selector: '#tidak-ada', hasText: 'x' })).toBe(false);
  expect(ok({ selector: '#tidak-ada', not: true })).toBe(true);
});

it('matches page text against a regular expression and rejects a bad one', () => {
  expect(run(buildExpectation({ matches: 'tagihan\\s+Jan' }).expression, page)).toBe(true);
  expect(run(buildExpectation({ matches: '^Daftar' }).expression, page)).toBe(true);
  expect(run(buildExpectation({ matches: '\\d{4}' }).expression, page)).toBe(false);
  expect(() => buildExpectation({ matches: '(' })).toThrow('regular expression');
});

it('refuses element checks without a selector and contradictory states', () => {
  expect(() => buildExpectation({ text: 'x', value: 'a' })).toThrow('--selector');
  expect(() => buildExpectation({ text: 'x', checked: true })).toThrow('--selector');
  expect(() => buildExpectation({ selector: '#a', enabled: true, disabled: true })).toThrow('not both');
  expect(() => buildExpectation({ selector: '#a', attr: '=x' })).toThrow('name');
});

it('tells page conditions from a console-only check', () => {
  expect(hasPageConditions({})).toBe(false);
  expect(hasPageConditions({ not: true })).toBe(false);
  expect(hasPageConditions({ selector: '#a' })).toBe(true);
  expect(hasPageConditions({ matches: 'x' })).toBe(true);
});

it('lists console errors with their source and uncaught exceptions with their first line', () => {
  expect(describeConsoleProblems({ logs: [], errors: [] })).toEqual([]);
  expect(
    describeConsoleProblems({
      logs: [{ text: 'Gagal memuat', url: 'http://x/app.js', line: 2 }, { text: 'tanpa sumber' }],
      errors: [{ message: 'Error: boom\n    at a (b:1)' }],
    }),
  ).toEqual(['console.error: Gagal memuat (http://x/app.js:3)', 'console.error: tanpa sumber', 'uncaught: Error: boom']);
});

it('parses --no-console-errors as consoleErrors false and leaves the check off otherwise', () => {
  const parse = (args: string[]) => {
    const cmd = buildProgram().commands.find((c) => c.name() === 'expect')!;
    cmd.parseOptions(args);
    return cmd.opts().consoleErrors;
  };
  expect(parse([])).not.toBe(false);
  expect(parse(['--no-console-errors'])).toBe(false);
});
