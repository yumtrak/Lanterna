import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { chamadas, abrirRota, corpoDa, SESSAO, simularFetch, USUARIO } from '../testes/apiFalsa.jsx';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear(); });

const home = () => screen.findByRole('heading', { level: 1, name: /refúgio digital/ });
const digitar = (rotulo, valor) => fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } });
const botao = (nome) => screen.getByRole('button', { name: nome });

/* ---------- Entrar ---------- */
test('entrar: login certo guarda o token e volta para a home', async () => {
  const f = simularFetch({ 'POST /api/auth/login': SESSAO });
  abrirRota('/entrar');
  digitar('E-mail', 'ana@exemplo.com');
  digitar('Senha', 'senha1234');
  fireEvent.click(botao('Entrar'));
  await home();
  expect(localStorage.getItem('lanterna:v2:sessao')).toBe('tok123');
  expect(corpoDa(chamadas(f, 'POST', '/api/auth/login')[0])).toEqual({ email: 'ana@exemplo.com', password: 'senha1234' });
});

test('entrar: senha errada mostra a mensagem da API e não guarda token', async () => {
  simularFetch({ 'POST /api/auth/login': { status: 401, corpo: { mensagem: 'E-mail ou senha incorretos.' } } });
  abrirRota('/entrar');
  digitar('E-mail', 'ana@exemplo.com');
  digitar('Senha', 'errada999');
  fireEvent.click(botao('Entrar'));
  expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'E-mail ou senha incorretos.');
  expect(localStorage.getItem('lanterna:v2:sessao')).toBeNull();
});

test('entrar: campos vazios não chamam a API', async () => {
  const f = simularFetch();
  abrirRota('/entrar');
  fireEvent.click(botao('Entrar'));
  expect((await screen.findByRole('alert')).textContent).toBe('Informe um e-mail válido.');
  expect(chamadas(f, 'POST', '/api/auth/login')).toHaveLength(0);
});

test('entrar: backend desligado mostra mensagem clara', async () => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))));
  abrirRota('/entrar');
  digitar('E-mail', 'ana@exemplo.com');
  digitar('Senha', 'senha1234');
  fireEvent.click(botao('Entrar'));
  expect((await screen.findByRole('alert')).textContent).toContain('Confira se a API está ligada');
});

/* ---------- Cadastro ---------- */
function preencherCadastro({ confirmacao = 'senha1234', maior = true } = {}) {
  digitar('Nome', 'Ana');
  digitar('E-mail', 'ana@exemplo.com');
  digitar('Senha', 'senha1234');
  digitar('Confirmar senha', confirmacao);
  if (maior) fireEvent.click(screen.getByLabelText(/18 anos/));
}

test('cadastro: senhas diferentes não chamam a API', async () => {
  const f = simularFetch();
  abrirRota('/cadastro');
  preencherCadastro({ confirmacao: 'outra1234' });
  fireEvent.click(botao('Criar conta'));
  expect((await screen.findByRole('alert')).textContent).toBe('As senhas não conferem.');
  expect(chamadas(f, 'POST', '/api/auth/register')).toHaveLength(0);
});

test('cadastro: sem marcar 18 anos não chama a API', async () => {
  const f = simularFetch();
  abrirRota('/cadastro');
  preencherCadastro({ maior: false });
  fireEvent.click(botao('Criar conta'));
  expect((await screen.findByRole('alert')).textContent).toContain('18 anos');
  expect(chamadas(f, 'POST', '/api/auth/register')).toHaveLength(0);
});

test('cadastro: dados certos criam a conta, guardam o token e vão para a home', async () => {
  const f = simularFetch({ 'POST /api/auth/register': { ...SESSAO, status: 201 } });
  abrirRota('/cadastro');
  preencherCadastro();
  fireEvent.click(botao('Criar conta'));
  await home();
  expect(corpoDa(chamadas(f, 'POST', '/api/auth/register')[0])).toEqual({ name: 'Ana', email: 'ana@exemplo.com', password: 'senha1234', adult: true });
  expect(localStorage.getItem('lanterna:v2:sessao')).toBe('tok123');
});

test('cadastro: e-mail repetido mostra o aviso da API', async () => {
  simularFetch({ 'POST /api/auth/register': { status: 409, corpo: { mensagem: 'Já existe uma conta com este e-mail.' } } });
  abrirRota('/cadastro');
  preencherCadastro();
  fireEvent.click(botao('Criar conta'));
  expect((await screen.findByRole('alert')).textContent).toBe('Já existe uma conta com este e-mail.');
});

