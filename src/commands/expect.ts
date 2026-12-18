export interface ExpectConditions {
  text?: string;
  title?: string;
  url?: string;
  selector?: string;
  visible?: boolean;
  count?: number;
  not?: boolean;
}

export function buildExpectation(c: ExpectConditions): { expression: string; description: string } {
  const parts: string[] = [];
  const names: string[] = [];
  if (c.text !== undefined) {
    parts.push(`document.body.innerText.includes(${JSON.stringify(c.text)})`);
    names.push(`text "${c.text}"`);
  }
  if (c.title !== undefined) {
    parts.push(`document.title.includes(${JSON.stringify(c.title)})`);
    names.push(`title "${c.title}"`);
  }
  if (c.url !== undefined) {
    const source = c.url.includes('*')
      ? '^' + c.url.split('*').map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$'
      : c.url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    parts.push(`new RegExp(${JSON.stringify(source)}).test(location.href)`);
    names.push(`url "${c.url}"`);
  }
  if (c.selector !== undefined) {
    const sel = JSON.stringify(c.selector);
    if (c.count !== undefined) {
      parts.push(`document.querySelectorAll(${sel}).length === ${c.count}`);
      names.push(`${c.count} of "${c.selector}"`);
    } else if (c.visible) {
      parts.push(`(() => { const e = document.querySelector(${sel}); return !!e && !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length); })()`);
      names.push(`"${c.selector}" visible`);
    } else {
      parts.push(`!!document.querySelector(${sel})`);
      names.push(`"${c.selector}" present`);
    }
  }
  if (parts.length === 0) throw new Error('Pass at least one of --text, --title, --url or --selector');
  if (c.count !== undefined && c.selector === undefined) throw new Error('--count needs --selector');
  if (c.visible && c.selector === undefined) throw new Error('--visible needs --selector');
  const joined = parts.map((p) => `(${p})`).join(' && ');
  return {
    expression: c.not ? `!(${joined})` : joined,
    description: `${c.not ? 'not ' : ''}${names.join(' and ')}`,
  };
}

export const EXPECT_PAGE_SUMMARY = `JSON.stringify({ title: document.title, url: location.href, text: document.body.innerText.slice(0, 200) })`;
