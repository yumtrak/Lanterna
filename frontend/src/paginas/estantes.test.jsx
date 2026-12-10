import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { abrirRota, chamadas, corpoDa, simularFetch, USUARIO } from '../testes/apiFalsa.jsx';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear(); });

const FAV = { id: 1, name: 'Favoritos', description: 'Os que eu amo', bookCount: 1, containsBook: false, createdAt: '2026-11-10T10:00:00' };
const LIVRO = {
  slug: 'dom-casmurro', title: 'Dom Casmurro', publicationYear: 1899,
  authors: [{ slug: 'machado-de-assis', name: 'Machado de Assis' }], categories: [{ slug: 'realismo', name: 'Realismo' }],
};
const comSessao = (extra = {}) => {
  localStorage.setItem('lanterna:v2:sessao', 'tok123');
  return simularFetch({ 'GET /api/me': { corpo: USUARIO }, ...extra });
};
const digitar = (rotulo, valor) => fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } });
const botao = (nome) => screen.getByRole('button', { name: nome });

/* ---------- Minhas estantes ---------- */
test('estantes: sem login volta para a tela de entrar', async () => {
  simularFetch();
  abrirRota('/estantes');
  expect(await screen.findByRole('heading', { level: 1, name: 'Entrar' })).toBeTruthy();
});

test('estantes: lista as estantes com a contagem de livros', async () => {
  comSessao({ 'GET /api/me/shelves': { corpo: [FAV] } });
  abrirRota('/estantes');
  expect(await screen.findByRole('link', { name: 'Favoritos' })).toBeTruthy();
  expect(screen.getByText('1 livro')).toBeTruthy();
});

test('estantes: criar envia nome e descrição e mostra a estante nova', async () => {
  const f = comSessao({
    'GET /api/me/shelves': { corpo: [] },
    'POST /api/me/shelves': (o) => ({ status: 201, corpo: { id: 5, bookCount: 0, containsBook: false, createdAt: '2026-11-12T10:00:00', ...JSON.parse(o.body) } }),
  });
  abrirRota('/estantes');
  await screen.findByText('Você ainda não tem estantes.');
  digitar('Nome', 'Clássicos');
  digitar('Descrição (opcional)', 'Para reler');
  fireEvent.click(botao('Criar estante'));
  expect(await screen.findByRole('link', { name: 'Clássicos' })).toBeTruthy();
  expect(corpoDa(chamadas(f, 'POST', '/api/me/shelves')[0])).toEqual({ name: 'Clássicos', description: 'Para reler' });
});

test('estantes: nome repetido mostra o aviso da API e nome vazio não chama a API', async () => {
  const f = comSessao({
    'GET /api/me/shelves': { corpo: [FAV] },
    'POST /api/me/shelves': { status: 409, corpo: { mensagem: 'Você já tem uma estante com este nome.' } },
  });
  abrirRota('/estantes');
  await screen.findByRole('link', { name: 'Favoritos' });
  fireEvent.click(botao('Criar estante'));
  expect((await screen.findByRole('alert')).textContent).toBe('Dê um nome à estante.');
  expect(chamadas(f, 'POST', '/api/me/shelves')).toHaveLength(0);
  digitar('Nome', 'favoritos');
  fireEvent.click(botao('Criar estante'));
  await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Você já tem uma estante com este nome.'));
});

test('estantes: renomear envia PUT e atualiza a lista', async () => {
  const f = comSessao({
    'GET /api/me/shelves': { corpo: [FAV] },
    'PUT /api/me/shelves/1': (o) => ({ corpo: { ...FAV, ...JSON.parse(o.body) } }),
  });
  abrirRota('/estantes');
  await screen.findByRole('link', { name: 'Favoritos' });
  fireEvent.click(botao('Renomear Favoritos'));
  digitar('Nome da estante', 'Meus favoritos');
  fireEvent.click(botao('Salvar'));
  expect(await screen.findByRole('link', { name: 'Meus favoritos' })).toBeTruthy();
  expect(corpoDa(chamadas(f, 'PUT', '/api/me/shelves/1')[0]).name).toBe('Meus favoritos');
});

