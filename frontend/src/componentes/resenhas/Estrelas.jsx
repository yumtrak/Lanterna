/** Nota em estrelas (somente leitura). valor pode ser decimal (média): arredonda para mostrar. */
export function Estrelas({ valor }) {
  const cheias = Math.round(valor || 0);
  return (
    <span className="estrelas" role="img" aria-label={valor ? `Nota ${valor} de 5` : 'Sem notas ainda'}>
      {'★'.repeat(cheias)}{'☆'.repeat(5 - cheias)}
    </span>
  );
}

/** Escolha da nota de 1 a 5 (botões de rádio acessíveis). */
export function EscolherNota({ valor, aoMudar }) {
  return (
    <fieldset className="escolher-nota">
      <legend>Nota</legend>
      {[1, 2, 3, 4, 5].map((n) => (
        <label key={n}>
          <input type="radio" name="nota" value={n} checked={valor === n} onChange={() => aoMudar(n)} />
          <span>{n} {n === 1 ? 'estrela' : 'estrelas'}</span>
        </label>
      ))}
    </fieldset>
  );
}
