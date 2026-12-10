import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { abrirRota, chamadas, corpoDa, simularFetch, USUARIO } from '../testes/apiFalsa.jsx';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear(); });

const LIVRO = {
  slug: 'dom-casmurro', title: 'Dom Casmurro', publicationYear: 1899, gutenbergIds: '55752', source: 'Project Gutenberg',
  sourceUrl: 'https://www.gutenberg.org/ebooks/55752', rightsStatus: 'dominio-publico', rightsNotes: 'x', quote: null,
  authors: [{ slug: 'machado-de-assis', name: 'Machado de Assis', birthYear: 1839, deathYear: 1908, birthplace: 'Rio de Janeiro (RJ)', bio: 'Escritor carioca.', wikipediaUrl: 'https://pt.wikipedia.org/wiki/Machado_de_Assis' }],
  categories: [{ slug: 'realismo', name: 'Realismo' }],
};
const R1 = { id: 1, bookSlug: 'dom-casmurro', bookTitle: 'Dom Casmurro', rating: 5, title: 'Imperdível', text: 'Capitu é um mistério.', authorName: 'Bia', createdAt: '2026-11-10T10:00:00', updatedAt: '2026-11-10T10:00:00' };
const R2 = { id: 2, bookSlug: 'dom-casmurro', bookTitle: 'Dom Casmurro', rating: 4, title: null, text: 'Muito bom.', authorName: 'Caio', createdAt: '2026-11-09T10:00:00', updatedAt: '2026-11-09T10:00:00' };
const MINHA = { id: 3, bookSlug: 'dom-casmurro', bookTitle: 'Dom Casmurro', rating: 3, title: 'Mais ou menos', text: 'Esperava mais.', authorName: 'Ana', createdAt: '2026-11-11T10:00:00', updatedAt: '2026-11-11T10:00:00' };

const publico = (items = [R1, R2]) => ({
  'GET /api/books/dom-casmurro': { corpo: LIVRO },
  'GET /api/books/dom-casmurro/reviews': { corpo: { bookSlug: 'dom-casmurro', count: items.length, average: items.length ? 4.5 : null, items } },
});
const comSessao = (extra = {}) => {
  localStorage.setItem('lanterna:v2:sessao', 'tok123');
  return simularFetch({ 'GET /api/me': { corpo: USUARIO }, 'GET /api/me/reviews': { corpo: [] }, ...publico(), ...extra });
};
const botao = (nome) => screen.getByRole('button', { name: nome });
const digitar = (rotulo, valor) => fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } });

