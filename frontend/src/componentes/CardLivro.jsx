import { useState } from 'react';
import Capa from './Capa.jsx';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import AdicionarEstante from './AdicionarEstante.jsx';
import { nomesDosAutores } from '../utils.js';

// Card do modo lista. O título leva à página do livro (/livro/:slug); o botão "Ler" vai para leitor.html.
// Se o usuário estiver logado, mostra o botão "＋ Estante" para adicionar o livro a uma estante (abre modal).
export default function CardLivro({ livro }) {
  const { usuario } = useAuth();
  const [escolhendoEstante, setEscolhendoEstante] = useState(false);

  return (
    <article className="livro">
      <Capa livro={livro} />
      <div className="livro-info">
        <Link to={`/livro/${livro.slug}`} className="livro-titulo" aria-label={livro.title}>
          <h3>{livro.title}</h3>
        </Link>
        <p>{nomesDosAutores(livro.authors)}</p>
      </div>
      <div className="livro-acoes">
        <a className="ler" href={`/leitor.html?livro=${encodeURIComponent(livro.slug)}`} aria-label={`Ler ${livro.title}`}>
          Ler no Lanterna
        </a>
        {usuario && (
          <button
            type="button"
            className="estante"
            aria-label={`Adicionar ${livro.title} a uma estante`}
            onClick={() => setEscolhendoEstante(true)}
          >
            ＋ Estante
          </button>
        )}
      </div>
      {escolhendoEstante && <AdicionarEstante livro={livro} aoFechar={() => setEscolhendoEstante(false)} />}
    </article>
  );
}
