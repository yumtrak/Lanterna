import { afterEach, expect, test } from 'vitest';
import { limparToken, lerToken, salvarToken } from './sessao.js';

afterEach(() => localStorage.clear());

test('guarda, lê e apaga o token', () => {
  expect(lerToken()).toBe('');
  salvarToken('abc');
  expect(lerToken()).toBe('abc');
  limparToken();
  expect(lerToken()).toBe('');
});
