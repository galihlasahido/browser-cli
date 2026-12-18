import { expect, it } from 'bun:test';
import { buildExpectation } from './expect.js';
import { buildProgram } from '../index.js';

type Page = { text: string; title: string; href: string; elements: Record<string, { visible: boolean }[]> };

function run(expression: string, page: Page): unknown {
  const find = (css: string) => page.elements[css] ?? [];
  const document = {
    body: { innerText: page.text },
    title: page.title,
    querySelector: (css: string) => {
      const first = find(css)[0];
      return first ? { offsetWidth: first.visible ? 1 : 0, offsetHeight: 0, getClientRects: () => [] } : null;
    },
    querySelectorAll: (css: string) => find(css),
  };
  return new Function('document', 'location', `return ${expression}`)(document, { href: page.href });
}

const page: Page = {
  text: 'Daftar tagihan Januari',
  title: 'Beranda - Toko',
  href: 'https://localhost:3000/tagihan-saya?x=1',
  elements: { 'a.unduh': [{ visible: true }, { visible: false }], '.sembunyi': [{ visible: false }] },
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
