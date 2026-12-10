// Ajudantes de teste: um "backend de mentira" e uma função que desenha o site inteiro numa rota.
import { vi } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App.jsx';
import { AuthProvider } from '../auth/AuthContext.jsx';

export const USUARIO = { id: 1, name: 'Ana', email: 'ana@exemplo.com', createdAt: '2026-10-20T10:00:00' };
export const SESSAO = { status: 200, corpo: { token: 'tok123', user: USUARIO } };

/** rotas: { 'POST /api/auth/login': { status, corpo } ou (opcoes) => ({status, corpo}) }. Devolve o fetch falso (para ver as chamadas). */
export function simularFetch(rotas = {}) {
  const todas = {
    'GET /api/categories': { corpo: [] },
    'GET /api/books': { corpo: { items: [], page: 0, size: 50, totalItems: 0, totalPages: 0 } },
    ...rotas,
  };
  const falso = vi.fn((url, opcoes = {}) => {
    const chave = `${(opcoes.method || 'GET').toUpperCase()} ${String(url).split('?')[0]}`;
    const rota = todas[chave];
    if (!rota) return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({ mensagem: `sem rota falsa: ${chave}` }) });
    const { status = 200, corpo = null } = typeof rota === 'function' ? rota(opcoes) : rota;
    return Promise.resolve({ ok: status < 400, status, json: () => (corpo === null ? Promise.reject(new Error('sem corpo')) : Promise.resolve(corpo)) });
  });
  vi.stubGlobal('fetch', falso);
  return falso;
}

export const chamadas = (falso, metodo, caminho) =>
  falso.mock.calls.filter(([url, o = {}]) => (o.method || 'GET').toUpperCase() === metodo && String(url).split('?')[0] === caminho);
export const corpoDa = (chamada) => JSON.parse(chamada[1].body);

export function abrirRota(rota) {
  return render(
    <MemoryRouter initialEntries={[rota]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );
}