/* ---------- Esqueci / redefinir ---------- */
test('esqueci a senha: mostra a mensagem neutra da API', async () => {
  const f = simularFetch({ 'POST /api/auth/forgot-password': { corpo: { mensagem: 'Se existir uma conta com este e-mail, enviamos um link.' } } });
  abrirRota('/esqueci-senha');
  digitar('E-mail', 'ana@exemplo.com');
  fireEvent.click(botao('Enviar link'));
  expect((await screen.findByRole('status')).textContent).toContain('Se existir uma conta');
  expect(corpoDa(chamadas(f, 'POST', '/api/auth/forgot-password')[0])).toEqual({ email: 'ana@exemplo.com' });
});

test('esqueci a senha: e-mail inválido não chama a API', async () => {
  const f = simularFetch();
  abrirRota('/esqueci-senha');
  digitar('E-mail', 'ana');
  fireEvent.click(botao('Enviar link'));
  expect((await screen.findByRole('alert')).textContent).toBe('Informe um e-mail válido.');
  expect(chamadas(f, 'POST', '/api/auth/forgot-password')).toHaveLength(0);
});

test('redefinir: sem token no link mostra aviso e caminho para pedir outro', async () => {
  simularFetch();
  abrirRota('/redefinir-senha');
  expect((await screen.findByRole('alert')).textContent).toContain('incompleto');
  expect(screen.getByRole('link', { name: 'Pedir novo link' })).toBeTruthy();
});

test('redefinir: envia o token do link e a nova senha', async () => {
  const f = simularFetch({ 'POST /api/auth/reset-password': { corpo: { mensagem: 'Senha alterada. Entre com a nova senha.' } } });
  abrirRota('/redefinir-senha?token=abc_DEF-123');
  digitar('Nova senha', 'senha-nova99');
  digitar('Confirmar nova senha', 'senha-nova99');
  fireEvent.click(botao('Salvar nova senha'));
  expect((await screen.findByRole('status')).textContent).toBe('Senha alterada. Entre com a nova senha.');
  expect(corpoDa(chamadas(f, 'POST', '/api/auth/reset-password')[0])).toEqual({ token: 'abc_DEF-123', newPassword: 'senha-nova99' });
});

test('redefinir: link expirado mostra o erro e oferece pedir outro', async () => {
  simularFetch({ 'POST /api/auth/reset-password': { status: 400, corpo: { mensagem: 'Link inválido ou expirado. Peça um novo.' } } });
  abrirRota('/redefinir-senha?token=velho');
  digitar('Nova senha', 'senha-nova99');
  digitar('Confirmar nova senha', 'senha-nova99');
  fireEvent.click(botao('Salvar nova senha'));
  expect((await screen.findByRole('alert')).textContent).toContain('expirado');
  expect(screen.getByRole('link', { name: 'Pedir novo link' })).toBeTruthy();
});

/* ---------- Minha conta ---------- */
const comSessao = (extra = {}) => {
  localStorage.setItem('lanterna:v2:sessao', 'tok123');
  return simularFetch({ 'GET /api/me': { corpo: USUARIO }, ...extra });
};

test('conta: sem login volta para a tela de entrar', async () => {
  simularFetch();
  abrirRota('/conta');
  expect(await screen.findByRole('heading', { level: 1, name: 'Entrar' })).toBeTruthy();
});

test('conta: token vencido (401) apaga o token e volta para entrar', async () => {
  localStorage.setItem('lanterna:v2:sessao', 'velho');
  simularFetch({ 'GET /api/me': { status: 401, corpo: { mensagem: 'Sua sessão expirou. Entre novamente.' } } });
  abrirRota('/conta');
  expect(await screen.findByRole('heading', { level: 1, name: 'Entrar' })).toBeTruthy();
  expect(localStorage.getItem('lanterna:v2:sessao')).toBeNull();
});

test('conta: mostra os dados e o pedido leva o token no cabeçalho', async () => {
  const f = comSessao();
  abrirRota('/conta');
  expect(await screen.findByDisplayValue('Ana')).toBeTruthy();
  expect(screen.getByDisplayValue('ana@exemplo.com')).toBeTruthy();
  expect(chamadas(f, 'GET', '/api/me')[0][1].headers.Authorization).toBe('Bearer tok123');
});

