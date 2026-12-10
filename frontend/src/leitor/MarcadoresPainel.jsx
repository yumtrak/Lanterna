import { useEffect, useState } from 'react';
import { criarMarcador, editarMarcador, excluirMarcador, listarMarcadores } from '../api.js';
import { limparToken, lerToken } from '../auth/sessao.js';
import { PREFIXO, lerJson, salvarJson } from './armazenamento.js';

/**
 * Painel "Marcadores" do leitor.
 *  - Com login (modo "servidor"): marcadores guardados na conta, com rótulo e nota, editáveis (CRUD 3).
 *  - Sem login (modo "local"): marcadores simples guardados só neste navegador.
 */
export default function MarcadoresPainel({ livro, posicaoAtual, capituloDoDeslocamento, nomeDoCapitulo, aoIr, avisar }) {
  const chaveLocal = `${PREFIXO}marcadores:${livro.slug}`;
  const [modo, setModo] = useState(lerToken() ? 'verificando' : 'local');
  const [locais, setLocais] = useState(() => {
    const salvos = lerJson(chaveLocal, []);
    return Array.isArray(salvos) ? salvos : [];
  });
  const [doServidor, setDoServidor] = useState([]);
  const [formAberto, setFormAberto] = useState(false);
  const [rotulo, setRotulo] = useState('');
  const [nota, setNota] = useState('');
  const [editando, setEditando] = useState(null); // { id, label, note }
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);

  // Se há token, busca os marcadores deste livro na conta. Se a sessão venceu, cai para o modo local.
  useEffect(() => {
    if (!lerToken()) return undefined;
    const cancelar = new AbortController();
    listarMarcadores(livro.slug, cancelar.signal)
      .then((lista) => {
        setDoServidor(lista);
        setModo('servidor');
      })
      .catch((e) => {
        if (e.name === 'AbortError') return;
        if (e.status === 401) limparToken();
        setModo('local');
      });
    return () => cancelar.abort();
  }, [livro.slug]);

  async function executar(acao) {
    setErro('');
    setOcupado(true);
    try {
      await acao();
      return true;
    } catch (e) {
      if (e.status === 401) {
        limparToken();
        setModo('local');
      }
      setErro(e.message);
      return false;
    } finally {
      setOcupado(false);
    }
  }

  /* ---------- modo local ---------- */
  function salvarLocal() {
    const { capitulo, deslocamento } = posicaoAtual();
    const novos = [{ capitulo, deslocamento, atualizadoEm: new Date().toISOString() }, ...locais].slice(0, 30);
    setLocais(novos);
    avisar(salvarJson(chaveLocal, novos) ? 'Marcador salvo neste dispositivo.' : 'O navegador não permitiu salvar o marcador.');
  }
  function removerLocal(indice) {
    const novos = locais.filter((_, i) => i !== indice);
    setLocais(novos);
    salvarJson(chaveLocal, novos);
  }

  /* ---------- modo servidor ---------- */
  async function salvarNoServidor(evento) {
    evento.preventDefault();
    const { capitulo, deslocamento } = posicaoAtual();
    const ok = await executar(async () => {
      const novo = await criarMarcador({ bookSlug: livro.slug, chapterIndex: capitulo, charOffset: deslocamento, label: rotulo.trim(), note: nota.trim() });
      setDoServidor((l) => [novo, ...l]);
      avisar('Marcador salvo na sua conta.');
    });
    if (ok) {
      setFormAberto(false);
      setRotulo('');
      setNota('');
    }
  }

  async function salvarEdicao(evento) {
    evento.preventDefault();
    const ok = await executar(async () => {
      const novo = await editarMarcador(editando.id, { label: editando.label.trim(), note: editando.note.trim() });
      setDoServidor((l) => l.map((m) => (m.id === novo.id ? novo : m)));
    });
    if (ok) setEditando(null);
  }

  async function excluir(id) {
    await executar(async () => {
      await excluirMarcador(id);
      setDoServidor((l) => l.filter((m) => m.id !== id));
    });
  }

  if (modo === 'verificando') return <p className="marcador-vazio">Carregando seus marcadores…</p>;

  if (modo === 'local') {
    return (
      <div className="controles-ajustes">
        <button type="button" className="botao-pilula" onClick={salvarLocal}>＋ Salvar posição atual</button>
        <p className="aviso-marcadores">
          Estes marcadores ficam só neste navegador. <a href="/entrar">Entre na sua conta</a> para guardar notas e ter seus marcadores em qualquer aparelho.
        </p>
        {erro && <p className="aviso-marcadores" role="alert">{erro}</p>}
        <div className="lista-marcadores">
          {locais.length === 0 && <p className="marcador-vazio">Você ainda não salvou marcadores neste livro.</p>}
          {locais.map((m, i) => (
            <div className="marcador-item" key={m.atualizadoEm + i}>
              <button type="button" className="ir-marcador" onClick={() => aoIr(m.deslocamento)}>
                {nomeDoCapitulo(m.deslocamento)} · {new Date(m.atualizadoEm).toLocaleString('pt-BR')}
              </button>
              <span />
              <button type="button" className="remover-marcador" aria-label={`Remover marcador ${i + 1}`} onClick={() => removerLocal(i)}>×</button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="controles-ajustes">
      {!formAberto ? (
        <button type="button" className="botao-pilula" onClick={() => setFormAberto(true)}>＋ Salvar posição atual</button>
      ) : (
        <form className="form-marcador" onSubmit={salvarNoServidor}>
          <label>Rótulo (opcional)
            <input maxLength={80} value={rotulo} onChange={(e) => setRotulo(e.target.value)} />
          </label>
          <label>Nota (opcional)
            <textarea rows={3} maxLength={500} value={nota} onChange={(e) => setNota(e.target.value)} />
          </label>
          <div className="acoes">
            <button type="submit" className="botao-pilula" disabled={ocupado}>Salvar marcador</button>
            <button type="button" className="botao-pilula" onClick={() => setFormAberto(false)}>Cancelar</button>
          </div>
        </form>
      )}
      {erro && <p className="aviso-marcadores" role="alert">{erro}</p>}
      <div className="lista-marcadores">
        {doServidor.length === 0 && <p className="marcador-vazio">Você ainda não salvou marcadores neste livro.</p>}
        {doServidor.map((m) => (
          <div className="marcador-bloco" key={m.id}>
            <div className="marcador-item">
              <button type="button" className="ir-marcador" onClick={() => aoIr(m.charOffset)}>
                {m.label || nomeDoCapitulo(m.charOffset)} · {new Date(m.createdAt).toLocaleDateString('pt-BR')}
                {m.note && <span className="nota-marcador">{m.note}</span>}
              </button>
              <button type="button" className="editar-marcador" aria-label={`Editar marcador ${m.label || m.id}`} onClick={() => setEditando({ id: m.id, label: m.label || '', note: m.note || '' })}>Editar</button>
              <button type="button" className="remover-marcador" aria-label={`Excluir marcador ${m.label || m.id}`} disabled={ocupado} onClick={() => excluir(m.id)}>×</button>
            </div>
            {editando && editando.id === m.id && (
              <form className="form-marcador" onSubmit={salvarEdicao}>
                <label>Rótulo
                  <input maxLength={80} value={editando.label} onChange={(e) => setEditando({ ...editando, label: e.target.value })} />
                </label>
                <label>Nota
                  <textarea rows={3} maxLength={500} value={editando.note} onChange={(e) => setEditando({ ...editando, note: e.target.value })} />
                </label>
                <div className="acoes">
                  <button type="submit" className="botao-pilula" disabled={ocupado}>Salvar alterações</button>
                  <button type="button" className="botao-pilula" onClick={() => setEditando(null)}>Cancelar</button>
                </div>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
