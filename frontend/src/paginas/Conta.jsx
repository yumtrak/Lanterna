import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { alterarSenha, atualizarPerfil, excluirConta } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { validarEmail, validarNome, validarSenha } from '../auth/validacao.js';
import CampoSenha from '../componentes/CampoSenha.jsx';
import LayoutConta from '../componentes/LayoutConta.jsx';

/** Minha conta: ver e editar os dados (R/U), trocar a senha (U) e excluir a conta (D). O cadastro (C) é a tela "Criar conta". */
export default function Conta() {
  const { carregando, usuario, atualizarUsuario, sair, sessaoExpirou } = useAuth();
  // "saiu" evita uma corrida: ao sair/excluir, o login é apagado e a página tentaria ir para /entrar; queremos a home.
  const [saiu, setSaiu] = useState(false);

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [dados, setDados] = useState({ erro: '', ok: '', enviando: false });

  const [atual, setAtual] = useState('');
  const [nova, setNova] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [senha, setSenha] = useState({ erro: '', ok: '', enviando: false });

  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  const [senhaExcluir, setSenhaExcluir] = useState('');
  const [exclusao, setExclusao] = useState({ erro: '', enviando: false });

  // Preenche o formulário quando os dados do usuário chegam.
  useEffect(() => {
    if (usuario) {
      setNome(usuario.name);
      setEmail(usuario.email);
    }
  }, [usuario]);

  if (saiu) return <Navigate to="/" replace />;
  if (carregando) return <LayoutConta titulo="Minha conta"><p className="sub">Carregando…</p></LayoutConta>;
  if (!usuario) return <Navigate to="/entrar" state={{ de: '/conta' }} replace />;

  // Se o servidor disser que a sessão acabou (401), esquece o login e volta para a tela de entrar.
  function tratarErro(e, definir) {
    if (e.status === 401) {
      sessaoExpirou();
      return;
    }
    definir(e.message);
  }

  async function salvarDados(evento) {
    evento.preventDefault();
    const problema = validarNome(nome) || validarEmail(email);
    if (problema) return setDados({ erro: problema, ok: '', enviando: false });
    setDados({ erro: '', ok: '', enviando: true });
    try {
      atualizarUsuario(await atualizarPerfil({ name: nome.trim(), email: email.trim() }));
      setDados({ erro: '', ok: 'Dados atualizados.', enviando: false });
    } catch (e) {
      tratarErro(e, (m) => setDados({ erro: m, ok: '', enviando: false }));
    }
  }

  async function trocarSenha(evento) {
    evento.preventDefault();
    const problema = (atual ? '' : 'Informe a senha atual.') || validarSenha(nova) || (nova !== confirmacao ? 'As senhas não conferem.' : '');
    if (problema) return setSenha({ erro: problema, ok: '', enviando: false });
    setSenha({ erro: '', ok: '', enviando: true });
    try {
      await alterarSenha(atual, nova);
      setAtual('');
      setNova('');
      setConfirmacao('');
      setSenha({ erro: '', ok: 'Senha alterada. Suas outras sessões foram encerradas.', enviando: false });
    } catch (e) {
      tratarErro(e, (m) => setSenha({ erro: m, ok: '', enviando: false }));
    }
  }

  async function excluir(evento) {
    evento.preventDefault();
    if (!senhaExcluir) return setExclusao({ erro: 'Informe sua senha para confirmar.', enviando: false });
    setExclusao({ erro: '', enviando: true });
    try {
      await excluirConta(senhaExcluir);
      setSaiu(true);
      sessaoExpirou(); // a conta não existe mais: esquece o login
    } catch (e) {
      tratarErro(e, (m) => setExclusao({ erro: m, enviando: false }));
    }
  }

  async function aoSair() {
    setSaiu(true);
    await sair();
  }

  return (
    <LayoutConta titulo="Minha conta" subtitulo={`Conta criada em ${new Date(usuario.createdAt).toLocaleDateString('pt-BR')}.`} largo>
      <section className="secao-conta" aria-labelledby="tDados">
        <h2 id="tDados">Seus dados</h2>
        <form onSubmit={salvarDados} noValidate>
          <div className="campo">
            <label htmlFor="nome">Nome</label>
            <input id="nome" value={nome} onChange={(e) => setNome(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor="email">E-mail</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          {dados.erro && <p className="aviso-erro" role="alert">{dados.erro}</p>}
          {dados.ok && <p className="aviso-ok" role="status">{dados.ok}</p>}
          <button type="submit" className="botao-principal" disabled={dados.enviando}>Salvar dados</button>
        </form>
      </section>

      <section className="secao-conta" aria-labelledby="tSenha">
        <h2 id="tSenha">Alterar senha</h2>
        <form onSubmit={trocarSenha} noValidate>
          <CampoSenha id="atual" rotulo="Senha atual" valor={atual} aoMudar={setAtual} autoComplete="current-password" />
          <CampoSenha id="nova" rotulo="Nova senha" valor={nova} aoMudar={setNova} autoComplete="new-password" dica="Mínimo de 8 caracteres, com letras e números." />
          <CampoSenha id="confirmacao" rotulo="Confirmar nova senha" valor={confirmacao} aoMudar={setConfirmacao} autoComplete="new-password" />
          {senha.erro && <p className="aviso-erro" role="alert">{senha.erro}</p>}
          {senha.ok && <p className="aviso-ok" role="status">{senha.ok}</p>}
          <button type="submit" className="botao-principal" disabled={senha.enviando}>Alterar senha</button>
        </form>
      </section>

      <section className="secao-conta" aria-labelledby="tSair">
        <h2 id="tSair">Sessão</h2>
        <button type="button" className="botao-secundario" onClick={aoSair}>Sair da conta</button>
      </section>

      <section className="secao-conta perigo" aria-labelledby="tExcluir">
        <h2 id="tExcluir">Excluir conta</h2>
        <p className="sub">Apaga sua conta e os dados ligados a ela. Isso não pode ser desfeito.</p>
        {!confirmandoExclusao ? (
          <button type="button" className="botao-perigo" onClick={() => setConfirmandoExclusao(true)}>Excluir minha conta</button>
        ) : (
          <form onSubmit={excluir} noValidate>
            <CampoSenha id="senhaExcluir" rotulo="Digite sua senha para confirmar" valor={senhaExcluir} aoMudar={setSenhaExcluir} autoComplete="current-password" />
            {exclusao.erro && <p className="aviso-erro" role="alert">{exclusao.erro}</p>}
            <div className="acoes-linha">
              <button type="submit" className="botao-perigo" disabled={exclusao.enviando}>Confirmar exclusão</button>
              <button type="button" className="botao-secundario" onClick={() => { setConfirmandoExclusao(false); setSenhaExcluir(''); setExclusao({ erro: '', enviando: false }); }}>Cancelar</button>
            </div>
          </form>
        )}
      </section>
    </LayoutConta>
  );
}
