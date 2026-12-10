import { useState } from 'react';
import Alerta from '../ui/Alerta.jsx';
import Botao from '../ui/Botao.jsx';
import CampoTexto from '../ui/CampoTexto.jsx';
import { EscolherNota } from './Estrelas.jsx';

/**
 * Formulário de resenha, para criar ou editar. aoEnviar({ rating, title, text }) pode ser assíncrona:
 * se lançar erro, a mensagem aparece aqui. aoCancelar é opcional.
 */
export default function FormularioResenha({ inicial, aoEnviar, aoCancelar, textoBotao = 'Publicar resenha' }) {
  const [nota, setNota] = useState(inicial?.rating || 0);
  const [titulo, setTitulo] = useState(inicial?.title || '');
  const [texto, setTexto] = useState(inicial?.text || '');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento) {
    evento.preventDefault();
    setErro('');
    if (!nota) return setErro('Escolha uma nota de 1 a 5.');
    if (!texto.trim()) return setErro('Escreva sua resenha.');
    setEnviando(true);
    try {
      await aoEnviar({ rating: nota, title: titulo.trim(), text: texto.trim() });
    } catch (e) {
      setErro(e.message);
    }
    setEnviando(false);
  }

  return (
    <form onSubmit={enviar} noValidate className="form-resenha">
      <EscolherNota valor={nota} aoMudar={setNota} />
      <CampoTexto id="tituloResenha" rotulo="Título (opcional)" valor={titulo} aoMudar={setTitulo} maxLength={80} />
      <CampoTexto id="textoResenha" rotulo="Sua resenha" valor={texto} aoMudar={setTexto} multilinha rows={5} maxLength={2000} dica={`${texto.length}/2000`} />
      <Alerta>{erro}</Alerta>
      <div className="acoes-linha">
        <Botao tipo="submit" disabled={enviando}>{textoBotao}</Botao>
        {aoCancelar && <Botao variante="secundario" onClick={aoCancelar}>Cancelar</Botao>}
      </div>
    </form>
  );
}
