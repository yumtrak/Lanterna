import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { validarEmail, validarNome, validarSenha } from '../auth/validacao.js';
import CampoSenha from '../componentes/CampoSenha.jsx';
import LayoutConta from '../componentes/LayoutConta.jsx';

export default function Cadastro() {
  const { usuario, registrar } = useAuth();
  const navegar = useNavigate();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [maior, setMaior] = useState(false);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to="/" replace />;

  async function enviar(evento) {
    evento.preventDefault();
    setErro('');
    const problema =
      validarNome(nome) || validarEmail(email) || validarSenha(senha) ||
      (senha !== confirmacao ? 'As senhas não conferem.' : '') ||
      (maior ? '' : 'Para criar a conta, confirme que você tem 18 anos ou mais.');
    if (problema) {
      setErro(problema);
      return;
    }
    setEnviando(true);
    try {
      await registrar({ name: nome.trim(), email: email.trim(), password: senha, adult: true });
      navegar('/', { replace: true });
    } catch (e) {
      setErro(e.message);
      setEnviando(false);
    }
  }

  return (
    <LayoutConta titulo="Criar conta" subtitulo="Leia, marque e guarde sua posição em qualquer dispositivo.">
      <form onSubmit={enviar} noValidate>
        <div className="campo">
          <label htmlFor="nome">Nome</label>
          <input id="nome" autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor="email">E-mail</label>
          <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <CampoSenha id="senha" rotulo="Senha" valor={senha} aoMudar={setSenha} autoComplete="new-password" dica="Mínimo de 8 caracteres, com letras e números." />
        <CampoSenha id="confirmacao" rotulo="Confirmar senha" valor={confirmacao} aoMudar={setConfirmacao} autoComplete="new-password" />
        <label className="campo-check">
          <input type="checkbox" checked={maior} onChange={(e) => setMaior(e.target.checked)} />
          <span>Declaro que tenho 18 anos ou mais.</span>
        </label>
        {erro && <p className="aviso-erro" role="alert">{erro}</p>}
        <button type="submit" className="botao-principal" disabled={enviando}>{enviando ? 'Criando…' : 'Criar conta'}</button>
      </form>
      <p className="links-conta">Já tem conta? <Link to="/entrar">Entrar</Link></p>
    </LayoutConta>
  );
}
