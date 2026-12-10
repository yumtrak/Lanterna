import { expect, test } from 'vitest';
import { validarEmail, validarNome, validarSenha } from './validacao.js';

test('e-mail', () => {
  expect(validarEmail(' ana@exemplo.com ')).toBe('');
  for (const ruim of ['', 'ana', 'ana@', '@x.com', 'ana@x', 'a na@x.com', null]) expect(validarEmail(ruim)).not.toBe('');
});
test('nome de 2 a 80 caracteres', () => {
  expect(validarNome('Ana')).toBe('');
  expect(validarNome('A')).not.toBe('');
  expect(validarNome('x'.repeat(81))).not.toBe('');
});
test('senha: 8+ caracteres, letra e número, no máximo 72 bytes (igual ao backend)', () => {
  expect(validarSenha('senha1234')).toBe('');
  expect(validarSenha('curta1')).not.toBe('');
  expect(validarSenha('somenteletras')).not.toBe('');
  expect(validarSenha('123456789')).not.toBe('');
  expect(validarSenha('a1' + 'x'.repeat(70))).toBe(''); // 72 bytes
  expect(validarSenha('a1' + 'x'.repeat(71))).not.toBe(''); // 73 bytes
  expect(validarSenha('é1'.repeat(30))).not.toBe(''); // acento = 2 bytes
});