test('conta: editar os dados envia PUT e confirma', async () => {
  const f = comSessao({ 'PUT /api/me': (o) => ({ corpo: { ...USUARIO, ...JSON.parse(o.body) } }) });
  abrirRota('/conta');
  await screen.findByDisplayValue('Ana');
  digitar('Nome', 'Ana Maria');
  fireEvent.click(botao('Salvar dados'));
  expect((await screen.findByText('Dados atualizados.'))).toBeTruthy();
  expect(corpoDa(chamadas(f, 'PUT', '/api/me')[0])).toEqual({ name: 'Ana Maria', email: 'ana@exemplo.com' });
});

test('conta: nova senha diferente da confirmação não chama a API', async () => {
  const f = comSessao();
  abrirRota('/conta');
  await screen.findByDisplayValue('Ana');
  digitar('Senha atual', 'senha1234');
  digitar('Nova senha', 'senha-nova99');
  digitar('Confirmar nova senha', 'diferente99');
  fireEvent.click(botao('Alterar senha'));
  expect((await screen.findByRole('alert')).textContent).toBe('As senhas não conferem.');
  expect(chamadas(f, 'PUT', '/api/me/password')).toHaveLength(0);
});

test('conta: trocar a senha (resposta 204 sem corpo) mostra sucesso e limpa os campos', async () => {
  const f = comSessao({ 'PUT /api/me/password': { status: 204 } });
  abrirRota('/conta');
  await screen.findByDisplayValue('Ana');
  digitar('Senha atual', 'senha1234');
  digitar('Nova senha', 'senha-nova99');
  digitar('Confirmar nova senha', 'senha-nova99');
  fireEvent.click(botao('Alterar senha'));
  expect((await screen.findByText(/Senha alterada/))).toBeTruthy();
  expect(corpoDa(chamadas(f, 'PUT', '/api/me/password')[0])).toEqual({ currentPassword: 'senha1234', newPassword: 'senha-nova99' });
  expect(screen.getByLabelText('Senha atual').value).toBe('');
});

test('conta: excluir exige confirmar com a senha, apaga o token e volta para a home', async () => {
  const f = comSessao({ 'DELETE /api/me': { status: 204 } });
  abrirRota('/conta');
  await screen.findByDisplayValue('Ana');
  fireEvent.click(botao('Excluir minha conta'));
  expect(chamadas(f, 'DELETE', '/api/me')).toHaveLength(0); // ainda não: falta confirmar
  digitar('Digite sua senha para confirmar', 'senha1234');
  fireEvent.click(botao('Confirmar exclusão'));
  await home();
  expect(corpoDa(chamadas(f, 'DELETE', '/api/me')[0])).toEqual({ password: 'senha1234' });
  expect(localStorage.getItem('lanterna:v2:sessao')).toBeNull();
});

test('conta: excluir com senha errada mostra o erro e mantém a sessão', async () => {
  comSessao({ 'DELETE /api/me': { status: 400, corpo: { mensagem: 'Senha incorreta. A conta não foi excluída.' } } });
  abrirRota('/conta');
  await screen.findByDisplayValue('Ana');
  fireEvent.click(botao('Excluir minha conta'));
  digitar('Digite sua senha para confirmar', 'errada999');
  fireEvent.click(botao('Confirmar exclusão'));
  expect((await screen.findByRole('alert')).textContent).toContain('A conta não foi excluída');
  expect(localStorage.getItem('lanterna:v2:sessao')).toBe('tok123');
});

test('conta: sair chama o logout, apaga o token e volta para a home', async () => {
  const f = comSessao({ 'POST /api/auth/logout': { corpo: { mensagem: 'Você saiu da sua conta.' } } });
  abrirRota('/conta');
  await screen.findByDisplayValue('Ana');
  fireEvent.click(botao('Sair da conta'));
  await home();
  expect(chamadas(f, 'POST', '/api/auth/logout')).toHaveLength(1);
  expect(localStorage.getItem('lanterna:v2:sessao')).toBeNull();
});

/* ---------- Cabeçalho ---------- */
test('cabeçalho: visitante vê "Entrar"; logado vê "Minha conta" e "Sair"', async () => {
  simularFetch();
  const { unmount } = abrirRota('/');
  expect(await screen.findByRole('link', { name: 'Entrar' })).toBeTruthy();
  unmount();
  cleanup();
  comSessao();
  abrirRota('/');
  expect(await screen.findByRole('link', { name: 'Minha conta' })).toBeTruthy();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Sair' })).toBeTruthy());
});
