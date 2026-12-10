import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { EscolherNota, Estrelas } from '../resenhas/Estrelas.jsx';
import FormularioResenha from '../resenhas/FormularioResenha.jsx';
import Alerta from './Alerta.jsx';
import Botao from './Botao.jsx';
import CampoTexto from './CampoTexto.jsx';
import Modal from './Modal.jsx';

afterEach(cleanup);

test('Botao: cada variante usa a sua classe e o tipo padrão é "button"', () => {
  render(<><Botao>a</Botao><Botao variante="perigo">b</Botao><Botao variante="secundario" tipo="submit">c</Botao></>);
  expect(screen.getByText('a').className).toBe('botao-principal');
  expect(screen.getByText('a').type).toBe('button');
  expect(screen.getByText('b').className).toBe('botao-perigo');
  expect(screen.getByText('c').type).toBe('submit');
});

test('Alerta: erro usa role=alert, ok usa role=status e sem texto não aparece', () => {
  const { rerender } = render(<Alerta>Deu ruim</Alerta>);
  expect(screen.getByRole('alert').textContent).toBe('Deu ruim');
  rerender(<Alerta tipo="ok">Salvo</Alerta>);
  expect(screen.getByRole('status').textContent).toBe('Salvo');
  rerender(<Alerta>{''}</Alerta>);
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.queryByRole('status')).toBeNull();
});

test('CampoTexto: liga rótulo e campo, devolve o texto digitado e vira textarea se multilinha', () => {
  const aoMudar = vi.fn();
  const { rerender } = render(<CampoTexto id="a" rotulo="Nome" valor="" aoMudar={aoMudar} />);
  fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Ana' } });
  expect(aoMudar).toHaveBeenCalledWith('Ana');
  expect(screen.getByLabelText('Nome').tagName).toBe('INPUT');
  rerender(<CampoTexto id="a" rotulo="Nome" valor="" aoMudar={aoMudar} multilinha />);
  expect(screen.getByLabelText('Nome').tagName).toBe('TEXTAREA');
});

test('Modal: fecha com Esc e com clique no fundo, mas não ao clicar dentro', () => {
  const aoFechar = vi.fn();
  render(<Modal titulo="Título" aoFechar={aoFechar}><p>conteúdo</p></Modal>);
  expect(screen.getByRole('dialog', { name: 'Título' })).toBeTruthy();
  fireEvent.click(screen.getByText('conteúdo'));
  expect(aoFechar).not.toHaveBeenCalled();
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(aoFechar).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('dialog').parentElement);
  expect(aoFechar).toHaveBeenCalledTimes(2);
});

test('Estrelas: descreve a nota e arredonda a média; EscolherNota devolve o número', () => {
  const { rerender } = render(<Estrelas valor={4.4} />);
  expect(screen.getByRole('img', { name: 'Nota 4.4 de 5' }).textContent).toBe('★★★★☆');
  rerender(<Estrelas valor={null} />);
  expect(screen.getByRole('img', { name: 'Sem notas ainda' }).textContent).toBe('☆☆☆☆☆');
  const aoMudar = vi.fn();
  render(<EscolherNota valor={2} aoMudar={aoMudar} />);
  expect(screen.getByLabelText('2 estrelas').checked).toBe(true);
  fireEvent.click(screen.getByLabelText('5 estrelas'));
  expect(aoMudar).toHaveBeenCalledWith(5);
});

test('FormularioResenha: valida, limpa espaços e mostra o erro lançado por aoEnviar', async () => {
  const aoEnviar = vi.fn().mockRejectedValueOnce(new Error('Falhou no servidor')).mockResolvedValue();
  render(<FormularioResenha aoEnviar={aoEnviar} />);
  fireEvent.click(screen.getByLabelText('3 estrelas'));
  fireEvent.change(screen.getByLabelText('Título (opcional)'), { target: { value: '  Bom  ' } });
  fireEvent.change(screen.getByLabelText('Sua resenha'), { target: { value: '  Gostei.  ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Publicar resenha' }));
  expect((await screen.findByRole('alert')).textContent).toBe('Falhou no servidor');
  expect(aoEnviar).toHaveBeenCalledWith({ rating: 3, title: 'Bom', text: 'Gostei.' });
});
