import { useState, useEffect } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { validarEmail } from '../auth/validacao.js';
import CampoSenha from '../componentes/CampoSenha.jsx';
import LayoutConta from '../componentes/LayoutConta.jsx';

export default function Entrar() {
  const { usuario, entrar } = useAuth();
  const navegar = useNavigate();
  const local = useLocation();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  // Destino: prioriza ?next= da URL, senão local.state?.de, senão home
  const next = searchParams.get('next');
  const destino = next || local.state?.de || '/';

  if (usuario) {
    // Se o destino é uma página externa (ex.: /leitor.html), usa navegação dura
    if (destino.startsWith('/leitor.html') || destino.includes('.html')) {
      window.location.href = destino;
    } else {
      return <Navigate to={destino} replace />;
    }
  }

  async function enviar(evento) {
    evento.preventDefault();
    setErro('');
    const problema = validarEmail(email) || (senha ? '' : 'Informe a senha.');
    if (problema) {
      setErro(problema);
      return;
    }
    setEnviando(true);
    try {
      await entrar(email.trim(), senha);
      // Se o destino é uma página externa (ex.: /leitor.html), usa navegação dura
      if (destino.startsWith('/leitor.html') || destino.includes('.html')) {
        window.location.href = destino;
      } else {
        navegar(destino, { replace: true });
      }
    } catch (e) {
      setErro(e.message);
      setEnviando(false);
    }
  }

  return (
    <LayoutConta titulo="Entrar" subtitulo="Acesse sua conta no Lanterna.">
      <form onSubmit={enviar} noValidate>
        <div className="campo">
          <label htmlFor="email">E-mail</label>
          <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <CampoSenha id="senha" rotulo="Senha" valor={senha} aoMudar={setSenha} autoComplete="current-password" />
        {erro && <p className="aviso-erro" role="alert">{erro}</p>}
        <button type="submit" className="botao-principal" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </form>
      <p className="links-conta"><Link to="/esqueci-senha">Esqueci minha senha</Link></p>
      <p className="links-conta">Ainda não tem conta? <Link to="/cadastro">Criar conta</Link></p>
    </LayoutConta>
  );
}
