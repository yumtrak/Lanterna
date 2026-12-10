import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, test } from 'vitest';
import { analisarTexto, agruparEmSecoes } from './analise.js';
import { detectarCapitulos } from './capitulos.js';

// Textos reais já baixados (ficam em tools/importador/cache-legado).
const livro = (id) => JSON.parse(readFileSync(resolve(process.cwd(), '..', 'tools', 'importador', 'cache-legado', `${id}.json`), 'utf8')).content;

test('Memórias Póstumas: detecta cerca de 160 capítulos', () => {
  const n = detectarCapitulos(livro(54829)).capitulos.length;
  expect(n).toBeGreaterThanOrEqual(155);
  expect(n).toBeLessThanOrEqual(165);
});

test('Dom Casmurro: detecta cerca de 148 capítulos', () => {
  const n = detectarCapitulos(livro(55752)).capitulos.length;
  expect(n).toBeGreaterThanOrEqual(143);
  expect(n).toBeLessThanOrEqual(153);
});

test('os capítulos cobrem o texto sem buracos nem sobreposição', () => {
  const texto = livro(69187);
  const { capitulos } = analisarTexto(texto);
  for (let i = 1; i < capitulos.length; i++) expect(capitulos[i].inicioChar).toBe(capitulos[i - 1].fimChar);
  expect(capitulos.at(-1).fimChar).toBeLessThanOrEqual(texto.length);
});

test('texto sem capítulos cai em partes de tamanho fixo (fallback)', () => {
  const paragrafos = Array.from({ length: 400 }, (_, i) => `Este é o parágrafo número ${i} de um conto sem títulos de capítulo, com texto suficiente para ocupar espaço.`);
  const texto = paragrafos.join('\n\n');
  const r = analisarTexto(texto);
  expect(r.porSecoes).toBe(true);
  expect(r.capitulos.length).toBeGreaterThan(2);
  expect(r.capitulos[0].inicioChar).toBe(0);
  expect(r.capitulos.at(-1).fimChar).toBe(texto.length);
  expect(r.capitulos[1].nomeCompleto).toBe('Parte 2');
});

test('agruparEmSecoes começa cada parte no início de um parágrafo', () => {
  const blocos = Array.from({ length: 50 }, (_, i) => ({ texto: 'x'.repeat(999), inicioChar: i * 1001, fimChar: i * 1001 + 999 }));
  const partes = agruparEmSecoes(blocos, 50 * 1001);
  expect(partes.every((p) => blocos.some((b) => b.inicioChar === p.inicioChar))).toBe(true);
});
