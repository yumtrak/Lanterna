'use strict';

const prefixos = '(?:chapter|chap(?:ter)?|cap[ií]tulo|letter|carta|book|livro|part|parte|volume|act|ato|scene|cena|stave|canto|section|se[cç][aã]o)';
const palavrasNumero = '(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|primeir[oa]|segund[oa]|terceir[oa]|quart[oa]|quint[oa]|sext[oa]|s[eé]tim[oa]|oitav[oa]|non[oa]|d[eé]cim[oa])';
const numeral = '(?:\\d{1,4}|[ivxlcdm]+|' + palavrasNumero + ')';
const prefixoComNumero = new RegExp('^(' + prefixos + '\\s+' + numeral + ')\\b[.\\s:—-]*(.*)$', 'i');
const romanoOuNumero = /^((?:\d{1,2}|[ivxlcdm]+))([.)]\s*|\s+|$)(.*)$/i;
const tituloSolto = /^(?:prologue|preface|introduction|epilogue|pr[oó]logo|pref[aá]cio|introdu[cç][aã]o|ep[ií]logo|dedication)$/i;
const sumarios = /^(?:contents|illustrations|sum[aá]rio|[ií]ndice)$/i;
const separadorCena = /^[\s*—–-]+$/;
const legendaIlustracao = /^\s*\[?\s*illustration\b[^\]]*\]?\s*$/i;

function blocosDoTexto(texto) {
  const blocos = [];
  const separador = /\r?\n[ \t]*\r?\n(?:[ \t]*\r?\n)*/g;
  let inicio = 0;
  let separacao;

  while ((separacao = separador.exec(texto))) {
    if (separacao.index > inicio) blocos.push(criarBloco(texto, inicio, separacao.index));
    inicio = separador.lastIndex;
  }
  if (inicio < texto.length) blocos.push(criarBloco(texto, inicio, texto.length));
  return blocos;
}

function criarBloco(texto, inicio, fim) {
  const bruto = texto.slice(inicio, fim);
  const linhas = bruto.split(/\r?\n/);
  const linhasNaoVazias = linhas.map((linha) => linha.trim()).filter(Boolean);
  const inicioConteudo = bruto.search(/\S/);
  return {
    texto: bruto.trim(),
    linhas: linhasNaoVazias,
    inicioChar: inicio + Math.max(0, inicioConteudo),
    fimChar: fim,
    mediaCaracteres: linhasNaoVazias.length
      ? linhasNaoVazias.reduce((total, linha) => total + linha.length, 0) / linhasNaoVazias.length
      : 0,
  };
}

function reconhecerTitulo(bloco) {
  if (bloco.linhas.length === 0 || bloco.linhas.length > 3 || bloco.texto.length > 120) return null;
  if (bloco.linhas.length >= 3 && bloco.mediaCaracteres < 48) return null;

  const primeira = bloco.linhas[0].trim().replace(/\s+/g, ' ');
  if (sumarios.test(primeira)) return null;

  let rotulo = '';
  let titulo = '';
  let tipo = '';
  const prefixado = primeira.match(prefixoComNumero);
  const solto = primeira.match(romanoOuNumero);

  if (tituloSolto.test(primeira)) {
    rotulo = primeira;
    tipo = 'titulo';
  } else if (prefixado) {
    rotulo = prefixado[1].trim();
    titulo = prefixado[2].trim();
    tipo = 'prefixado';
  } else if (solto) {
    rotulo = solto[1].trim();
    titulo = (solto[3] || '').trim();
    if (titulo && solto[2].trim() === '' && !/^[A-ZÀ-Þ]/.test(titulo)) return null;
    if (titulo && !titulo.split(/\s+/).every((palavra) => !/^[A-Za-zÀ-ÖØ-öø-ÿ]/.test(palavra) || /^[A-ZÀ-Þ]/.test(palavra))) return null;
    tipo = titulo ? 'romano-com-titulo' : 'romano';
  } else {
    return null;
  }

  if (bloco.linhas.length > 1) {
    titulo = [titulo, ...bloco.linhas.slice(1)].filter(Boolean).join(' ').trim();
  }
  return { rotulo, titulo, tipo };
}

