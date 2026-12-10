import { lerToken } from './auth/sessao.js';

// Chamadas ao backend. Todas passam pelo proxy do Vite (/api -> http://localhost:8080).

// Faz a requisição e, se o servidor responder erro, lança um Error com a mensagem em português da API.
// O erro leva .status (401, 409...). Backend desligado vira status 0 com mensagem clara.
async function pedir(caminho, opcoes) {
  let resposta;
  try {
    resposta = await fetch(caminho, opcoes);
  } catch (erro) {
    if (erro.name === 'AbortError') throw erro; // chamada cancelada de propósito: quem chamou trata
    const semServidor = new Error('Não foi possível falar com o servidor. Confira se a API está ligada.');
    semServidor.status = 0;
    throw semServidor;
  }
  if (!resposta.ok) {
    let mensagem = 'Não foi possível concluir. Tente novamente.';
    try {
      const corpo = await resposta.json();
      if (corpo.mensagem) mensagem = corpo.mensagem;
    } catch {
      /* resposta sem JSON (ex.: proxy sem backend): fica a mensagem padrão */
    }
    const erro = new Error(mensagem);
    erro.status = resposta.status;
    throw erro;
  }
  if (resposta.status === 204) return null; // sucesso sem corpo (ex.: trocar senha, excluir conta)
  return resposta.json();
}

// Igual ao pedir, mas envia o token da sessão no cabeçalho Authorization.
function pedirAuth(caminho, opcoes = {}) {
  return pedir(caminho, { ...opcoes, headers: { ...(opcoes.headers || {}), Authorization: `Bearer ${lerToken()}` } });
}

const comJson = (metodo, corpo) => ({ method: metodo, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });

/** GET /api/books com busca, categoria e paginação. `signal` permite cancelar a chamada. */
export function listarLivros({ search = '', category = '', page = 0, size = 50 } = {}, signal) {
  const params = new URLSearchParams({ page, size });
  if (search.trim()) params.set('search', search.trim());
  if (category) params.set('category', category);
  return pedir(`/api/books?${params}`, { signal });
}

/** GET /api/categories */
export function listarCategorias(signal) {
  return pedir('/api/categories', { signal });
}

/** GET /api/books/{slug}: dados do livro, autores (com biografia) e direitos. */
export function buscarLivro(slug, signal) {
  return pedir(`/api/books/${encodeURIComponent(slug)}`, { signal });
}

/** GET /api/books/{slug}/content: texto completo do livro e aviso de licença. */
export function buscarConteudo(slug, signal) {
  return pedir(`/api/books/${encodeURIComponent(slug)}/content`, { signal });
}

// ---------- Contas ----------
export const registrarConta = (dados) => pedir('/api/auth/register', comJson('POST', dados));
export const entrarConta = (email, password) => pedir('/api/auth/login', comJson('POST', { email, password }));
export const pedirLinkDeSenha = (email) => pedir('/api/auth/forgot-password', comJson('POST', { email }));
export const redefinirSenha = (token, newPassword) => pedir('/api/auth/reset-password', comJson('POST', { token, newPassword }));
export const sairDaConta = () => pedirAuth('/api/auth/logout', { method: 'POST' });
export const obterPerfil = (signal) => pedirAuth('/api/me', { signal });
export const atualizarPerfil = (dados) => pedirAuth('/api/me', comJson('PUT', dados));
export const alterarSenha = (currentPassword, newPassword) => pedirAuth('/api/me/password', comJson('PUT', { currentPassword, newPassword }));
export const excluirConta = (password) => pedirAuth('/api/me', comJson('DELETE', { password }));

// ---------- Estantes de leitura ----------
export const listarEstantes = (livro, signal) => pedirAuth(`/api/me/shelves${livro ? `?book=${encodeURIComponent(livro)}` : ''}`, { signal });
export const criarEstante = (dados) => pedirAuth('/api/me/shelves', comJson('POST', dados));
export const obterEstante = (id, signal) => pedirAuth(`/api/me/shelves/${id}`, { signal });
export const atualizarEstante = (id, dados) => pedirAuth(`/api/me/shelves/${id}`, comJson('PUT', dados));
export const excluirEstante = (id) => pedirAuth(`/api/me/shelves/${id}`, { method: 'DELETE' });
export const adicionarLivroNaEstante = (id, slug) => pedirAuth(`/api/me/shelves/${id}/books/${encodeURIComponent(slug)}`, { method: 'PUT' });
export const removerLivroDaEstante = (id, slug) => pedirAuth(`/api/me/shelves/${id}/books/${encodeURIComponent(slug)}`, { method: 'DELETE' });

// ---------- Marcadores com anotação ----------
export const listarMarcadores = (livro, signal) => pedirAuth(`/api/me/bookmarks${livro ? `?book=${encodeURIComponent(livro)}` : ''}`, { signal });
export const criarMarcador = (dados) => pedirAuth('/api/me/bookmarks', comJson('POST', dados));
export const editarMarcador = (id, dados) => pedirAuth(`/api/me/bookmarks/${id}`, comJson('PUT', dados));
export const excluirMarcador = (id) => pedirAuth(`/api/me/bookmarks/${id}`, { method: 'DELETE' });

// ---------- Resenhas ----------
// Ler as resenhas de um livro é público (sem token). Criar, editar e excluir exigem login.
export const listarResenhasDoLivro = (slug, signal) => pedir(`/api/books/${encodeURIComponent(slug)}/reviews`, { signal });
export const minhasResenhas = (livro, signal) => pedirAuth(`/api/me/reviews${livro ? `?book=${encodeURIComponent(livro)}` : ''}`, { signal });
export const criarResenha = (dados) => pedirAuth('/api/me/reviews', comJson('POST', dados));
export const editarResenha = (id, dados) => pedirAuth(`/api/me/reviews/${id}`, comJson('PUT', dados));
export const excluirResenha = (id) => pedirAuth(`/api/me/reviews/${id}`, { method: 'DELETE' });
