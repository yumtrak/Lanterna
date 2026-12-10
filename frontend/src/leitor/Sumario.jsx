import { useState } from 'react';

// Ignora acentos e maiúsculas na busca de capítulos.
const normalizar = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Busca + lista de capítulos. Usada no painel lateral (computador) e na gaveta (celular). */
export function ListaSumario({ capitulos, atual, total, nomeVisivel, aoEscolher }) {
  const [busca, setBusca] = useState('');
  const termo = normalizar(busca.trim());
  const visiveis = termo ? capitulos.filter((c) => normalizar(nomeVisivel(c)).includes(termo)) : capitulos;
  const semCapitulos = capitulos.length < 2;

  return (
    <>
      <label className="busca-sumario">
        <span className="so-leitor">Buscar capítulo</span>
        <input type="search" placeholder="Buscar capítulo…" autoComplete="off" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </label>
      {semCapitulos && <p className="sumario-vazio">Este texto não tem capítulos identificados.</p>}
      {!semCapitulos && visiveis.length === 0 && <p className="sumario-vazio">Nenhum capítulo corresponde à busca.</p>}
      {!semCapitulos && (
        <ol className="lista-sumario">
          {visiveis.map((c) => {
            const pct = Math.round((c.inicioChar / total) * 100);
            return (
              <li key={c.indice} className={`item-sumario${c.indice === atual ? ' atual' : ''}`}>
                <button type="button" aria-current={c.indice === atual ? 'true' : 'false'}
                  aria-label={`${nomeVisivel(c)}, início em aproximadamente ${pct}% da leitura`} onClick={() => aoEscolher(c.indice)}>
                  <span className="radio-capitulo" aria-hidden="true" />
                  <span className="texto-item-sumario"><strong>{nomeVisivel(c)}</strong><small>Início · {pct}%</small></span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}

/** Painel lateral do sumário (só aparece em telas largas; no celular o sumário abre na gaveta). */
export default function Sumario({ aberto, aoFechar, aoAbrirSobre, ...lista }) {
  return (
    <aside className={`painel-sumario${aberto ? ' aberto' : ''}`} id="painelSumario" aria-label="Sumário do livro">
      <div className="sumario-cabecalho">
        <h2><span aria-hidden="true">☷</span> Sumário</h2>
        <button type="button" className="fechar-painel" aria-label="Fechar sumário" onClick={aoFechar}>×</button>
      </div>
      <ListaSumario {...lista} />
      <button type="button" className="sobre-livro-link" onClick={aoAbrirSobre}>ⓘ Sobre o livro ›</button>
    </aside>
  );
}