/* ---------- página do livro ---------- */
test('livro: visitante vê dados, média, resenhas públicas e o convite para entrar (sem formulário)', async () => {
  simularFetch(publico());
  abrirRota('/livro/dom-casmurro');
  expect(await screen.findByRole('heading', { level: 1, name: 'Dom Casmurro' })).toBeTruthy();
  expect(screen.getByText(/4\.5 · 2 resenhas/)).toBeTruthy();
  expect(screen.getByText('Capitu é um mistério.')).toBeTruthy();
  expect(screen.getByText('Sobre Machado de Assis')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Entre na sua conta' })).toBeTruthy();
  expect(screen.queryByLabelText('Sua resenha')).toBeNull();
  expect(screen.queryByRole('button', { name: /＋ Estante|Adicionar Dom Casmurro/ })).toBeNull();
});

test('livro: sem resenhas mostra a mensagem de vazio', async () => {
  simularFetch(publico([]));
  abrirRota('/livro/dom-casmurro');
  expect(await screen.findByText('Ainda não há resenhas deste livro.')).toBeTruthy();
});

test('livro inexistente mostra aviso', async () => {
  simularFetch({ 'GET /api/books/xx': { status: 404, corpo: { mensagem: 'Livro não encontrado: xx' } }, 'GET /api/books/xx/reviews': { status: 404, corpo: { mensagem: 'x' } } });
  abrirRota('/livro/xx');
  expect(await screen.findByRole('heading', { level: 1, name: 'Livro não encontrado' })).toBeTruthy();
});

test('livro: logado sem resenha escreve uma (nota, título e texto vão para a API)', async () => {
  const f = comSessao({ 'POST /api/me/reviews': (o) => ({ status: 201, corpo: { ...MINHA, ...JSON.parse(o.body) } }) });
  abrirRota('/livro/dom-casmurro');
  await screen.findByText('Escreva sua resenha');
  fireEvent.click(screen.getByLabelText('4 estrelas'));
  digitar('Título (opcional)', 'Gostei');
  digitar('Sua resenha', 'Um clássico.');
  fireEvent.click(botao('Publicar resenha'));
  expect(await screen.findByText('Resenha publicada.')).toBeTruthy();
  expect(corpoDa(chamadas(f, 'POST', '/api/me/reviews')[0])).toEqual({ bookSlug: 'dom-casmurro', rating: 4, title: 'Gostei', text: 'Um clássico.' });
  expect(screen.getByText('Sua resenha', { selector: 'h3' })).toBeTruthy();
});

test('livro: sem nota ou sem texto não chama a API', async () => {
  const f = comSessao();
  abrirRota('/livro/dom-casmurro');
  await screen.findByText('Escreva sua resenha');
  fireEvent.click(botao('Publicar resenha'));
  expect((await screen.findByRole('alert')).textContent).toBe('Escolha uma nota de 1 a 5.');
  fireEvent.click(screen.getByLabelText('5 estrelas'));
  fireEvent.click(botao('Publicar resenha'));
  await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Escreva sua resenha.'));
  expect(chamadas(f, 'POST', '/api/me/reviews')).toHaveLength(0);
});

test('livro: resenha repetida (409) mostra o aviso da API', async () => {
  comSessao({ 'POST /api/me/reviews': { status: 409, corpo: { mensagem: 'Você já escreveu uma resenha para este livro.' } } });
  abrirRota('/livro/dom-casmurro');
  await screen.findByText('Escreva sua resenha');
  fireEvent.click(screen.getByLabelText('5 estrelas'));
  digitar('Sua resenha', 'De novo');
  fireEvent.click(botao('Publicar resenha'));
  expect((await screen.findByRole('alert')).textContent).toContain('Você já escreveu');
});

test('livro: quem já tem resenha vê "Sua resenha", edita e a mudança vai por PUT', async () => {
  const f = comSessao({ 'GET /api/me/reviews': { corpo: [MINHA] }, 'PUT /api/me/reviews/3': (o) => ({ corpo: { ...MINHA, ...JSON.parse(o.body) } }) });
  abrirRota('/livro/dom-casmurro');
  expect(await screen.findByText('Esperava mais.')).toBeTruthy();
  expect(screen.queryByText('Escreva sua resenha')).toBeNull(); // já tem: não mostra o formulário de criar
  fireEvent.click(botao('Editar minha resenha de Dom Casmurro'));
  fireEvent.click(screen.getByLabelText('5 estrelas'));
  digitar('Sua resenha', 'Mudei de ideia.');
  fireEvent.click(botao('Salvar alterações'));
  expect(await screen.findByText('Resenha atualizada.')).toBeTruthy();
  expect(corpoDa(chamadas(f, 'PUT', '/api/me/reviews/3')[0])).toEqual({ rating: 5, title: 'Mais ou menos', text: 'Mudei de ideia.' });
  expect(screen.getByText('Mudei de ideia.')).toBeTruthy();
});

test('livro: excluir pede confirmação, chama DELETE e volta o formulário', async () => {
  const f = comSessao({ 'GET /api/me/reviews': { corpo: [MINHA] }, 'DELETE /api/me/reviews/3': { status: 204 } });
  abrirRota('/livro/dom-casmurro');
  await screen.findByText('Esperava mais.');
  fireEvent.click(botao('Excluir minha resenha de Dom Casmurro'));
  expect(chamadas(f, 'DELETE', '/api/me/reviews/3')).toHaveLength(0); // ainda não: falta confirmar
  fireEvent.click(botao('Confirmar exclusão'));
  expect(await screen.findByText('Escreva sua resenha')).toBeTruthy();
  expect(chamadas(f, 'DELETE', '/api/me/reviews/3')).toHaveLength(1);
});

test('livro: logado vê o botão ＋ Estante', async () => {
  comSessao();
  abrirRota('/livro/dom-casmurro');
  expect(await screen.findByRole('button', { name: 'Adicionar Dom Casmurro a uma estante' })).toBeTruthy();
});

/* ---------- minhas resenhas ---------- */
test('minhas resenhas: sem login volta para entrar', async () => {
  simularFetch();
  abrirRota('/resenhas');
  expect(await screen.findByRole('heading', { level: 1, name: 'Entrar' })).toBeTruthy();
});

test('minhas resenhas: lista com link para o livro, edita e exclui', async () => {
  const f = comSessao({
    'GET /api/me/reviews': { corpo: [MINHA] },
    'PUT /api/me/reviews/3': (o) => ({ corpo: { ...MINHA, ...JSON.parse(o.body) } }),
    'DELETE /api/me/reviews/3': { status: 204 },
  });
  abrirRota('/resenhas');
  expect(await screen.findByRole('link', { name: 'Dom Casmurro' })).toBeTruthy();
  fireEvent.click(botao('Editar minha resenha de Dom Casmurro'));
  digitar('Sua resenha', 'Texto novo');
  fireEvent.click(botao('Salvar alterações'));
  expect(await screen.findByText('Texto novo')).toBeTruthy();
  expect(corpoDa(chamadas(f, 'PUT', '/api/me/reviews/3')[0]).text).toBe('Texto novo');
  fireEvent.click(botao('Excluir minha resenha de Dom Casmurro'));
  fireEvent.click(botao('Confirmar exclusão'));
  expect(await screen.findByText('Você ainda não escreveu resenhas.')).toBeTruthy();
  expect(chamadas(f, 'DELETE', '/api/me/reviews/3')).toHaveLength(1);
});

test('cartão do acervo: o título leva à página do livro', async () => {
  simularFetch({ 'GET /api/books': { corpo: { items: [{ slug: 'dom-casmurro', title: 'Dom Casmurro', publicationYear: 1899, authors: [{ slug: 'm', name: 'Machado de Assis' }], categories: [] }], page: 0, size: 50, totalItems: 1, totalPages: 1 } } });
  abrirRota('/');
  const link = await screen.findByRole('link', { name: 'Dom Casmurro' });
  expect(link.getAttribute('href')).toBe('/livro/dom-casmurro');
});
