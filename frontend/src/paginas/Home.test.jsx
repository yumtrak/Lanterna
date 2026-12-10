import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Home from './Home.jsx';

const CATEGORIAS = [{ slug: 'realismo', name: 'Realismo', totalLivros: 1 }];
const LIVRO = {
  slug: 'dom-casmurro', title: 'Dom Casmurro', publicationYear: 1899,
  authors: [{ slug: 'machado-de-assis', name: 'Machado de Assis' }],
  categories: [{ slug: 'realismo', name: 'Realismo' }],
};

// Troca o fetch real por um falso que responde conforme o endereço pedido.
function simularApi({ livros = [LIVRO], erroLivros = false } = {}) {
  const fetchFalso = vi.fn((url) => {
    const u = String(url);
    if (u.startsWith('/api/categories')) return Promise.resolve({ ok: true, json: () => Promise.resolve(CATEGORIAS) });
    if (erroLivros) return Promise.resolve({ ok: false, json: () => Promise.resolve({ mensagem: 'Falhou feio.' }) });
    return Promise.resolve({ ok: true, json: () => Promise.resolve({ items: livros, page: 0, size: 50, totalItems: livros.length, totalPages: 1 }) });
  });
  vi.stubGlobal('fetch', fetchFalso);
  return fetchFalso;
}
const abrir = () => render(<MemoryRouter><Home /></MemoryRouter>);

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

test('mostra os livros, a contagem e os chips de categoria', async () => {
  simularApi();
  abrir();
  expect(await screen.findByRole('heading', { level: 3, name: 'Dom Casmurro' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Realismo' })).toBeTruthy();
  await waitFor(() => expect(screen.getByRole('status').textContent).toBe('1 livro'));
});

test('clicar numa categoria pede /api/books com category=', async () => {
  const f = simularApi();
  abrir();
  await screen.findByRole('heading', { level: 3, name: 'Dom Casmurro' });
  fireEvent.click(screen.getByRole('button', { name: 'Realismo' }));
  await waitFor(() => expect(f.mock.calls.some(([u]) => String(u).includes('category=realismo'))).toBe(true));
});

test('enviar a busca pede /api/books com search=', async () => {
  const f = simularApi();
  abrir();
  await screen.findByRole('heading', { level: 3, name: 'Dom Casmurro' });
  fireEvent.change(screen.getByLabelText('Buscar livro ou autor'), { target: { value: 'esau' } });
  fireEvent.submit(screen.getByRole('search'));
  await waitFor(() => expect(f.mock.calls.some(([u]) => String(u).includes('search=esau'))).toBe(true));
});

test('sem resultado mostra a mensagem de vazio', async () => {
  simularApi({ livros: [] });
  abrir();
  expect(await screen.findByText('Nenhum livro encontrado no nosso acervo.')).toBeTruthy();
});

test('erro da API mostra a mensagem e o botão de tentar de novo', async () => {
  simularApi({ erroLivros: true });
  abrir();
  expect(await screen.findByText('Falhou feio.')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy();
});
