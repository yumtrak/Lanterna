// Importador do catálogo do Lanterna (uso: node tools/importador/importar.mjs [--offline] [--baixar]).
// Lê catalogo.config.json, obtém o texto de cada livro e GERA arquivos SQL do Flyway em
// backend/src/main/resources/db/migration/. O backend aplica esses SQLs sozinho ao subir.
//   --offline : nunca baixa nada (usa só o cache local)
//   --baixar  : ignora o cache do legado e baixa dos espelhos (traz o aviso de licença completo)
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '../..');
const SAIDA_SQL = path.join(RAIZ, 'backend/src/main/resources/db/migration');
const CACHE_LEGADO = path.join(AQUI, 'cache-legado'); // JSON do projeto antigo (já com o texto limpo)
const CACHE_BRUTO = path.join(AQUI, 'cache');         // textos brutos baixados (fora do Git)

// Regra do Gutenberg: programas só podem acessar os ESPELHOS, nunca www.gutenberg.org.
export const ESPELHOS = [
  'https://gutenberg.pglaf.org',
  'https://aleph.pglaf.org',
  'https://ftp.nl.freebsd.org/os/Linux/distr/gutenberg',
];

// ---------- funções puras (testadas em importar.test.mjs) ----------

/** Vira literal SQL: texto entre aspas simples (escapando ' e \), número, ou NULL. */
export function sqlTexto(v) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return String(v);
  return "'" + String(v).replace(/\\/g, '\\\\').replace(/'/g, "''") + "'";
}

/** Textos grandes vão em base64: não precisam de escape e não quebram o SQL. */
export function sqlBase64(texto) {
  if (texto === null || texto === undefined || texto === '') return 'NULL';
  const b64 = Buffer.from(texto, 'utf8').toString('base64');
  return `CONVERT(FROM_BASE64('${b64}') USING utf8mb4)`;
}

/** Endereços possíveis de um livro nos espelhos: ID 1342 -> 1/3/4/1342/1342-0.txt ; ID 84 -> 8/84/84-0.txt. */
export function urlsDoLivro(id, espelhos = ESPELHOS) {
  const d = String(id);
  const pastas = d.length === 1 ? '0' : d.slice(0, -1).split('').join('/');
  const arquivos = [`${d}-0.txt`, `${d}-8.txt`, `${d}.txt`]; // UTF-8, ISO-8859-1, ASCII
  return espelhos.flatMap((e) => arquivos.map((a) => `${e}/${pastas}/${d}/${a}`));
}

export function normalizar(t) {
  return t.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
}

/** Separa cabeçalho de licença, corpo e rodapé de licença. Recusa texto sem os marcadores. */
export function separarLicenca(bruto) {
  const t = normalizar(bruto);
  const ini = /\*\*\* ?START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*\*\*\*[^\n]*\n/i.exec(t);
  const fim = /\*\*\* ?END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^\n]*\*\*\*/i.exec(t);
  if (!ini || !fim || fim.index <= ini.index) throw new Error('marcadores START/END do Gutenberg não encontrados');
  return {
    cabecalho: t.slice(0, ini.index + ini[0].length).trim(),
    corpo: t.slice(ini.index + ini[0].length, fim.index).trim(),
    rodape: t.slice(fim.index).trim(),
  };
}

/** Junta volumes na ordem dada (O Guarani = 2 volumes). Cabeçalho do 1º, rodapé do último. */
export function juntarVolumes(partes) {
  return {
    texto: partes.map((p) => p.corpo).join('\n\n'),
    cabecalho: partes[0].cabecalho ?? null,
    rodape: partes[partes.length - 1].rodape ?? null,
  };
}

export function sqlAutoresCategorias(cfg) {
  const cats = cfg.categorias.map((c) => `(${sqlTexto(c.slug)}, ${sqlTexto(c.name)})`).join(',\n  ');
  const auts = cfg.autores
    .map((a) => `(${[a.slug, a.name, a.birthYear, a.deathYear, a.birthplace, a.bio, a.wikipediaUrl].map(sqlTexto).join(', ')})`)
    .join(',\n  ');
  return `-- Gerado por tools/importador/importar.mjs — não edite à mão (rode o importador de novo).
-- Migração REPETÍVEL do Flyway: reexecuta sozinha se o arquivo mudar; por isso usa "upsert".
INSERT INTO categories (slug, name) VALUES
  ${cats}
AS novo ON DUPLICATE KEY UPDATE name = novo.name;

INSERT INTO authors (slug, name, birth_year, death_year, birthplace, bio, wikipedia_url) VALUES
  ${auts}
AS novo ON DUPLICATE KEY UPDATE name = novo.name, birth_year = novo.birth_year, death_year = novo.death_year,
  birthplace = novo.birthplace, bio = novo.bio, wikipedia_url = novo.wikipedia_url;
`;
}

