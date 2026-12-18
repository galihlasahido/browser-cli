import { expect, it } from 'bun:test';
import { ignoresHttpsErrors, withIgnoreHttpsErrors } from './chrome-options.js';

it('adds and removes the flag without disturbing other options', () => {
  const on = withIgnoreHttpsErrors({ headless: true, args: ['--lang=id'] }, true)!;
  expect(on.args).toEqual(['--lang=id', '--ignore-certificate-errors']);
  expect(on.headless).toBe(true);
  expect(ignoresHttpsErrors(on)).toBe(true);
  expect(withIgnoreHttpsErrors(on, true)!.args).toEqual(['--lang=id', '--ignore-certificate-errors']);
  const off = withIgnoreHttpsErrors(on, false)!;
  expect(off.args).toEqual(['--lang=id']);
  expect(ignoresHttpsErrors(off)).toBe(false);
});

it('leaves no empty chrome block behind', () => {
  expect(withIgnoreHttpsErrors(undefined, false)).toBeUndefined();
  expect(withIgnoreHttpsErrors(withIgnoreHttpsErrors(undefined, true), false)).toBeUndefined();
});
