import { useId } from 'react';

/** Bloco de conteúdo com título (h2), usado nas telas de conta, estantes, projeto etc. */
export default function Secao({ titulo, perigo = false, children }) {
  const id = useId();
  return (
    <section className={`secao-conta${perigo ? ' perigo' : ''}`} aria-labelledby={id}>
      <h2 id={id}>{titulo}</h2>
      {children}
    </section>
  );
}
