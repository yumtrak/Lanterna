// Preferências e posição de leitura ficam no navegador (localStorage). Tudo protegido com try/catch:
// o navegador pode bloquear o armazenamento (modo privado, cota cheia).
export const PREFIXO = 'lanterna:v2:';
export const TAMANHOS_FONTE = [17, 19, 21, 23, 25];
export const ESPACAMENTOS = [1.5, 1.65, 1.8];
export const PREFERENCIAS_PADRAO = { tema: 'papel', fonte: 1, entrelinha: 1 };

export function lerJson(chave, padrao) {
  try {
    const salvo = localStorage.getItem(chave);
    if (salvo === null) return padrao;
    return JSON.parse(salvo);
  } catch {
    return padrao;
  }
}

/** Devolve true se salvou, false se o navegador não deixou. */
export function salvarJson(chave, valor) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}

const limitar = (n, max) => Math.max(0, Math.min(max, Number(n) || 0));

/** Garante que valores salvos (ou adulterados) caiam em opções válidas. */
export function normalizarPreferencias(p) {
  const bruto = p && typeof p === 'object' ? p : {};
  return {
    tema: bruto.tema === 'noite' ? 'noite' : 'papel',
    fonte: limitar(bruto.fonte ?? PREFERENCIAS_PADRAO.fonte, TAMANHOS_FONTE.length - 1),
    entrelinha: limitar(bruto.entrelinha ?? PREFERENCIAS_PADRAO.entrelinha, ESPACAMENTOS.length - 1),
  };
}

export const lerPreferencias = () => normalizarPreferencias(lerJson(`${PREFIXO}preferencias`, null));
