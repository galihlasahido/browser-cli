import type { ChromeOptions } from './types.js';

export const IGNORE_HTTPS_ERRORS_ARG = '--ignore-certificate-errors';

export function ignoresHttpsErrors(chrome: ChromeOptions | undefined): boolean {
  return chrome?.args?.includes(IGNORE_HTTPS_ERRORS_ARG) ?? false;
}

export function withIgnoreHttpsErrors(chrome: ChromeOptions | undefined, on: boolean): ChromeOptions | undefined {
  const rest = (chrome?.args ?? []).filter((arg) => arg !== IGNORE_HTTPS_ERRORS_ARG);
  const args = on ? [...rest, IGNORE_HTTPS_ERRORS_ARG] : rest;
  const next: ChromeOptions = { ...chrome };
  if (args.length > 0) next.args = args;
  else delete next.args;
  return Object.keys(next).length > 0 ? next : undefined;
}
