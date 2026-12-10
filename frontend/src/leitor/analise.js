import { detectarCapitulos } from './capitulos.js';

const TAMANHO_SECAO = 12000; // tamanho aproximado de cada "Parte" quando não há capítulos de verdade
const MEDIA_MAXIMA = 45000; // se os capítulos detectados forem maiores que isso na média, o detector falhou

/** Divide o texto em partes de ~12 mil caracteres, sempre em início de parágrafo. */
export function agruparEmSecoes(blocos, tamanhoTotal) {
  const inicios = [{ inicioChar: 0, indiceBloco: 0 }];
  blocos.forEach((bloco, i) => {
    if (i > 0 && bloco.inicioChar - inicios[inicios.length - 1].inicioChar >= TAMANHO_SECAO) {
      inicios.push({ inicioChar: bloco.inicioChar, indiceBloco: i });
    }
  });
  return inicios.map((s, n) => ({
    indice: n,
    rotulo: `PARTE ${n + 1}`,
    titulo: '',
    nomeCompleto: `Parte ${n + 1}`,
    inicioChar: s.inicioChar,
    fimChar: n + 1 < inicios.length ? inicios[n + 1].inicioChar : tamanhoTotal,
    indiceBloco: s.indiceBloco,
    temCabecalho: false,
  }));
}

/**
 * Detecta capítulos; se o resultado não for confiável (menos de 2, ou capítulos gigantes),
 * cai para partes de tamanho fixo. Ex.: "Papéis Avulsos" (coletânea de contos) vinha com só 3 capítulos.
 */
export function analisarTexto(texto) {
  const base = detectarCapitulos(texto);
  const n = base.capitulos.length;
  if (n >= 2 && texto.length / n <= MEDIA_MAXIMA) return { ...base, porSecoes: false };
  return { blocos: base.blocos, capitulos: agruparEmSecoes(base.blocos, texto.length), porSecoes: true };
}
