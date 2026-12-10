import { useEffect, useState } from 'react';
import { listarCategorias, listarLivros } from '../api.js';
import Cenario from '../componentes/Cenario.jsx';
import CardLivro from '../componentes/CardLivro.jsx';
import Poeira from '../componentes/Poeira.jsx';
import Rodape from '../componentes/Rodape.jsx';
import Topo from '../componentes/Topo.jsx';

// Quanto esperar depois que a pessoa para de digitar antes de buscar (em milissegundos).
const ESPERA_DIGITACAO = 350;

export default function Home() {
  const [categorias, setCategorias] = useState([]);
  const [categoria, setCategoria] = useState(''); // slug da categoria ativa; '' = todas
  const [campo, setCampo] = useState(''); // o que está digitado
  const [busca, setBusca] = useState(''); // o que foi de fato enviado ao backend
  const [tentativa, setTentativa] = useState(0); // aumenta ao clicar em "Tentar de novo"
  const [estado, setEstado] = useState({ carregando: true, erro: '', livros: [], total: 0 });

  // Carrega as categorias (chips) uma vez. Se falhar, os chips só não aparecem.
  useEffect(() => {
    const cancelar = new AbortController();
    listarCategorias(cancelar.signal)
      .then(setCategorias)
      .catch(() => {});
    return () => cancelar.abort();
  }, [tentativa]);

  // Espera a pessoa parar de digitar e então aplica a busca.
  useEffect(() => {
    const espera = setTimeout(() => setBusca(campo), ESPERA_DIGITACAO);
    return () => clearTimeout(espera);
  }, [campo]);

  // Carrega os livros sempre que a busca, a categoria ou a tentativa mudam.
  useEffect(() => {
    const cancelar = new AbortController(); // cancela a chamada antiga se uma nova começar
    setEstado((e) => ({ ...e, carregando: true, erro: '' }));
    listarLivros({ search: busca, category: categoria }, cancelar.signal)
      .then((pagina) => setEstado({ carregando: false, erro: '', livros: pagina.items, total: pagina.totalItems }))
      .catch((erro) => {
        if (erro.name === 'AbortError') return;
        setEstado({ carregando: false, erro: erro.message, livros: [], total: 0 });
      });
    return () => cancelar.abort();
  }, [busca, categoria, tentativa]);

  function enviarBusca(evento) {
    evento.preventDefault(); // não recarrega a página
    setBusca(campo);
  }

  function limparFiltros() {
    setCampo('');
    setBusca('');
    setCategoria('');
  }

  const { carregando, erro, livros, total } = estado;
  let status = '';
  if (carregando) status = 'Carregando…';
  else if (!erro) status = total === 1 ? '1 livro' : `${total} livros`;

  return (
    <>
      <Cenario />
      <Topo />
      <main>
        <section className="hero" id="inicio">
          <div className="feixe" aria-hidden="true" />
          <Poeira />
          <div className="hero-conteudo">
            <h1>O refúgio digital para os grandes clássicos</h1>
            <p className="hero-texto">
              Clássicos de domínio público em português, acessíveis, gratuitos e legais. Leia direto no navegador.
            </p>
            <form className="busca" role="search" onSubmit={enviarBusca}>
              <label className="so-leitor" htmlFor="campoBusca">Buscar livro ou autor</label>
              <input
                id="campoBusca"
                type="search"
                placeholder="Busque por título ou autor"
                autoComplete="off"
                value={campo}
                onChange={(e) => setCampo(e.target.value)}
              />
              <button type="submit">Buscar</button>
            </form>
          </div>
        </section>

        <section className="categorias" id="categorias" aria-labelledby="tituloCategorias">
          <h2 id="tituloCategorias">Escolha uma estante</h2>
          <div className="chips" role="group" aria-label="Filtrar por categoria">
            <button type="button" className="chip" aria-pressed={categoria === ''} onClick={() => setCategoria('')}>
              Todos
            </button>
            {categorias.map((c) => (
              <button
                key={c.slug}
                type="button"
                className="chip"
                aria-pressed={categoria === c.slug}
                onClick={() => setCategoria(c.slug)}
              >
                {c.name}
              </button>
            ))}
          </div>
        </section>

        <section className="acervo" id="acervo" aria-labelledby="tituloAcervo">
          <div className="acervo-topo">
            <h2 id="tituloAcervo">Acervo</h2>
            <p className="status" role="status" aria-live="polite">{status}</p>
          </div>

          {erro && (
            <div className="vazio">
              <p>{erro}</p>
              <button type="button" onClick={() => setTentativa((n) => n + 1)}>Tentar de novo</button>
            </div>
          )}

          {!erro && !carregando && livros.length === 0 && (
            <div className="vazio">
              <p>Nenhum livro encontrado no nosso acervo.</p>
              <button type="button" onClick={limparFiltros}>Limpar filtros</button>
            </div>
          )}

          {livros.length > 0 && (
            <div className="grade">
              {livros.map((livro) => (
                <CardLivro key={livro.slug} livro={livro} />
              ))}
            </div>
          )}
        </section>

        <section className="sobre" id="sobre" aria-labelledby="tituloSobre">
          <h2 id="tituloSobre">De onde vêm os livros</h2>
          <p>
            O Lanterna reúne clássicos em português de domínio público, com texto do Project Gutenberg. A ortografia é a
            da edição original, por isso algumas palavras aparecem escritas como antigamente.
          </p>
        </section>
      </main>

      <Rodape />
    </>
  );
}
