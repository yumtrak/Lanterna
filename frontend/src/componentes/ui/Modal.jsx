import { useEffect, useId } from 'react';

/** Janela sobre a página. Fecha com Esc, com clique no fundo ou chamando aoFechar. */
export default function Modal({ titulo, aoFechar, children }) {
  const idTitulo = useId();
  useEffect(() => {
    const aoTeclar = (e) => e.key === 'Escape' && aoFechar();
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [aoFechar]);

  return (
    <div className="dialogo-fundo" onClick={(e) => e.target === e.currentTarget && aoFechar()}>
      <section className="dialogo" role="dialog" aria-modal="true" aria-labelledby={idTitulo}>
        <h2 id={idTitulo}>{titulo}</h2>
        {children}
      </section>
    </div>
  );
}
