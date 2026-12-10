import { expect, test } from 'vitest';
import { matizDoSlug, nomesDosAutores } from './utils.js';

test('matizDoSlug é estável e fica entre 0 e 359', () => {
  const a = matizDoSlug('dom-casmurro');
  expect(a).toBe(matizDoSlug('dom-casmurro'));
  for (const s of ['iracema', 'o-guarani', 'quincas-borba']) {
    expect(matizDoSlug(s)).toBeGreaterThanOrEqual(0);
    expect(matizDoSlug(s)).toBeLessThan(360);
  }
  expect(matizDoSlug('iracema')).not.toBe(matizDoSlug('o-cortico'));
});

test('nomesDosAutores junta com vírgula', () => {
  expect(nomesDosAutores([{ name: 'A' }, { name: 'B' }])).toBe('A, B');
});
