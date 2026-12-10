/** Campo de formulário com rótulo. multilinha=true vira <textarea>. Repassa maxLength, rows, type etc. */
export default function CampoTexto({ id, rotulo, valor, aoMudar, multilinha = false, dica, ...resto }) {
  const Entrada = multilinha ? 'textarea' : 'input';
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <Entrada id={id} value={valor} onChange={(e) => aoMudar(e.target.value)} {...resto} />
      {dica && <small>{dica}</small>}
    </div>
  );
}
