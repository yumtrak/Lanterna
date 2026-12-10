import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { editarResenha, excluirResenha, minhasResenhas } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import ExigeLogin from '../componentes/ExigeLogin.jsx';
import LayoutConta from '../componentes/LayoutConta.jsx';
import FormularioResenha from '../componentes/resenhas/FormularioResenha.jsx';
import ItemResenha from '../componentes/resenhas/ItemResenha.jsx';
import Alerta from '../componentes/ui/Alerta.jsx';
import Botao from '../componentes/ui/Botao.jsx';

export default function Resenhas() {
  return (
    <ExigeLogin de="/resenhas">
      <MinhasResenhas />
    </ExigeLogin>
  );
}

/** Todas as resenhas da pessoa: ver, editar e excluir. Para escrever uma nova, abra a página do livro. */
function MinhasResenhas() {
  const { sessaoExpirou } = useAuth();
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');
  const [editando, setEditando] = useState(null); // id
  const [excluindo, setExcluindo] = useState(null); // id aguardando confirmação

  useEffect(() => {
    const cancelar = new AbortController();
    minhasResenhas(null, cancelar.signal)
      .then(setLista)
      .catch((e) => {
        if (e.name === 'AbortError') return;
        if (e.status === 401) return sessaoExpirou();
        setErro(e.message);
        setLista([]);
      });
    return () => cancelar.abort();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function salvar(id, dados) {
    try {
      const nova = await editarResenha(id, dados);
      setLista((l) => l.map((r) => (r.id === id ? nova : r)));
    } catch (e) {
      if (e.status === 401) sessaoExpirou();
      throw e;
    }
    setEditando(null);
    setAviso('Resenha atualizada.');
  }

  async function excluir(id) {
    setErro('');
    try {
      await excluirResenha(id);
      setLista((l) => l.filter((r) => r.id !== id));
      setExcluindo(null);
      setAviso('Resenha excluída.');
    } catch (e) {
      if (e.status === 401) sessaoExpirou();
      else setErro(e.message);
    }
  }

  return (
    <LayoutConta titulo="Minhas resenhas" subtitulo="Para escrever uma nova, abra a página de um livro no acervo." largo>
      <Alerta>{erro}</Alerta>
      <Alerta tipo="ok">{aviso}</Alerta>
      {lista === null && <p className="sub">Carregando…</p>}
      {lista && lista.length === 0 && <p className="sub">Você ainda não escreveu resenhas.</p>}
      {lista && lista.map((r) => (
        <div key={r.id} className="item-lista bloco-resenha">
          <p className="sub"><Link to={`/livro/${r.bookSlug}`}>{r.bookTitle}</Link></p>
          {editando === r.id ? (
            <FormularioResenha inicial={r} aoEnviar={(d) => salvar(r.id, d)} aoCancelar={() => setEditando(null)} textoBotao="Salvar alterações" />
          ) : (
            <>
              <ItemResenha resenha={r} minha aoEditar={() => { setAviso(''); setEditando(r.id); }} aoExcluir={() => { setAviso(''); setExcluindo(r.id); }} />
              {excluindo === r.id && (
                <div className="acoes-linha">
                  <Botao variante="perigo" onClick={() => excluir(r.id)}>Confirmar exclusão</Botao>
                  <Botao variante="secundario" onClick={() => setExcluindo(null)}>Cancelar</Botao>
                </div>
              )}
            </>
          )}
        </div>
      ))}
    </LayoutConta>
  );
}
