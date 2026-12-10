import { matizDoSlug, nomesDosAutores } from '../utils.js';

// Capa desenhada só com CSS (classes .capa* do style.css). A cor vem da variável --matiz.
export default function Capa({ livro }) {
  return (
    <div className="capa" style={{ '--matiz': matizDoSlug(livro.slug) }}>
      <span className="capa-titulo">{livro.title}</span>
      <span className="capa-autor">{nomesDosAutores(livro.authors)}</span>
    </div>
  );
}
