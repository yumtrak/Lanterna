import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Leitor from './Leitor.jsx';

// Mock do AuthContext ANTES de importar Leitor (que usa useAuth)
// O mock é uma factory para podermos controlar o estado por teste
let authMockState = {
  usuario: { id: 1, name: 'Usuário Teste', email: 'teste@exemplo.com', adult: true },
  carregando: false,
  entrar: vi.fn(),
  registrar: vi.fn(),
  sair: vi.fn(),
  atualizarUsuario: vi.fn(),
  sessaoExpirou: vi.fn(),
};

vi.mock('../auth/AuthContext.jsx', () => ({
  useAuth: () => authMockState,
  AuthProvider: ({ children }) => children,
}));

function setAuthMock(state) {
  authMockState = { ...authMockState, ...state };
}

// Primeiros 60 mil caracteres do Dom Casmurro (texto real, vários capítulos).
const TEXTO = JSON.parse(readFileSync(resolve(process.cwd(), '..', 'tools', 'importador', 'cache-legado', '55752.json'), 'utf8')).content.slice(0, 60000);
const LIVRO = {
  slug: 'dom-casmurro', title: 'Dom Casmurro', publicationYear: 1899, gutenbergIds: '55752', source: 'Project Gutenberg',
  sourceUrl: 'https://www.gutenberg.org/ebooks/55752', rightsStatus: 'dominio-publico', rightsNotes: 'Texto do Project Gutenberg.',
  quote: null, categories: [{ slug: 'realismo', name: 'Realismo' }],
  authors: [{ slug: 'machado-de-assis', name: 'Machado de Assis', birthYear: 1839, deathYear: 1908, birthplace: 'Rio de Janeiro (RJ)', bio: 'Escritor carioca.', wikipediaUrl: 'https://pt.wikipedia.org/wiki/Machado_de_Assis' }],
};
const CONTEUDO = { slug: 'dom-casmurro', title: 'Dom Casmurro', authors: ['Machado de Assis'], content: TEXTO, contentType: 'text', licenca: 'AVISO DE LICENCA X', source: LIVRO.sourceUrl };

function simularApi({ erro = false } = {}) {
  vi.stubGlobal('fetch', vi.fn((url) => {
    if (erro) return Promise.resolve({ ok: false, json: () => Promise.resolve({ mensagem: 'Livro não encontrado: x' }) });
    const corpo = String(url).endsWith('/content') ? CONTEUDO : LIVRO;
    return Promise.resolve({ ok: true, json: () => Promise.resolve(corpo) });
  }));
}

function renderLeitor({ slug = 'dom-casmurro' } = {}) {
  return render(
    <BrowserRouter>
      <Leitor slug={slug} />
    </BrowserRouter>
  );
}

const abrir = async ({ slug = 'dom-casmurro' } = {}) => {
  renderLeitor({ slug });
  return screen.findByRole('navigation', { name: 'Navegação por capítulos' });
};

beforeEach(() => { window.scrollTo = vi.fn(); window.innerWidth = 1024; });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear(); document.body.className = ''; document.body.removeAttribute('style'); });

test('mostra título, autor, capítulos no seletor e aviso de licença', async () => {
  simularApi();
  await abrir();
  expect(screen.getByRole('heading', { level: 1, name: 'Dom Casmurro' })).toBeTruthy();
  expect(screen.getAllByText('Machado de Assis').length).toBeGreaterThan(0);
  expect(screen.getByRole('combobox', { name: 'Escolher capítulo' }).options.length).toBeGreaterThan(3);
  expect(screen.getByText('AVISO DE LICENCA X')).toBeTruthy();
  expect(screen.getAllByRole('button', { name: /Capítulo anterior|Anterior/ })[0].disabled).toBe(true);
});

test('próximo capítulo muda o texto e o seletor', async () => {
  simularApi();
  await abrir();
  const seletor = screen.getByRole('combobox', { name: 'Escolher capítulo' });
  const antes = document.querySelector('.rotulo-capitulo').textContent;
  fireEvent.click(screen.getAllByRole('button', { name: /Próximo capítulo/ })[0]);
  await waitFor(() => expect(seletor.value).toBe('1'));
  expect(document.querySelector('.rotulo-capitulo').textContent).not.toBe(antes);
});

test('alternar o tema aplica a classe no body e salva a preferência', async () => {
  simularApi();
  await abrir();
  fireEvent.click(screen.getByRole('button', { name: /Alternar tema/ }));
  await waitFor(() => expect(document.body.classList.contains('tema-noite')).toBe(true));
  expect(JSON.parse(localStorage.getItem('lanterna:v2:preferencias')).tema).toBe('noite');
});