test('estantes: excluir pede confirmação, chama DELETE e remove da lista', async () => {
  const f = comSessao({ 'GET /api/me/shelves': { corpo: [FAV] }, 'DELETE /api/me/shelves/1': { status: 204 } });
  abrirRota('/estantes');
  await screen.findByRole('link', { name: 'Favoritos' });
  fireEvent.click(botao('Excluir Favoritos'));
  expect(chamadas(f, 'DELETE', '/api/me/shelves/1')).toHaveLength(0); // ainda não: falta confirmar
  fireEvent.click(botao('Confirmar exclusão de Favoritos'));
  await waitFor(() => expect(screen.queryByRole('link', { name: 'Favoritos' })).toBeNull());
  expect(chamadas(f, 'DELETE', '/api/me/shelves/1')).toHaveLength(1);
});

/* ---------- Uma estante ---------- */
const DETALHE = { id: 1, name: 'Favoritos', description: 'Os que eu amo', createdAt: '2026-11-10T10:00:00', books: [LIVRO] };

test('detalhe: mostra os livros e tirar da estante chama DELETE', async () => {
  const f = comSessao({ 'GET /api/me/shelves/1': { corpo: DETALHE }, 'DELETE /api/me/shelves/1/books/dom-casmurro': { status: 204 } });
  abrirRota('/estantes/1');
  expect(await screen.findByRole('heading', { level: 3, name: 'Dom Casmurro' })).toBeTruthy();
  fireEvent.click(botao('Tirar Dom Casmurro da estante'));
  await waitFor(() => expect(screen.queryByRole('heading', { level: 3, name: 'Dom Casmurro' })).toBeNull());
  expect(chamadas(f, 'DELETE', '/api/me/shelves/1/books/dom-casmurro')).toHaveLength(1);
});

test('detalhe: excluir a estante volta para a lista de estantes', async () => {
  const f = comSessao({
    'GET /api/me/shelves/1': { corpo: DETALHE },
    'DELETE /api/me/shelves/1': { status: 204 },
    'GET /api/me/shelves': { corpo: [] },
  });
  abrirRota('/estantes/1');
  await screen.findByRole('heading', { level: 3, name: 'Dom Casmurro' });
  fireEvent.click(botao('Excluir estante'));
  fireEvent.click(botao('Confirmar exclusão'));
  expect(await screen.findByRole('heading', { level: 1, name: 'Minhas estantes' })).toBeTruthy();
  expect(chamadas(f, 'DELETE', '/api/me/shelves/1')).toHaveLength(1);
});

