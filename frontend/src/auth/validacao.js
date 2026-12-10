// Cada função devolve '' se está tudo certo, ou a mensagem de erro. O backend repete estas regras.
export function validarNome(valor) {
  const n = (valor || '').trim();
  return n.length >= 2 && n.length <= 80 ? '' : 'Informe seu nome (de 2 a 80 caracteres).';
}
export function validarEmail(valor) {
  const e = (valor || '').trim();
  return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) ? '' : 'Informe um e-mail válido.';
}
export function validarSenha(senha) {
  const s = senha || '';
  if (s.length < 8) return 'A senha precisa ter pelo menos 8 caracteres.';
  if (new TextEncoder().encode(s).length > 72) return 'A senha é longa demais (máximo de 72 bytes, cerca de 72 caracteres).';
  if (!/\p{L}/u.test(s) || !/\p{N}/u.test(s)) return 'Use letras e números na senha.';
  return '';
}
