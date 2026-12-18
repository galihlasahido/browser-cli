export interface ExpectConditions {
  text?: string;
  matches?: string;
  title?: string;
  url?: string;
  selector?: string;
  visible?: boolean;
  count?: number;
  hasText?: string;
  value?: string;
  attr?: string;
  enabled?: boolean;
  disabled?: boolean;
  checked?: boolean;
  not?: boolean;
}

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function buildExpectation(c: ExpectConditions): { expression: string; description: string } {
  const parts: string[] = [];
  const names: string[] = [];
  if (c.text !== undefined) {
    parts.push(`document.body.innerText.includes(${JSON.stringify(c.text)})`);
    names.push(`text "${c.text}"`);
  }
  if (c.matches !== undefined) {
    try {
      new RegExp(c.matches);
    } catch {
      throw new Error(`--matches is not a valid regular expression: ${c.matches}`);
    }
    parts.push(`new RegExp(${JSON.stringify(c.matches)}).test(document.body.innerText)`);
    names.push(`text matching /${c.matches}/`);
  }
  if (c.title !== undefined) {
    parts.push(`document.title.includes(${JSON.stringify(c.title)})`);
    names.push(`title "${c.title}"`);
  }
  if (c.url !== undefined) {
    const source = c.url.includes('*') ? '^' + c.url.split('*').map(escapeRegex).join('.*') + '$' : escapeRegex(c.url);
    parts.push(`new RegExp(${JSON.stringify(source)}).test(location.href)`);
    names.push(`url "${c.url}"`);
  }
  const elementChecks: string[] = [];
  const elementNames: string[] = [];
  if (c.visible) {
    elementChecks.push('!!(e.offsetWidth || e.offsetHeight || e.getClientRects().length)');
    elementNames.push('visible');
  }
  if (c.hasText !== undefined) {
    elementChecks.push(`(e.textContent || '').includes(${JSON.stringify(c.hasText)})`);
    elementNames.push(`containing "${c.hasText}"`);
  }
  if (c.value !== undefined) {
    elementChecks.push(`e.value === ${JSON.stringify(c.value)}`);
    elementNames.push(`with value "${c.value}"`);
  }
  if (c.attr !== undefined) {
    const at = c.attr.indexOf('=');
    const name = at < 0 ? c.attr : c.attr.slice(0, at);
    if (!name) throw new Error('--attr takes name or name=value');
    elementChecks.push(
      at < 0 ? `e.hasAttribute(${JSON.stringify(name)})` : `e.getAttribute(${JSON.stringify(name)}) === ${JSON.stringify(c.attr.slice(at + 1))}`,
    );
    elementNames.push(`with attribute ${c.attr}`);
  }
  if (c.enabled && c.disabled) throw new Error('Pass --enabled or --disabled, not both');
  if (c.enabled) {
    elementChecks.push('!e.disabled');
    elementNames.push('enabled');
  }
  if (c.disabled) {
    elementChecks.push('!!e.disabled');
    elementNames.push('disabled');
  }
  if (c.checked) {
    elementChecks.push('!!e.checked');
    elementNames.push('checked');
  }
  if (c.selector === undefined) {
    if (c.count !== undefined) throw new Error('--count needs --selector');
    if (elementChecks.length > 0) throw new Error('--visible, --has-text, --value, --attr, --enabled, --disabled and --checked need --selector');
  } else {
    const sel = JSON.stringify(c.selector);
    if (c.count !== undefined) {
      parts.push(`document.querySelectorAll(${sel}).length === ${c.count}`);
      names.push(`${c.count} of "${c.selector}"`);
    }
    if (elementChecks.length > 0 || c.count === undefined) {
      parts.push(`(() => { const e = document.querySelector(${sel}); return !!e${elementChecks.map((k) => ` && ${k}`).join('')}; })()`);
      names.push(`"${c.selector}" ${elementNames.length > 0 ? elementNames.join(' and ') : 'present'}`);
    }
  }
  if (parts.length === 0) throw new Error('Pass at least one of --text, --matches, --title, --url or --selector');
  const joined = parts.map((p) => `(${p})`).join(' && ');
  return {
    expression: c.not ? `!(${joined})` : joined,
    description: `${c.not ? 'not ' : ''}${names.join(' and ')}`,
  };
}

export const EXPECT_PAGE_SUMMARY = `JSON.stringify({ title: document.title, url: location.href, text: document.body.innerText.slice(0, 200) })`;

export function hasPageConditions(c: ExpectConditions): boolean {
  return [c.text, c.matches, c.title, c.url, c.selector].some((value) => value !== undefined);
}

export interface ConsoleProblems {
  logs: { text: string; url?: string; line?: number }[];
  errors: { message: string }[];
}

export function describeConsoleProblems({ logs, errors }: ConsoleProblems): string[] {
  const where = (url?: string, line?: number) => (url ? ` (${url}${line !== undefined ? `:${line + 1}` : ''})` : '');
  return [
    ...logs.map((entry) => `console.error: ${entry.text}${where(entry.url, entry.line)}`),
    ...errors.map((entry) => `uncaught: ${entry.message.split('\n')[0]}`),
  ];
}