test('detalhe: estante que não existe (404) mostra aviso e caminho de volta', async () => {
  comSessao({ 'GET /api/me/shelves/9': { status: 404, corpo: { mensagem: 'Estante não encontrada.' } } });
  abrirRota('/estantes/9');
  expect(await screen.findByRole('heading', { level: 1, name: 'Estante não encontrada' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Voltar às minhas estantes' })).toBeTruthy();
});

/* ---------- Meus marcadores ---------- */
const M1 = { id: 7, bookSlug: 'dom-casmurro', bookTitle: 'Dom Casmurro', chapterIndex: 2, charOffset: 500, label: 'Capitu', note: 'Olhos de ressaca', createdAt: '2026-11-10T10:00:00', updatedAt: '2026-11-10T10:00:00' };

test('marcadores: lista com link para abrir no leitor na posição certa', async () => {
  comSessao({ 'GET /api/me/bookmarks': { corpo: [M1] } });
  abrirRota('/marcadores');
  expect(await screen.findByText('Capitu')).toBeTruthy();
  expect(screen.getByText('Olhos de ressaca')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Abrir no leitor' }).getAttribute('href')).toBe('/leitor.html?livro=dom-casmurro&posicao=500');
});

test('marcadores: editar rótulo e nota envia PUT', async () => {
  const f = comSessao({ 'GET /api/me/bookmarks': { corpo: [M1] }, 'PUT /api/me/bookmarks/7': (o) => ({ corpo: { ...M1, ...JSON.parse(o.body) } }) });
  abrirRota('/marcadores');
  await screen.findByText('Capitu');
  fireEvent.click(botao('Editar marcador Capitu'));
  digitar('Nota', 'Nota nova');
  fireEvent.click(botao('Salvar'));
  expect(await screen.findByText('Nota nova')).toBeTruthy();
  expect(corpoDa(chamadas(f, 'PUT', '/api/me/bookmarks/7')[0])).toEqual({ label: 'Capitu', note: 'Nota nova' });
});

test('marcadores: excluir chama DELETE e remove da lista', async () => {
  const f = comSessao({ 'GET /api/me/bookmarks': { corpo: [M1] }, 'DELETE /api/me/bookmarks/7': { status: 204 } });
  abrirRota('/marcadores');
  await screen.findByText('Capitu');
  fireEvent.click(botao('Excluir marcador Capitu'));
  await waitFor(() => expect(screen.queryByText('Capitu')).toBeNull());
  expect(chamadas(f, 'DELETE', '/api/me/bookmarks/7')).toHaveLength(1);
});

/* ---------- "＋ Estante" no acervo ---------- */
const acervo = { 'GET /api/books': { corpo: { items: [LIVRO], page: 0, size: 50, totalItems: 1, totalPages: 1 } } };

test('acervo: visitante não vê "＋ Estante"', async () => {
  simularFetch(acervo);
  abrirRota('/');
  await screen.findByRole('heading', { level: 3, name: 'Dom Casmurro' });
  expect(screen.queryByRole('button', { name: /Adicionar Dom Casmurro/ })).toBeNull();
});

test('acervo: logado marca uma estante e o livro entra nela', async () => {
  const f = comSessao({
    ...acervo,
    'GET /api/me/shelves': { corpo: [{ ...FAV, bookCount: 0 }] },
    'PUT /api/me/shelves/1/books/dom-casmurro': { status: 204 },
  });
  abrirRota('/');
  await screen.findByRole('heading', { level: 3, name: 'Dom Casmurro' });
  fireEvent.click(await screen.findByRole('button', { name: /Adicionar Dom Casmurro/ }));
  const janela = within(await screen.findByRole('dialog'));
  fireEvent.click(await janela.findByRole('checkbox'));
  await waitFor(() => expect(chamadas(f, 'PUT', '/api/me/shelves/1/books/dom-casmurro')).toHaveLength(1));
  await waitFor(() => expect(janela.getByRole('checkbox').checked).toBe(true));
  expect(chamadas(f, 'GET', '/api/me/shelves')[0][0]).toContain('book=dom-casmurro');
});

test('acervo: criar nova estante já adiciona o livro nela', async () => {
  const f = comSessao({
    ...acervo,
    'GET /api/me/shelves': { corpo: [] },
    'POST /api/me/shelves': { status: 201, corpo: { id: 8, name: 'Lidos', description: null, bookCount: 0, containsBook: false, createdAt: '2026-11-12T10:00:00' } },
    'PUT /api/me/shelves/8/books/dom-casmurro': { status: 204 },
  });
  abrirRota('/');
  await screen.findByRole('heading', { level: 3, name: 'Dom Casmurro' });
  fireEvent.click(await screen.findByRole('button', { name: /Adicionar Dom Casmurro/ }));
  const janela = within(await screen.findByRole('dialog'));
  fireEvent.change(await janela.findByLabelText('Nome da nova estante'), { target: { value: 'Lidos' } });
  fireEvent.click(janela.getByRole('button', { name: 'Criar e adicionar' }));
  expect(await janela.findByText(/Lidos/)).toBeTruthy();
  expect(chamadas(f, 'PUT', '/api/me/shelves/8/books/dom-casmurro')).toHaveLength(1);
});
