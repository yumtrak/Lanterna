import test from 'node:test';
import assert from 'node:assert/strict';
import { sqlTexto, sqlBase64, urlsDoLivro, separarLicenca, juntarVolumes, sqlLivro } from './importar.mjs';

test('sqlTexto escapa aspas e barras, e trata nulo e número', () => {
  assert.equal(sqlTexto("D'Ávila \\ x"), "'D''Ávila \\\\ x'");
  assert.equal(sqlTexto(null), 'NULL');
  assert.equal(sqlTexto(1899), '1899');
});

test('urlsDoLivro monta o caminho do espelho (ID de 1, 2 e 4 dígitos)', () => {
  assert.ok(urlsDoLivro(1342, ['http://m']).includes('http://m/1/3/4/1342/1342-0.txt'));
  assert.ok(urlsDoLivro(84, ['http://m']).includes('http://m/8/84/84-0.txt'));
  assert.ok(urlsDoLivro(5, ['http://m']).includes('http://m/0/5/5.txt'));
});

test('separarLicenca divide cabeçalho/corpo/rodapé e recusa texto sem marcadores', () => {
  const t = 'Aviso A\n*** START OF THE PROJECT GUTENBERG EBOOK 1 ***\nCorpo do livro\n*** END OF THE PROJECT GUTENBERG EBOOK 1 ***\nAviso B';
  const r = separarLicenca(t);
  assert.equal(r.corpo, 'Corpo do livro');
  assert.ok(r.cabecalho.startsWith('Aviso A'));
  assert.ok(r.rodape.endsWith('Aviso B'));
  assert.throws(() => separarLicenca('sem marcadores'));
});

test('juntarVolumes mantém a ordem e usa o cabeçalho do 1º e o rodapé do último', () => {
  const r = juntarVolumes([{ corpo: 'VOL1', cabecalho: 'H1', rodape: 'F1' }, { corpo: 'VOL2', cabecalho: 'H2', rodape: 'F2' }]);
  assert.equal(r.texto, 'VOL1\n\nVOL2');
  assert.equal(r.cabecalho, 'H1');
  assert.equal(r.rodape, 'F2');
});

test('o texto vai ao SQL em base64 e volta idêntico (acentos, aspas, ${} e emoji)', () => {
  const original = "Ação 'x' \"y\" ${nome} \\ ✦ ç\nlinha 2";
  const m = /FROM_BASE64\('([^']+)'\)/.exec(sqlBase64(original));
  assert.equal(Buffer.from(m[1], 'base64').toString('utf8'), original);
  const sql = sqlLivro({ slug: 'x', title: "T'", year: 1900, gutenbergIds: [1], autor: 'a', categoria: 'c' }, { texto: original, cabecalho: null, rodape: null, origem: 'teste', notas: 'n' });
  assert.ok(!sql.includes('${nome}'), 'o texto cru não pode aparecer no SQL (Flyway interpreta ${...})');
});
