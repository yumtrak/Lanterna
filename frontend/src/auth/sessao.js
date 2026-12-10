// O token da sessão fica no localStorage. Limitação conhecida: scripts maliciosos na página poderiam lê-lo;
// por isso o texto dos livros NUNCA é inserido como HTML (veja TextoCapitulo.jsx).
const CHAVE = 'lanterna:v2:sessao';

export function lerToken() {
  try {
    return localStorage.getItem(CHAVE) || '';
  } catch {
    return '';
  }
}
export function salvarToken(token) {
  try {
    localStorage.setItem(CHAVE, token);
  } catch {
    /* navegador bloqueou o armazenamento: a pessoa precisará entrar de novo a cada visita */
  }
}
export function limparToken() {
  try {
    localStorage.removeItem(CHAVE);
  } catch {
    /* nada a fazer */
  }
}
