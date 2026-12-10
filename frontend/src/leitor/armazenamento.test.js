import { afterEach, expect, test } from 'vitest';
import { PREFIXO, lerJson, lerPreferencias, normalizarPreferencias, salvarJson } from './armazenamento.js';

afterEach(() => localStorage.clear());

test('normalizarPreferencias troca valores inválidos por padrões válidos', () => {
  expect(normalizarPreferencias({ tema: 'rosa', fonte: 99, entrelinha: -4 })).toEqual({ tema: 'papel', fonte: 4, entrelinha: 0 });
  expect(normalizarPreferencias(null)).toEqual({ tema: 'papel', fonte: 1, entrelinha: 1 });
});

test('salva e lê JSON; JSON corrompido volta ao padrão', () => {
  expect(salvarJson('a', { x: 1 })).toBe(true);
  expect(lerJson('a', null)).toEqual({ x: 1 });
  localStorage.setItem('b', '{quebrado');
  expect(lerJson('b', 'padrao')).toBe('padrao');
});

test('lerPreferencias usa as preferências salvas', () => {
  salvarJson(`${PREFIXO}preferencias`, { tema: 'noite', fonte: 3, entrelinha: 2 });
  expect(lerPreferencias()).toEqual({ tema: 'noite', fonte: 3, entrelinha: 2 });
});
