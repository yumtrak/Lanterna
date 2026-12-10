const CLASSES = { principal: 'botao-principal', secundario: 'botao-secundario', perigo: 'botao-perigo', estante: 'botao-estante' };

/** Botão padrão do site. variante: principal | secundario | perigo | estante. Aceita qualquer atributo de <button>. */
export default function Botao({ variante = 'principal', tipo = 'button', children, ...resto }) {
  return (
    <button type={tipo} className={CLASSES[variante]} {...resto}>
      {children}
    </button>
  );
}
