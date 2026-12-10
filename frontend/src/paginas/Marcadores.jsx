import { useEffect, useState } from 'react';
import { editarMarcador, excluirMarcador, listarMarcadores } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import ExigeLogin from '../componentes/ExigeLogin.jsx';
import LayoutConta from '../componentes/LayoutConta.jsx';

/** Todos os marcadores com anotação da pessoa, de todos os livros: abrir no leitor, editar rótulo/nota e excluir (CRUD 3). */
export default function Marcadores() {
  return (
    <ExigeLogin de="/marcadores">
      <ListaDeMarcadores />
    </ExigeLogin>
  );
}

function ListaDeMarcadores() {
  const { sessaoExpirou } = useAuth();
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [editando, setEditando] = useState(null); // { id, label, note }
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    const cancelar = new AbortController();
    listarMarcadores(null, cancelar.signal)
      .then(setLista)
      .catch((e) => {
        if (e.name === 'AbortError') return;
        if (e.status === 401) return sessaoExpirou();
        setErro(e.message);
        setLista([]);
      });
    return () => cancelar.abort();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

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
    const ok = await executar(async () => {
      const novo = await editarMarcador(editando.id, { label: editando.label, note: editando.note });
      setLista((l) => l.map((m) => (m.id === novo.id ? novo : m)));
    }, 'Marcador atualizado.');
    if (ok) setEditando(null);
  }

  async function excluir(id) {
    await executar(async () => {
      await excluirMarcador(id);
      setLista((l) => l.filter((m) => m.id !== id));
    }, 'Marcador excluído.');
  }

  return (
    <LayoutConta titulo="Meus marcadores" subtitulo="Para criar um marcador, abra um livro e use o botão ♧ no leitor." largo>
      {erro && <p className="aviso-erro" role="alert">{erro}</p>}
      {aviso && <p className="aviso-ok" role="status">{aviso}</p>}
      {lista === null && <p className="sub">Carregando…</p>}
      {lista && lista.length === 0 && <p className="sub">Você ainda não tem marcadores.</p>}
      {lista && lista.length > 0 && (
        <ul className="lista-simples">
          {lista.map((m) => (
            <li key={m.id} className="item-lista">
              {editando && editando.id === m.id ? (
                <form onSubmit={salvar} noValidate>
                  <div className="campo">
                    <label htmlFor={`rotulo-${m.id}`}>Rótulo</label>
                    <input id={`rotulo-${m.id}`} maxLength={80} value={editando.label} onChange={(e) => setEditando({ ...editando, label: e.target.value })} />
                  </div>
                  <div className="campo">
                    <label htmlFor={`nota-${m.id}`}>Nota</label>
                    <textarea id={`nota-${m.id}`} rows={3} maxLength={500} value={editando.note} onChange={(e) => setEditando({ ...editando, note: e.target.value })} />
                  </div>
                  <div className="acoes-linha">
                    <button type="submit" className="botao-principal" disabled={ocupado}>Salvar</button>
                    <button type="button" className="botao-secundario" onClick={() => setEditando(null)}>Cancelar</button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="item-lista-texto">
                    <strong>{m.label || 'Marcador sem rótulo'}</strong>
                    <small>{m.bookTitle} · {new Date(m.createdAt).toLocaleDateString('pt-BR')}</small>
                    {m.note && <p className="sub">{m.note}</p>}
                  </div>
                  <div className="acoes-linha">
                    <a className="botao-secundario como-link" href={`/leitor.html?livro=${encodeURIComponent(m.bookSlug)}&posicao=${m.charOffset}`}>Abrir no leitor</a>
                    <button type="button" className="botao-secundario" aria-label={`Editar marcador ${m.label || m.id}`} onClick={() => setEditando({ id: m.id, label: m.label || '', note: m.note || '' })}>Editar</button>
                    <button type="button" className="botao-perigo" aria-label={`Excluir marcador ${m.label || m.id}`} disabled={ocupado} onClick={() => excluir(m.id)}>Excluir</button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </LayoutConta>
  );
}
