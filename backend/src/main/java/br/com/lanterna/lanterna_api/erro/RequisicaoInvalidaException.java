package br.com.lanterna.lanterna_api.erro;

/** Lançada quando um parâmetro da requisição é inválido (ex.: size=999). Vira resposta HTTP 400. */
public class RequisicaoInvalidaException extends RuntimeException {
    public RequisicaoInvalidaException(String mensagem) {
        super(mensagem);
    }
}
