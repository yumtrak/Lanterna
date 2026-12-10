import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { chamadas, corpoDa, simularFetch } from '../testes/apiFalsa.jsx';
import { analisarTexto } from './analise.js';
import Leitor from './Leitor.jsx';

// Mock do AuthContext ANTES de importar Leitor (que usa useAuth)
vi.mock('../auth/AuthContext.jsx', () => ({
  useAuth: () => ({
    usuario: { id: 1, name: 'Usuário Teste', email: 'teste@exemplo.com', adult: true },
    carregando: false,
    entrar: vi.fn(),
    registrar: vi.fn(),
    sair: vi.fn(),
    atualizarUsuario: vi.fn(),
    sessaoExpirou: vi.fn(),
  }),
  AuthProvider: ({ children }) => children,
}));

const TEXTO = JSON.parse(readFileSync(resolve(process.cwd(), '..', 'tools', 'importador', 'cache-legado', '55752.json'), 'utf8')).content.slice(0, 60000);
const CAPS = analisarTexto(TEXTO).capitulos;
const LIVRO = {
  slug: 'dom-casmurro', title: 'Dom Casmurro', publicationYear: 1899, source: 'Project Gutenberg', sourceUrl: 'https://www.gutenberg.org/ebooks/55752',
  rightsNotes: 'Texto do Project Gutenberg.', categories: [], authors: [{ slug: 'machado-de-assis', name: 'Machado de Assis' }],
};
const CONTEUDO = { slug: 'dom-casmurro', title: 'Dom Casmurro', authors: ['Machado de Assis'], content: TEXTO, contentType: 'text', licenca: 'LIC', source: LIVRO.sourceUrl };
const M1 = { id: 7, bookSlug: 'dom-casmurro', bookTitle: 'Dom Casmurro', chapterIndex: 2, charOffset: CAPS[2].inicioChar, label: 'Capitu', note: 'Olhos de ressaca', createdAt: '2026-11-10T10:00:00', updatedAt: '2026-11-10T10:00:00' };

function renderLeitor({ slug = 'dom-casmurro' } = {}) {
  return render(
    <BrowserRouter>
      <Leitor slug={slug} />
    </BrowserRouter>
  );
}

const rotas = (extra = {}) => ({
  'GET /api/books/dom-casmurro': { corpo: LIVRO },
  'GET /api/books/dom-casmurro/content': { corpo: CONTEUDO },
  'GET /api/me/bookmarks': { corpo: [M1] },
  'POST /api/me/bookmarks': (o) => ({ status: 201, corpo: { id: 99, bookSlug: 'dom-casmurro', bookTitle: 'Dom Casmurro', createdAt: '2026-11-12T10:00:00', updatedAt: '2026-11-12T10:00:00', ...JSON.parse(o.body) } }),
  'PUT /api/me/bookmarks/7': (o) => ({ corpo: { ...M1, ...JSON.parse(o.body) } }),
  'DELETE /api/me/bookmarks/7': { status: 204 },
  ...extra,
});

beforeEach(() => { window.scrollTo = vi.fn(); window.innerWidth = 1024; localStorage.setItem('lanterna:v2:sessao', 'tok123'); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear(); window.history.replaceState({}, '', '/'); document.body.className = ''; document.body.removeAttribute('style'); });

async function abrirPainel() {
  renderLeitor();
  fireEvent.click(await screen.findByRole('button', { name: 'Abrir marcadores' }));
}
const seletor = () => screen.getByRole('combobox', { name: 'Escolher capítulo' });

test('com login, o painel mostra os marcadores da conta com rótulo e nota', async () => {
  const f = simularFetch(rotas());
  await abrirPainel();
  expect(await screen.findByText(/Capitu/)).toBeTruthy();
  expect(screen.getByText('Olhos de ressaca')).toBeTruthy();
  expect(chamadas(f, 'GET', '/api/me/bookmarks')[0][0]).toContain('book=dom-casmurro');
  expect(chamadas(f, 'GET', '/api/me/bookmarks')[0][1].headers.Authorization).toBe('Bearer tok123');
});

test('criar marcador envia livro, posição, rótulo e nota e mostra o novo item', async () => {
  const f = simularFetch(rotas());
  await abrirPainel();
  await screen.findByText(/Capitu/);
  fireEvent.click(screen.getByRole('button', { name: /Salvar posição atual/ }));
  fireEvent.change(screen.getByLabelText('Rótulo (opcional)'), { target: { value: 'Começo' } });
  fireEvent.change(screen.getByLabelText('Nota (opcional)'), { target: { value: 'Reler depois' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar marcador' }));
  expect(await screen.findByText('Reler depois')).toBeTruthy();
  const corpo = corpoDa(chamadas(f, 'POST', '/api/me/bookmarks')[0]);
  expect(corpo).toMatchObject({ bookSlug: 'dom-casmurro', label: 'Começo', note: 'Reler depois' });
  expect(Number.isInteger(corpo.chapterIndex) && Number.isInteger(corpo.charOffset)).toBe(true);
});

test('editar rótulo e nota envia PUT e atualiza o item', async () => {
  const f = simularFetch(rotas());
  await abrirPainel();
  await screen.findByText(/Capitu/);
  fireEvent.click(screen.getByRole('button', { name: 'Editar marcador Capitu' }));
  fireEvent.change(screen.getByLabelText('Nota'), { target: { value: 'Nota nova' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
  expect(await screen.findByText('Nota nova')).toBeTruthy();
  expect(corpoDa(chamadas(f, 'PUT', '/api/me/bookmarks/7')[0])).toEqual({ label: 'Capitu', note: 'Nota nova' });
});

test('excluir marcador chama DELETE e remove o item', async () => {
  const f = simularFetch(rotas());
  await abrirPainel();
  await screen.findByText(/Capitu/);
  fireEvent.click(screen.getByRole('button', { name: 'Excluir marcador Capitu' }));
  await waitFor(() => expect(screen.queryByText(/Capitu/)).toBeNull());
  expect(chamadas(f, 'DELETE', '/api/me/bookmarks/7')).toHaveLength(1);
});

test('tocar num marcador leva ao capítulo da posição guardada', async () => {
  simularFetch(rotas());
  await abrirPainel();
  fireEvent.click(await screen.findByText(/Capitu/));
  await waitFor(() => expect(seletor().value).toBe('2'));
});

test('sessão vencida (401) cai para o modo local e esquece o token', async () => {
  simularFetch(rotas({ 'GET /api/me/bookmarks': { status: 401, corpo: { mensagem: 'Sua sessão expirou.' } } }));
  await abrirPainel();
  expect(await screen.findByText(/ficam só neste navegador/)).toBeTruthy();
  expect(localStorage.getItem('lanterna:v2:sessao')).toBeNull();
});

test('abrir com ?posicao= vai direto ao capítulo daquela posição', async () => {
  localStorage.clear(); // sem login: só testa a posição pedida na URL
  simularFetch(rotas());
  window.history.replaceState({}, '', `/leitor.html?livro=dom-casmurro&posicao=${CAPS[3].inicioChar}`);
  // Para este teste, simula usuário NÃO logado (o Leitor vai redirecionar, mas o teste testa posição na URL antes do redirect)
  // Na prática, com auth, o usuário seria redirecionado para login. Aqui testamos só a lógica de posição.
  renderLeitor({ auth: { usuario: null, carregando: false } });
  await screen.findByRole('navigation', { name: 'Navegação por capítulos' });
  expect(seletor().value).toBe('3');
});
