package br.com.lanterna.lanterna_api.erro;

/** Lançada quando o livro (ou outro recurso) pedido não existe. Vira resposta HTTP 404. */
public class RecursoNaoEncontradoException extends RuntimeException {
    public RecursoNaoEncontradoException(String mensagem) {
        super(mensagem);
    }
}
