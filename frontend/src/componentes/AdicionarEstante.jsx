import { useEffect, useState } from 'react';
import { adicionarLivroNaEstante, criarEstante, listarEstantes, removerLivroDaEstante } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import Alerta from './ui/Alerta.jsx';
import Botao from './ui/Botao.jsx';
import Modal from './ui/Modal.jsx';

/** Janela "Adicionar à estante": marque/desmarque as estantes que devem ter este livro, ou crie uma nova. */
export default function AdicionarEstante({ livro, aoFechar }) {
  const { sessaoExpirou } = useAuth();
  const [estantes, setEstantes] = useState(null); // null = carregando
  const [erro, setErro] = useState('');
  const [nome, setNome] = useState('');
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    const cancelar = new AbortController();
    listarEstantes(livro.slug, cancelar.signal)
      .then(setEstantes)
      .catch((e) => {
        if (e.name === 'AbortError') return;
        if (e.status === 401) sessaoExpirou();
        setErro(e.message);
        setEstantes([]);
      });
    return () => cancelar.abort();
  }, [livro.slug]); // eslint-disable-line react-hooks/exhaustive-deps

  async function alternar(estante) {
    setErro('');
    setOcupado(true);
    try {
      if (estante.containsBook) await removerLivroDaEstante(estante.id, livro.slug);
      else await adicionarLivroNaEstante(estante.id, livro.slug);
      setEstantes((lista) => lista.map((e) => (e.id === estante.id
        ? { ...e, containsBook: !e.containsBook, bookCount: e.bookCount + (e.containsBook ? -1 : 1) } : e)));
    } catch (e) {
      setErro(e.message);
    }
    setOcupado(false);
  }

  async function criarEAdicionar(evento) {
    evento.preventDefault();
    setErro('');
    if (!nome.trim()) return setErro('Dê um nome à estante.');
    setOcupado(true);
    try {
      const nova = await criarEstante({ name: nome.trim() });
      await adicionarLivroNaEstante(nova.id, livro.slug);
      setEstantes((lista) => [...lista, { ...nova, containsBook: true, bookCount: 1 }].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')));
      setNome('');
    } catch (e) {
      setErro(e.message);
    }
    setOcupado(false);
  }

  return (
    <Modal titulo="Adicionar à estante" aoFechar={aoFechar}>
      <p className="sub">{livro.title}</p>
      {estantes === null && <p className="sub">Carregando…</p>}
      {estantes && estantes.length === 0 && <p className="sub">Você ainda não tem estantes. Crie a primeira abaixo.</p>}
      {estantes && estantes.length > 0 && (
        <ul className="lista-simples">
          {estantes.map((e) => (
            <li key={e.id}>
              <label className="campo-check">
                <input type="checkbox" checked={e.containsBook} disabled={ocupado} onChange={() => alternar(e)} />
                <span>{e.name} <small>({e.bookCount})</small></span>
              </label>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={criarEAdicionar} noValidate className="linha-form">
        <label className="so-leitor" htmlFor="novaEstante">Nome da nova estante</label>
        <input id="novaEstante" placeholder="Nova estante…" value={nome} maxLength={60} onChange={(e) => setNome(e.target.value)} />
        <Botao tipo="submit" variante="secundario" disabled={ocupado}>Criar e adicionar</Botao>
      </form>
      <Alerta>{erro}</Alerta>
      <div className="acoes-linha"><Botao onClick={aoFechar}>Fechar</Botao></div>
    </Modal>
  );
}