function detectarCapitulos(texto) {
  if (typeof texto !== 'string' || texto.length === 0) return { blocos: [], capitulos: [] };

  // Alguns caches antigos ainda incluem o rodapé do Gutenberg; não o confunda
  // com capítulos e mantenha os offsets relativos ao texto original.
  const marcadorFim = /\n\s*(?:\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK|End of the Project Gutenberg EBook)/i.exec(texto);
  const textoLeitura = marcadorFim ? texto.slice(0, marcadorFim.index) : texto;
  const blocos = blocosDoTexto(textoLeitura);
  const candidatos = blocos.map((bloco, indice) => {
    if (bloco.linhas.length === 1 && separadorCena.test(bloco.linhas[0])) return null;
    if (bloco.linhas.length === 1 && legendaIlustracao.test(bloco.linhas[0])) return null;
    const titulo = reconhecerTitulo(bloco);
    return titulo ? { ...titulo, indiceBloco: indice, bloco } : null;
  });

  const ignorados = new Set();
  const inicioSumario = blocos.findIndex((bloco) => bloco.linhas.length === 1 && sumarios.test(bloco.linhas[0]));
  if (inicioSumario !== -1) {
    let titulosDoSumario = 0;
    for (let indice = inicioSumario + 1; indice < candidatos.length; indice += 1) {
      const candidato = candidatos[indice];
      const tituloEstrutural = candidato && /^(?:prologue|preface|introduction|epilogue|pr[oó]logo|pref[aá]cio|introdu[cç][aã]o|ep[ií]logo|dedication)$/i.test(candidato.rotulo);
      if (tituloEstrutural && titulosDoSumario >= 3) break;
      if (candidato) {
        ignorados.add(indice);
        titulosDoSumario += 1;
      }
      else break;
    }
  }

  // Uma sequência de cabeçalhos sem prosa é normalmente o sumário impresso
  // no livro; removê-la evita que o menu leve ao índice em vez do capítulo.
  let grupo = [];
  const encerrarGrupo = () => {
    if (grupo.length >= 3) grupo.forEach((candidato) => ignorados.add(candidato.indiceBloco));
    grupo = [];
  };
  candidatos.forEach((candidato, indice) => {
    const tituloEstrutural = candidato && /^(?:prologue|preface|introduction|epilogue|pr[oó]logo|pref[aá]cio|introdu[cç][aã]o|ep[ií]logo|dedication)$/i.test(candidato.rotulo);
    if (tituloEstrutural) {
      const grupoAnterior = grupo.length;
      encerrarGrupo();
      if (grupoAnterior >= 3 && candidatos[indice + 1]) ignorados.add(indice);
    }
    if (ignorados.has(indice)) {
      encerrarGrupo();
      return;
    }
    if (candidato && !ignorados.has(indice)) grupo.push(candidato);
    else encerrarGrupo();
  });
  encerrarGrupo();

  let reconhecidos = candidatos.filter((candidato) => candidato && !ignorados.has(candidato.indiceBloco));
  const estruturais = new Map();
  reconhecidos.forEach((candidato) => {
    if (!/^(?:epilogue|prologue|preface|introduction|pr[oó]logo|pref[aá]cio|introdu[cç][aã]o|ep[ií]logo|dedication)$/i.test(candidato.rotulo)) return;
    const chave = candidato.rotulo.toLowerCase();
    if (!estruturais.has(chave)) estruturais.set(chave, []);
    estruturais.get(chave).push(candidato);
  });
  const titulosEstruturaisDuplicados = new Set();
  estruturais.forEach((lista) => {
    if (lista.length > 1) lista.slice(0, -1).forEach((candidato) => titulosEstruturaisDuplicados.add(candidato));
  });
  reconhecidos = reconhecidos.filter((candidato) => !titulosEstruturaisDuplicados.has(candidato));
  if (reconhecidos.some((candidato) => candidato.tipo === 'prefixado')) {
    reconhecidos = reconhecidos.filter((candidato) => candidato.tipo !== 'romano');
  }
  if (reconhecidos.filter((candidato) => candidato.tipo === 'romano-com-titulo').length >= 10) {
    reconhecidos = reconhecidos.filter((candidato) => candidato.tipo !== 'romano');
  }
  if (reconhecidos.length < 2) {
    const primeiro = reconhecidos[0];
    const nome = primeiro ? [primeiro.rotulo, primeiro.titulo].filter(Boolean).join(' — ') : 'Início';
    return {
      blocos,
      capitulos: [{
        indice: 0,
        rotulo: primeiro ? primeiro.rotulo : 'INÍCIO',
        titulo: primeiro ? primeiro.titulo : '',
        nomeCompleto: nome || 'Início',
        inicioChar: 0,
        fimChar: textoLeitura.length,
        indiceBloco: primeiro ? primeiro.indiceBloco : 0,
        temCabecalho: false,
      }],
    };
  }

  const capitulos = [];
  const primeiro = reconhecidos[0];
  const inicioTemSumario = blocos
    .slice(0, primeiro.indiceBloco)
    .some((bloco) => bloco.linhas.length === 1 && sumarios.test(bloco.linhas[0]));
  if (primeiro.bloco.inicioChar > 0 && !inicioTemSumario) {
    capitulos.push({
      indice: capitulos.length,
      rotulo: 'INÍCIO',
      titulo: 'Início',
      nomeCompleto: 'Início',
      inicioChar: 0,
      fimChar: primeiro.bloco.inicioChar,
      indiceBloco: 0,
      temCabecalho: false,
    });
  }

  reconhecidos.forEach((candidato, indice) => {
    const seguinte = reconhecidos[indice + 1];
    const nomeCompleto = [candidato.rotulo, candidato.titulo].filter(Boolean).join(' — ');
    capitulos.push({
      indice: capitulos.length,
      rotulo: candidato.rotulo,
      titulo: candidato.titulo,
      nomeCompleto: nomeCompleto || candidato.rotulo || `Capítulo ${indice + 1}`,
      inicioChar: candidato.bloco.inicioChar,
      fimChar: seguinte ? seguinte.bloco.inicioChar : textoLeitura.length,
      indiceBloco: candidato.indiceBloco,
      temCabecalho: true,
    });
  });

  return { blocos, capitulos };
}

function limparBloco(bloco) {
  const texto = bloco.trim();
  if (separadorCena.test(texto)) return { tipo: 'separador', texto: '✦' };
  if (legendaIlustracao.test(texto)) {
    const legenda = texto.replace(/^\[?\s*Illustration\s*:?\s*/i, '').replace(/\]$/, '').trim();
    return { tipo: 'legenda', texto: legenda };
  }
  return { tipo: 'paragrafo', texto };
}

// Exportação como módulo ES (no legado era module.exports / window.LANTERNA_CAPITULOS).
export { detectarCapitulos, limparBloco, blocosDoTexto };
