/** Aviso de erro (tipo="erro", lido logo por leitores de tela) ou de sucesso (tipo="ok"). Não renderiza nada sem texto. */
export default function Alerta({ tipo = 'erro', children }) {
  if (!children) return null;
  return tipo === 'erro' ? (
    <p className="aviso-erro" role="alert">{children}</p>
  ) : (
    <p className="aviso-ok" role="status">{children}</p>
  );
}
