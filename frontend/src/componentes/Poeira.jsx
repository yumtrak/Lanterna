import { useMemo } from 'react';

// Pontinhos de luz flutuando no feixe do topo (animados pelo CSS, classe .poeira span).
export default function Poeira({ quantidade = 18 }) {
  // useMemo: sorteia as posições uma vez só, para não "pular" a cada redesenho.
  const graos = useMemo(
    () =>
      Array.from({ length: quantidade }, () => {
        const tamanho = 2 + Math.random() * 3;
        return {
          width: tamanho,
          height: tamanho,
          left: `${35 + Math.random() * 30}%`,
          top: `${15 + Math.random() * 65}%`,
          animationDuration: `${9 + Math.random() * 10}s`,
          animationDelay: `${-Math.random() * 15}s`,
        };
      }),
    [quantidade]
  );
  return (
    <div className="poeira" aria-hidden="true">
      {graos.map((estilo, i) => (
        <span key={i} style={estilo} />
      ))}
    </div>
  );
}
