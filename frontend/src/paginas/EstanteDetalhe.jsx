import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { atualizarEstante, excluirEstante, obterEstante, removerLivroDaEstante } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import Capa from '../componentes/Capa.jsx';
import ExigeLogin from '../componentes/ExigeLogin.jsx';
import LayoutConta from '../componentes/LayoutConta.jsx';
import { nomesDosAutores } from '../utils.js';

export default function EstanteDetalhe() {
  const { id } = useParams();
  return (
    <ExigeLogin de={`/estantes/${id}`}>
      <Detalhe id={id} />
    </ExigeLogin>
  );
}

/** Uma estante: seus livros (tirar da estante), renomear e excluir. */
function Detalhe({ id }) {
  const { sessaoExpirou } = useAuth();
  const [estante, setEstante] = useState(null);
  const [naoExiste, setNaoExiste] = useState(false);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const [saiu, setSaiu] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    const cancelar = new AbortController();
    obterEstante(id, cancelar.signal)
      .then((e) => {
        setEstante(e);
        setNome(e.name);
        setDescricao(e.description || '');
      })
      .catch((e) => {
        if (e.name === 'AbortError') return;
        if (e.status === 401) return sessaoExpirou();
        if (e.status === 404 || e.status === 400) return setNaoExiste(true);
        setErro(e.message);
      });
    return () => cancelar.abort();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function executar(acao, mensagemOk) {
    setErro('');
    setAviso('');
    setOcupado(true);
    try {
      await acao();
      if (mensagemOk) setAviso(mensagemOk);
      return true;
    } catch (e) {
      if (e.status === 401) sessaoExpirou();
      else setErro(e.message);
      return false;
    } finally {
      setOcupado(false);
    }
  }

  async function salvar(evento) {
    evento.preventDefault();
    if (!nome.trim()) return setErro('Dê um nome à estante.');
    await executar(async () => {
      const nova = await atualizarEstante(id, { name: nome.trim(), description: descricao.trim() });
      setEstante((atual) => ({ ...atual, name: nova.name, description: nova.description }));
    }, 'Estante atualizada.');
  }

  async function tirarLivro(livro) {
    await executar(async () => {
      await removerLivroDaEstante(id, livro.slug);
      setEstante((atual) => ({ ...atual, books: atual.books.filter((l) => l.slug !== livro.slug) }));
    }, `“${livro.title}” saiu da estante.`);
  }

  async function excluir() {
    const ok = await executar(() => excluirEstante(id));
    if (ok) setSaiu(true);
  }

  if (saiu) return <Navigate to="/estantes" replace />;
  if (naoExiste) {
    return (
      <LayoutConta titulo="Estante não encontrada">
        <p className="links-conta"><Link to="/estantes">Voltar às minhas estantes</Link></p>
      </LayoutConta>
    );
  }
  if (!estante) {
    return (
      <LayoutConta titulo="Estante">
        {erro ? <p className="aviso-erro" role="alert">{erro}</p> : <p className="sub">Carregando…</p>}
      </LayoutConta>
    );
  }

  return (
    <LayoutConta titulo={estante.name} subtitulo={estante.description || 'Sem descrição.'} largo>
      <p className="links-conta"><Link to="/estantes">← Minhas estantes</Link></p>
      {erro && <p className="aviso-erro" role="alert">{erro}</p>}
      {aviso && <p className="aviso-ok" role="status">{aviso}</p>}

      <section className="secao-conta" aria-labelledby="tLivros">
        <h2 id="tLivros">Livros ({estante.books.length})</h2>
        {estante.books.length === 0 && <p className="sub">Esta estante está vazia. No acervo, use “＋ Estante” em um livro.</p>}
        <div className="grade">
          {estante.books.map((livro) => (
            <article key={livro.slug} className="livro">
              <Capa livro={livro} />
              <div className="livro-info">
                <h3>{livro.title}</h3>
                <p>{nomesDosAutores(livro.authors)}</p>
              </div>
              <div className="livro-acoes">
                <a className="ler" href={`/leitor.html?livro=${encodeURIComponent(livro.slug)}`} aria-label={`Ler ${livro.title}`}>Ler no Lanterna</a>
                <button type="button" className="botao-estante" aria-label={`Tirar ${livro.title} da estante`} disabled={ocupado} onClick={() => tirarLivro(livro)}>Tirar da estante</button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="secao-conta" aria-labelledby="tEditar">
        <h2 id="tEditar">Editar estante</h2>
        <form onSubmit={salvar} noValidate>
          <div className="campo">
            <label htmlFor="nomeEstante">Nome</label>
            <input id="nomeEstante" maxLength={60} value={nome} onChange={(e) => setNome(e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor="descEstante">Descrição</label>
            <input id="descEstante" maxLength={200} value={descricao} onChange={(e) => setDescricao(e.target.value)} />
          </div>
          <button type="submit" className="botao-principal" disabled={ocupado}>Salvar alterações</button>
        </form>
      </section>

      <section className="secao-conta perigo" aria-labelledby="tExcluirEstante">
        <h2 id="tExcluirEstante">Excluir estante</h2>
        <p className="sub">Os livros continuam no acervo; só a estante some.</p>
        {confirmando ? (
          <div className="acoes-linha">
            <button type="button" className="botao-perigo" disabled={ocupado} onClick={excluir}>Confirmar exclusão</button>
            <button type="button" className="botao-secundario" onClick={() => setConfirmando(false)}>Cancelar</button>
          </div>
        ) : (
          <button type="button" className="botao-perigo" onClick={() => setConfirmando(true)}>Excluir estante</button>
        )}
      </section>
    </LayoutConta>
  );
}
