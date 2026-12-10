import { useState } from 'react';

/** Campo de senha com botão "Mostrar/Ocultar". Sempre use junto de um id único. */
export default function CampoSenha({ id, rotulo, valor, aoMudar, autoComplete, dica }) {
  const [visivel, setVisivel] = useState(false);
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <div className="campo-senha">
        <input id={id} type={visivel ? 'text' : 'password'} value={valor} autoComplete={autoComplete} onChange={(e) => aoMudar(e.target.value)} />
        <button type="button" className="ver-senha" aria-pressed={visivel} aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'} onClick={() => setVisivel((v) => !v)}>
          {visivel ? 'Ocultar' : 'Mostrar'}
        </button>
      </div>
      {dica && <small>{dica}</small>}
    </div>
  );
}