test('tamanho do texto altera a variável CSS', async () => {
  simularApi();
  await abrir();
  fireEvent.click(screen.getByRole('button', { name: 'Ajustar texto' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Tamanho 5 de 5' }));
  await waitFor(() => expect(document.body.style.getPropertyValue('--tamanho-leitura')).toBe('25px'));
});

test('salvar marcador grava no localStorage e aparece na lista', async () => {
  simularApi();
  await abrir();
  fireEvent.click(screen.getByRole('button', { name: 'Abrir marcadores' }));
  fireEvent.click(await screen.findByRole('button', { name: /Salvar posição atual/ }));
  await waitFor(() => expect(JSON.parse(localStorage.getItem('lanterna:v2:marcadores:dom-casmurro')).length).toBe(1));
  expect(screen.getByRole('button', { name: 'Remover marcador 1' })).toBeTruthy();
});

test('reabre no capítulo salvo', async () => {
  localStorage.setItem('lanterna:v2:posicao:dom-casmurro', JSON.stringify({ capitulo: 2, deslocamento: 0 }));
  simularApi();
  await abrir();
  expect(screen.getByRole('combobox', { name: 'Escolher capítulo' }).value).toBe('2');
});

test('o painel "Sobre o livro" mostra a biografia do autor', async () => {
  simularApi();
  await abrir();
  fireEvent.click(screen.getByRole('button', { name: /Sobre o livro/ }));
  expect(await screen.findByText('Escritor carioca.')).toBeTruthy();
  expect(screen.getByRole('link', { name: /Wikipédia/ })).toBeTruthy();
});

test('erro da API mostra mensagem e botão de tentar novamente', async () => {
  simularApi({ erro: true });
  renderLeitor({ slug: 'nao-existe' });
  expect(await screen.findByText('Livro não encontrado: x')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeTruthy();
});

test('o fim do capítulo tem botões que levam ao próximo e ao anterior (também no celular)', async () => {
  simularApi();
  await abrir();
  const fim = within(screen.getByRole('navigation', { name: 'Fim do capítulo' }));
  fireEvent.click(fim.getByRole('button', { name: /Próximo capítulo/ }));
  await waitFor(() => expect(screen.getByRole('combobox', { name: 'Escolher capítulo' }).value).toBe('1'));
  fireEvent.click(fim.getByRole('button', { name: /Anterior/ }));
  await waitFor(() => expect(screen.getByRole('combobox', { name: 'Escolher capítulo' }).value).toBe('0'));
});

test('no celular, "Sumário" abre a gaveta e escolher um capítulo troca de capítulo e fecha a gaveta', async () => {
  window.innerWidth = 500;
  simularApi();
  await abrir();
  fireEvent.click(screen.getByRole('button', { name: /☰ Sumário/ }));
  const gaveta = within(await screen.findByRole('dialog'));
  expect(gaveta.getByRole('heading', { name: 'Sumário' })).toBeTruthy();
  fireEvent.click(gaveta.getAllByRole('button', { name: /início em aproximadamente/ })[2]);
  await waitFor(() => expect(screen.getByRole('combobox', { name: 'Escolher capítulo' }).value).toBe('2'));
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('em tela média, o botão ☰ do topo liga e desliga o painel lateral do sumário', async () => {
  window.innerWidth = 1000;
  simularApi();
  await abrir();
  const painel = document.querySelector('#painelSumario');
  expect(painel.classList.contains('aberto')).toBe(false);
  fireEvent.click(screen.getByRole('button', { name: 'Abrir sumário' }));
  expect(painel.classList.contains('aberto')).toBe(true);
});

test('sem login: mostra "Verificando acesso…" enquanto auth carrega', async () => {
  simularApi();
  setAuthMock({ usuario: null, carregando: true });
  renderLeitor();
  expect(screen.getByText('Verificando acesso…')).toBeTruthy();
});

test('sem login: mostra "Redirecionando para login…" e NÃO renderiza LeitorPronto', async () => {
  simularApi();
  setAuthMock({ usuario: null, carregando: false });
  renderLeitor();
  // Com useEffect + useNavigate, mostra mensagem breve antes de navegar
  expect(screen.getByText('Redirecionando para login…')).toBeTruthy();
  // Verificamos que NÃO renderiza o LeitorPronto (sem fundo, sem header, sem texto do livro)
  expect(screen.queryByRole('heading', { level: 1, name: 'Dom Casmurro' })).toBeNull();
  expect(screen.queryByText('AVISO DE LICENCA X')).toBeNull();
  expect(document.querySelector('.ambiente')).toBeNull();
});

test('com login: renderiza LeitorPronto normalmente', async () => {
  simularApi();
  setAuthMock({ usuario: { id: 1, name: 'Usuário Teste', email: 'teste@exemplo.com', adult: true }, carregando: false });
  await abrir();
  expect(screen.getByRole('heading', { level: 1, name: 'Dom Casmurro' })).toBeTruthy();
  expect(screen.getByText('AVISO DE LICENCA X')).toBeTruthy();
});
