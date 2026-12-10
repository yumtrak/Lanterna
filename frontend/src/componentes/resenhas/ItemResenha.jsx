import Botao from '../ui/Botao.jsx';
import { Estrelas } from './Estrelas.jsx';

/** Uma resenha na lista. Se for da pessoa logada (minha), mostra Editar e Excluir. */
export default function ItemResenha({ resenha, minha = false, mostrarLivro = false, aoEditar, aoExcluir }) {
  return (
    <article className="resenha">
      <header>
        <Estrelas valor={resenha.rating} />
        {resenha.title && <strong>{resenha.title}</strong>}
      </header>
      <p className="resenha-texto">{resenha.text}</p>
      <small>
        {mostrarLivro ? `${resenha.bookTitle} · ` : ''}{resenha.authorName} · {new Date(resenha.createdAt).toLocaleDateString('pt-BR')}
      </small>
      {minha && (
        <div className="acoes-linha">
          <Botao variante="secundario" aria-label={`Editar minha resenha de ${resenha.bookTitle}`} onClick={aoEditar}>Editar</Botao>
          <Botao variante="perigo" aria-label={`Excluir minha resenha de ${resenha.bookTitle}`} onClick={aoExcluir}>Excluir</Botao>
        </div>
      )}
    </article>
  );
}
