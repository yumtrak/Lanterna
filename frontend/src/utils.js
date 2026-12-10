/**
 * Cada capa tem uma cor (matiz, de 0 a 359 graus no círculo de cores) que vem do slug do livro.
 * Assim a mesma obra tem sempre a mesma cor, sem precisar guardar isso no banco.
 */
export function matizDoSlug(slug) {
  let soma = 0;
  for (const letra of slug) soma = (soma * 31 + letra.charCodeAt(0)) % 360;
  return soma;
}

/** "Machado de Assis, Outro Autor" */
export function nomesDosAutores(autores) {
  return autores.map((a) => a.name).join(', ');
}