export function sqlLivro(l, o) {
  const s = sqlTexto(l.slug);
  const url = `https://www.gutenberg.org/ebooks/${l.gutenbergIds[0]}`;
  const sinopseSql = l.sinopse ? sqlTexto(l.sinopse) : 'NULL';
  return `-- Gerado por tools/importador/importar.mjs — não edite à mão. Origem do texto: ${o.origem}.
INSERT INTO books (slug, title, publication_year, gutenberg_ids, source, source_url, rights_status, rights_notes, sinopse)
VALUES (${s}, ${sqlTexto(l.title)}, ${sqlTexto(l.year)}, ${sqlTexto(l.gutenbergIds.join(','))}, 'Project Gutenberg', ${sqlTexto(url)}, 'dominio-publico', ${sqlTexto(o.notas)}, ${sinopseSql})
AS novo ON DUPLICATE KEY UPDATE title = novo.title, publication_year = novo.publication_year, gutenberg_ids = novo.gutenberg_ids,
  source = novo.source, source_url = novo.source_url, rights_status = novo.rights_status, rights_notes = novo.rights_notes, sinopse = novo.sinopse;

INSERT IGNORE INTO book_authors (book_id, author_id)
SELECT b.id, a.id FROM books b JOIN authors a ON a.slug = ${sqlTexto(l.autor)} WHERE b.slug = ${s};

INSERT IGNORE INTO book_categories (book_id, category_id)
SELECT b.id, c.id FROM books b JOIN categories c ON c.slug = ${sqlTexto(l.categoria)} WHERE b.slug = ${s};

INSERT INTO book_contents (book_id, content, license_header, license_footer)
VALUES ((SELECT id FROM books WHERE slug = ${s}), ${sqlBase64(o.texto)}, ${sqlBase64(o.cabecalho)}, ${sqlBase64(o.rodape)})
AS novo ON DUPLICATE KEY UPDATE content = novo.content, license_header = novo.license_header, license_footer = novo.license_footer;
`;
}

// ---------- obtenção do texto (rede/arquivos) ----------

async function baixarBruto(id) {
  for (const url of urlsDoLivro(id)) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (!r.ok) continue;
      const buf = Buffer.from(await r.arrayBuffer());
      return new TextDecoder(url.endsWith('-8.txt') ? 'iso-8859-1' : 'utf-8').decode(buf);
    } catch { /* tenta o próximo espelho */ }
    await new Promise((ok) => setTimeout(ok, 500)); // educado com os espelhos
  }
  throw new Error(`não consegui baixar o ID ${id} de nenhum espelho`);
}

async function obterParte(id, { offline, baixar }) {
  const legado = path.join(CACHE_LEGADO, `${id}.json`);
  if (!baixar && existsSync(legado)) {
    // O cache do legado já veio sem cabeçalho/rodapé; a licença completa só vem com --baixar.
    const j = JSON.parse(await readFile(legado, 'utf8'));
    return { corpo: normalizar(j.content), cabecalho: null, rodape: null, origem: 'cache-legado' };
  }
  const bruto = path.join(CACHE_BRUTO, `${id}.txt`);
  if (existsSync(bruto)) return { ...separarLicenca(await readFile(bruto, 'utf8')), origem: 'cache-baixado' };
  if (offline) throw new Error(`ID ${id} sem cache e modo --offline`);
  const texto = await baixarBruto(id);
  await mkdir(CACHE_BRUTO, { recursive: true });
  await writeFile(bruto, texto, 'utf8');
  return { ...separarLicenca(texto), origem: 'espelho' };
}

// ---------- programa principal ----------

async function main() {
  const args = new Set(process.argv.slice(2));
  const cfg = JSON.parse(await readFile(path.join(AQUI, 'catalogo.config.json'), 'utf8'));
  const require = createRequire(import.meta.url);
  let detectar = null;
  try {
    detectar = require(path.join(RAIZ, 'legado/leitor-capitulos.js')).detectarCapitulos;
  } catch {
    console.log('Aviso: detecção de capítulos (legado/leitor-capitulos.js) não disponível. Rode "npm install" na raiz do projeto antigo ou use --baixar para obter licença completa.');
  }

  await mkdir(SAIDA_SQL, { recursive: true });
  await writeFile(path.join(SAIDA_SQL, 'R__00_autores_categorias.sql'), sqlAutoresCategorias(cfg), 'utf8');

  const linhas = [];
  for (const l of cfg.livros) {
    try {
      const partes = [];
      for (const id of l.gutenbergIds) partes.push(await obterParte(id, { offline: args.has('--offline'), baixar: args.has('--baixar') }));
      const j = juntarVolumes(partes);
      const origem = [...new Set(partes.map((p) => p.origem))].join('+');
      const notas = `Texto do Project Gutenberg (ID ${l.gutenbergIds.join(' + ')}), domínio público. Ortografia da edição original.`;
      const sql = sqlLivro(l, { ...j, origem, notas });
      await writeFile(path.join(SAIDA_SQL, `R__livro_${l.slug}.sql`), sql, 'utf8');
      const caps = detectar ? detectar(j.texto) : null;
      linhas.push(`| ${l.slug} | ${l.gutenbergIds.join('+')} | ${origem} | ${j.texto.length} | ${createHash('sha256').update(j.texto).digest('hex').slice(0, 12)} | ${caps?.capitulos?.length ?? '?'} | ${j.cabecalho ? 'sim' : 'não'} | ${JSON.stringify(j.texto.slice(0, 90))} |`);
      console.log(`ok   ${l.slug} (${origem})`);
    } catch (e) {
      linhas.push(`| ${l.slug} | ${l.gutenbergIds.join('+')} | **FALHOU** | - | - | - | - | ${e.message} |`);
      console.log(`FALHOU ${l.slug}: ${e.message}`);
    }
  }
  const rel = `# Relatório do importador

Gerado em ${new Date().toISOString().slice(0, 10)}. **Revisar antes de aprovar o catálogo.** Biografias dos autores foram escritas por nós e precisam de conferência.

| livro | ID Gutenberg | origem | caracteres | hash | capítulos detectados | licença completa | início do texto / erro |
|---|---|---|---|---|---|---|---|
${linhas.join('\n')}

Atenção: "início do texto" mostra o front matter (folha de rosto, prefácio) que o leitor precisa tratar.
`;
  await mkdir(path.join(RAIZ, 'catalogo'), { recursive: true });
  await writeFile(path.join(RAIZ, 'catalogo/RELATORIO.md'), rel, 'utf8');
}

if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) await main();
