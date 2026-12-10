import { useState } from 'react';
import { Link } from 'react-router-dom';
import { pedirLinkDeSenha } from '../api.js';
import { validarEmail } from '../auth/validacao.js';
import LayoutConta from '../componentes/LayoutConta.jsx';

export default function EsqueciSenha() {
  const [email, setEmail] = useState('');
  const [erro, setErro] = useState('');
  const [resposta, setResposta] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento) {
    evento.preventDefault();
    setErro('');
    const problema = validarEmail(email);
    if (problema) {
      setErro(problema);
      return;
    }
    setEnviando(true);
    try {
      const r = await pedirLinkDeSenha(email.trim());
      setResposta(r.mensagem); // a mesma mensagem aparece exista a conta ou não
    } catch (e) {
      setErro(e.message);
    }
    setEnviando(false);
  }

  return (
    <LayoutConta titulo="Esqueci minha senha" subtitulo="Informe o e-mail da sua conta. Enviaremos um link para você criar uma nova senha.">
      {resposta ? (
        <>
          <p className="aviso-ok" role="status">{resposta}</p>
          <p className="sub">Não chegou? Veja a caixa de spam. Você pode pedir outro link depois de 1 minuto.</p>
        </>
      ) : (
        <form onSubmit={enviar} noValidate>
          <div className="campo">
            <label htmlFor="email">E-mail</label>
            <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          {erro && <p className="aviso-erro" role="alert">{erro}</p>}
          <button type="submit" className="botao-principal" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar link'}</button>
        </form>
      )}
      <p className="links-conta"><Link to="/entrar">Voltar para entrar</Link></p>
    </LayoutConta>
  );
}
