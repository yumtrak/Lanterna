import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { buscarLivro, criarResenha, editarResenha, excluirResenha, listarResenhasDoLivro, minhasResenhas } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import AdicionarEstante from '../componentes/AdicionarEstante.jsx';
import Capa from '../componentes/Capa.jsx';
import LayoutConta from '../componentes/LayoutConta.jsx';
import FormularioResenha from '../componentes/resenhas/FormularioResenha.jsx';
import ItemResenha from '../componentes/resenhas/ItemResenha.jsx';
import { Estrelas } from '../componentes/resenhas/Estrelas.jsx';
import Alerta from '../componentes/ui/Alerta.jsx';
import Botao from '../componentes/ui/Botao.jsx';
import Secao from '../componentes/ui/Secao.jsx';
import { nomesDosAutores } from '../utils.js';

/** Página de um livro: dados, autor e RESENHAS (CRUD 4): todos leem; quem tem conta cria, edita e exclui a sua. */
export default function LivroDetalhe() {
  const { slug } = useParams();
  const { usuario, sessaoExpirou } = useAuth();
  const [livro, setLivro] = useState(null);
  const [situacao, setSituacao] = useState('carregando'); // carregando | ok | naoExiste | erro
  const [mensagemErro, setMensagemErro] = useState('');
  const [publicas, setPublicas] = useState({ count: 0, average: null, items: [] });
  const [minha, setMinha] = useState(null);
  const [editando, setEditando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [aviso, setAviso] = useState('');
  const [erro, setErro] = useState('');
  const [escolhendoEstante, setEscolhendoEstante] = useState(false);

  // Livro + resenhas públicas.
  const carregarPublico = useCallback((sinal) => Promise.all([buscarLivro(slug, sinal), listarResenhasDoLivro(slug, sinal)]), [slug]);
  useEffect(() => {
    const cancelar = new AbortController();
    setSituacao('carregando');
    carregarPublico(cancelar.signal)
      .then(([dadosLivro, resenhas]) => {
        setLivro(dadosLivro);
        setPublicas(resenhas);
        setSituacao('ok');
      })
      .catch((e) => {
        if (e.name === 'AbortError') return;
        if (e.status === 404) return setSituacao('naoExiste');
        setMensagemErro(e.message);
        setSituacao('erro');
      });
    return () => cancelar.abort();
  }, [carregarPublico]);

  // A resenha da própria pessoa (se estiver logada).
  useEffect(() => {
    if (!usuario) {
      setMinha(null);
      return undefined;
    }
    const cancelar = new AbortController();
    minhasResenhas(slug, cancelar.signal)
      .then((lista) => setMinha(lista[0] || null))
      .catch((e) => {
        if (e.name !== 'AbortError' && e.status === 401) sessaoExpirou();
      });
    return () => cancelar.abort();
  }, [slug, usuario]); // eslint-disable-line react-hooks/exhaustive-deps

  const atualizarPublicas = () => listarResenhasDoLivro(slug).then(setPublicas).catch(() => {});

  async function publicar(dados) {
    try {
      setMinha(await criarResenha({ bookSlug: slug, ...dados }));
    } catch (e) {
      if (e.status === 401) sessaoExpirou();
      throw e;
    }
    setAviso('Resenha publicada.');
    atualizarPublicas();
  }

  async function salvarEdicao(dados) {
    try {
      setMinha(await editarResenha(minha.id, dados));
    } catch (e) {
      if (e.status === 401) sessaoExpirou();
      throw e;
    }
    setEditando(false);
    setAviso('Resenha atualizada.');
    atualizarPublicas();
  }

  async function excluir() {
    setErro('');
    try {
      await excluirResenha(minha.id);
      setMinha(null);
      setConfirmando(false);
      setAviso('Resenha excluída.');
      atualizarPublicas();
    } catch (e) {
      if (e.status === 401) sessaoExpirou();
      else setErro(e.message);
    }
  }

  if (situacao === 'carregando') return <LayoutConta titulo="Livro"><p className="sub">Carregando…</p></LayoutConta>;
  if (situacao === 'naoExiste') {
    return (
      <LayoutConta titulo="Livro não encontrado">
        <p className="links-conta"><Link to="/#acervo">Voltar ao acervo</Link></p>
      </LayoutConta>
    );
  }
  if (situacao === 'erro') return <LayoutConta titulo="Livro"><Alerta>{mensagemErro}</Alerta></LayoutConta>;

  const outrasResenhas = publicas.items.filter((r) => !minha || r.id !== minha.id);

  return (
    <LayoutConta titulo={livro.title} subtitulo={`${nomesDosAutores(livro.authors)}${livro.publicationYear ? ` · ${livro.publicationYear}` : ''}`} largo>
      <div className="bloco-livro">
        <Capa livro={livro} />
        <div>
          <p className="nota-media">
            <Estrelas valor={publicas.average} />{' '}
            {publicas.count === 0 ? 'Sem resenhas ainda' : `${publicas.average?.toFixed(1)} · ${publicas.count === 1 ? '1 resenha' : `${publicas.count} resenhas`}`}
          </p>
          {livro.categories.length > 0 && <p className="sub">Gênero: {livro.categories.map((c) => c.name).join(', ')}</p>}
          <div className="acoes-linha">
            <a className="ler" href={`/leitor.html?livro=${encodeURIComponent(livro.slug)}`}>Ler no Lanterna</a>
            {usuario && <Botao variante="estante" aria-label={`Adicionar ${livro.title} a uma estante`} onClick={() => setEscolhendoEstante(true)}>＋ Estante</Botao>}
          </div>
        </div>
      </div>
      {escolhendoEstante && <AdicionarEstante livro={livro} aoFechar={() => setEscolhendoEstante(false)} />}

      {livro.sinopse && (
        <Secao titulo="Sobre o livro">
          <p>{livro.sinopse}</p>
        </Secao>
      )}
      {livro.authors.map((a) => (
        <Secao key={a.slug} titulo={`Sobre ${a.name}`}>
          <p className="sub">{[a.birthYear && `Nasceu em ${a.birthYear}`, a.birthplace, a.deathYear && `morreu em ${a.deathYear}`].filter(Boolean).join(' · ')}</p>
          {a.wikipediaUrl && <p><a href={a.wikipediaUrl} target="_blank" rel="noopener noreferrer">Saiba mais na Wikipédia</a></p>}
        </Secao>
      ))}

      <Secao titulo="Resenhas">
        <Alerta tipo="ok">{aviso}</Alerta>
        <Alerta>{erro}</Alerta>

        {!usuario && (
          <p className="sub">
            Quer escrever uma resenha? <Link to="/entrar" state={{ de: `/livro/${slug}` }}>Entre na sua conta</Link> ou <Link to="/cadastro">crie uma</Link>.
          </p>
        )}

        {usuario && !minha && (
          <>
            <h3 className="subtitulo-secao">Escreva sua resenha</h3>
            <FormularioResenha aoEnviar={publicar} />
          </>
        )}

        {usuario && minha && (
          <>
            <h3 className="subtitulo-secao">Sua resenha</h3>
            {editando ? (
              <FormularioResenha inicial={minha} aoEnviar={salvarEdicao} aoCancelar={() => setEditando(false)} textoBotao="Salvar alterações" />
            ) : confirmando ? (
              <div className="acoes-linha">
                <Botao variante="perigo" onClick={excluir}>Confirmar exclusão</Botao>
                <Botao variante="secundario" onClick={() => setConfirmando(false)}>Cancelar</Botao>
              </div>
            ) : null}
            {!editando && <ItemResenha resenha={minha} minha aoEditar={() => { setAviso(''); setEditando(true); }} aoExcluir={() => { setAviso(''); setConfirmando(true); }} />}
          </>
        )}

        <h3 className="subtitulo-secao">O que os leitores dizem</h3>
        {outrasResenhas.length === 0 && <p className="sub">{publicas.count === 0 ? 'Ainda não há resenhas deste livro.' : 'Não há outras resenhas além da sua.'}</p>}
        {outrasResenhas.map((r) => <ItemResenha key={r.id} resenha={r} />)}
      </Secao>
    </LayoutConta>
  );
}
