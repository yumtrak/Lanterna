import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { redefinirSenha } from '../api.js';
import { validarSenha } from '../auth/validacao.js';
import CampoSenha from '../componentes/CampoSenha.jsx';
import LayoutConta from '../componentes/LayoutConta.jsx';

// Abre pelo link do e-mail: /redefinir-senha?token=...
export default function RedefinirSenha() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erro, setErro] = useState('');
  const [pronto, setPronto] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento) {
    evento.preventDefault();
    setErro('');
    const problema = validarSenha(senha) || (senha !== confirmacao ? 'As senhas não conferem.' : '');
    if (problema) {
      setErro(problema);
      return;
    }
    setEnviando(true);
    try {
      const r = await redefinirSenha(token, senha);
      setPronto(r.mensagem);
    } catch (e) {
      setErro(e.message);
    }
    setEnviando(false);
  }

  if (!token) {
    return (
      <LayoutConta titulo="Link incompleto">
        <p className="aviso-erro" role="alert">Este link está incompleto. Peça um novo em "Esqueci minha senha".</p>
        <p className="links-conta"><Link to="/esqueci-senha">Pedir novo link</Link></p>
      </LayoutConta>
    );
  }

  return (
    <LayoutConta titulo="Criar nova senha">
      {pronto ? (
        <>
          <p className="aviso-ok" role="status">{pronto}</p>
          <p className="links-conta"><Link to="/entrar">Ir para o login</Link></p>
        </>
      ) : (
        <form onSubmit={enviar} noValidate>
          <CampoSenha id="senha" rotulo="Nova senha" valor={senha} aoMudar={setSenha} autoComplete="new-password" dica="Mínimo de 8 caracteres, com letras e números." />
          <CampoSenha id="confirmacao" rotulo="Confirmar nova senha" valor={confirmacao} aoMudar={setConfirmacao} autoComplete="new-password" />
          {erro && <p className="aviso-erro" role="alert">{erro}</p>}
          {erro.includes('expirado') && <p className="links-conta"><Link to="/esqueci-senha">Pedir novo link</Link></p>}
          <button type="submit" className="botao-principal" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar nova senha'}</button>
        </form>
      )}
    </LayoutConta>
  );
}
