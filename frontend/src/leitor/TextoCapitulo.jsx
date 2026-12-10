import { memo } from 'react';
import { limparBloco } from './capitulos.js';

// Trechos entre _sublinhados_ viram itálico (convenção dos textos do Gutenberg). Sempre como texto: nunca HTML.
function comItalico(texto) {
  const partes = [];
  const regex = /_([^_\n]+)_/g;
  let anterior = 0;
  let achado;
  while ((achado = regex.exec(texto))) {
    if (achado.index > anterior) partes.push(texto.slice(anterior, achado.index));
    partes.push(<em key={achado.index}>{achado[1]}</em>);
    anterior = regex.lastIndex;
  }
  if (anterior < texto.length) partes.push(texto.slice(anterior));
  return partes;
}

/**
 * Um capítulo: rótulo, título, ornamento e parágrafos. Cada elemento leva data-inicio (posição no texto),
 * que serve para salvar e restaurar a posição de leitura. memo: só redesenha quando o capítulo muda.
 */
const TextoCapitulo = memo(function TextoCapitulo({ capitulo, blocos, numero }) {
  let primeiraProsa = true;
  const corpo = [];
  for (const bloco of blocos) {
    if (capitulo.temCabecalho && bloco.inicioChar === capitulo.inicioChar) continue; // o cabeçalho já virou rótulo/título
    const limpo = limparBloco(bloco.texto);
    if (limpo.tipo === 'separador') {
      corpo.push(<p key={bloco.inicioChar} className="separador-cena" aria-label="Separação de cena">✦</p>);
      continue;
    }
    if (limpo.tipo === 'legenda') {
      corpo.push(<p key={bloco.inicioChar} className="legenda-ilustracao" data-inicio={bloco.inicioChar}>{limpo.texto}</p>);
      continue;
    }
    const linhas = bloco.texto.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const verso = linhas.length >= 3 && bloco.mediaCaracteres < 48; // poema: mantém as quebras de linha
    const classes = [];
    if (primeiraProsa && !verso) classes.push('primeiro-paragrafo');
    if (verso) classes.push('verso');
    corpo.push(
      <p key={bloco.inicioChar} data-inicio={bloco.inicioChar} className={classes.join(' ') || undefined}>
        {verso
          ? linhas.flatMap((linha, i) => (i ? [<br key={`b${i}`} />, ...comItalico(linha)] : comItalico(linha)))
          : comItalico(linhas.join(' '))}
      </p>
    );
    if (!verso) primeiraProsa = false;
  }

  return (
    <article className="texto-capitulo" id="textoCapitulo" lang="pt-BR">
      <p className="rotulo-capitulo" data-inicio={capitulo.inicioChar}>{capitulo.rotulo || `CAPÍTULO ${numero + 1}`}</p>
      {capitulo.titulo && <h2 className="titulo-capitulo" data-inicio={capitulo.inicioChar}>{capitulo.titulo}</h2>}
      <p className="ornamento" aria-hidden="true" data-inicio={capitulo.inicioChar}>— ✦ —</p>
      {corpo}
    </article>
  );
});

export default TextoCapitulo;
