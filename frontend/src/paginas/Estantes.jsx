import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { atualizarEstante, criarEstante, excluirEstante, listarEstantes } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import ExigeLogin from '../componentes/ExigeLogin.jsx';
import LayoutConta from '../componentes/LayoutConta.jsx';

/** "Minhas estantes": lista, cria, renomeia e exclui estantes (CRUD 2). Os livros de cada estante ficam em /estantes/:id. */
export default function Estantes() {
  return (
    <ExigeLogin de="/estantes">
      <ListaDeEstantes />
    </ExigeLogin>
  );
}

function ListaDeEstantes() {
  const { sessaoExpirou } = useAuth();
  const [estantes, setEstantes] = useState(null); // null = carregando
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [editando, setEditando] = useState(null); // { id, name, description }
  const [excluindo, setExcluindo] = useState(null); // id aguardando confirmação
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    const cancelar = new AbortController();
    listarEstantes(null, cancelar.signal)
      .then(setEstantes)
      .catch((e) => {
        if (e.name === 'AbortError') return;
        if (e.status === 401) return sessaoExpirou();
        setErro(e.message);
        setEstantes([]);
      });
    return () => cancelar.abort();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Executa uma ação da API, mostrando erro/aviso e tratando sessão vencida.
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

  async function criar(evento) {
    evento.preventDefault();
    if (!nome.trim()) return setErro('Dê um nome à estante.');
    const ok = await executar(async () => {
      const nova = await criarEstante({ name: nome.trim(), description: descricao.trim() });
      setEstantes((l) => [...l, nova].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')));
    }, 'Estante criada.');
    if (ok) {
      setNome('');
      setDescricao('');
    }
  }

  async function salvarEdicao(evento) {
    evento.preventDefault();
    if (!editando.name.trim()) return setErro('Dê um nome à estante.');
    const ok = await executar(async () => {
      const nova = await atualizarEstante(editando.id, { name: editando.name.trim(), description: editando.description.trim() });
      setEstantes((l) => l.map((e) => (e.id === nova.id ? nova : e)).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')));
    }, 'Estante atualizada.');
    if (ok) setEditando(null);
  }

  async function excluir(id) {
    const ok = await executar(async () => {
      await excluirEstante(id);
      setEstantes((l) => l.filter((e) => e.id !== id));
    }, 'Estante excluída. Os livros continuam no acervo.');
    if (ok) setExcluindo(null);
  }

  return (
    <LayoutConta titulo="Minhas estantes" subtitulo="Organize os livros do seu jeito. Para guardar um livro, use “＋ Estante” no acervo." largo>
      <form onSubmit={criar} noValidate className="secao-conta">
        <h2>Nova estante</h2>
        <div className="campo">
          <label htmlFor="nomeEstante">Nome</label>
          <input id="nomeEstante" maxLength={60} value={nome} onChange={(e) => setNome(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor="descEstante">Descrição (opcional)</label>
          <input id="descEstante" maxLength={200} value={descricao} onChange={(e) => setDescricao(e.target.value)} />
        </div>
        <button type="submit" className="botao-principal" disabled={ocupado}>Criar estante</button>
      </form>

      {erro && <p className="aviso-erro" role="alert">{erro}</p>}
      {aviso && <p className="aviso-ok" role="status">{aviso}</p>}

      <section className="secao-conta" aria-labelledby="tSuasEstantes">
        <h2 id="tSuasEstantes">Suas estantes</h2>
        {estantes === null && <p className="sub">Carregando…</p>}
        {estantes && estantes.length === 0 && <p className="sub">Você ainda não tem estantes.</p>}
        {estantes && estantes.length > 0 && (
          <ul className="lista-simples">
            {estantes.map((e) => (
              <li key={e.id} className="item-lista">
                {editando && editando.id === e.id ? (
                  <form onSubmit={salvarEdicao} noValidate>
                    <div className="campo">
                      <label htmlFor={`nome-${e.id}`}>Nome da estante</label>
                      <input id={`nome-${e.id}`} maxLength={60} value={editando.name} onChange={(ev) => setEditando({ ...editando, name: ev.target.value })} />
                    </div>
                    <div className="campo">
                      <label htmlFor={`desc-${e.id}`}>Descrição</label>
                      <input id={`desc-${e.id}`} maxLength={200} value={editando.description} onChange={(ev) => setEditando({ ...editando, description: ev.target.value })} />
                    </div>
                    <div className="acoes-linha">
                      <button type="submit" className="botao-principal" disabled={ocupado}>Salvar</button>
                      <button type="button" className="botao-secundario" onClick={() => setEditando(null)}>Cancelar</button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="item-lista-texto">
                      <Link to={`/estantes/${e.id}`}>{e.name}</Link>
                      <small>{e.bookCount === 1 ? '1 livro' : `${e.bookCount} livros`}</small>
                      {e.description && <p className="sub">{e.description}</p>}
                    </div>
                    <div className="acoes-linha">
                      <button type="button" className="botao-secundario" aria-label={`Renomear ${e.name}`} onClick={() => setEditando({ id: e.id, name: e.name, description: e.description || '' })}>Renomear</button>
                      {excluindo === e.id ? (
                        <>
                          <button type="button" className="botao-perigo" aria-label={`Confirmar exclusão de ${e.name}`} disabled={ocupado} onClick={() => excluir(e.id)}>Confirmar exclusão</button>
                          <button type="button" className="botao-secundario" onClick={() => setExcluindo(null)}>Cancelar</button>
                        </>
                      ) : (
                        <button type="button" className="botao-perigo" aria-label={`Excluir ${e.name}`} onClick={() => setExcluindo(e.id)}>Excluir</button>
                      )}
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </LayoutConta>
  );
}
