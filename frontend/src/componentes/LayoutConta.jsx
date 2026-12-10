import Cenario from './Cenario.jsx';
import Topo from './Topo.jsx';

/** Moldura das telas de conta: fundo, cabeçalho e um cartão central. */
export default function LayoutConta({ titulo, subtitulo, largo = false, children }) {
  return (
    <>
      <Cenario />
      <Topo home={false} />
      <main className="pagina-conta">
        <section className={`cartao-conta${largo ? ' largo' : ''}`}>
          <h1>{titulo}</h1>
          {subtitulo && <p className="sub">{subtitulo}</p>}
          {children}
        </section>
      </main>
    </>
  );
}
