package br.com.lanterna.lanterna_api.erro;

/** Conflito com o que já existe (ex.: e-mail já cadastrado). Vira HTTP 409. */
public class ConflitoException extends RuntimeException {
    public ConflitoException(String mensagem) {
        super(mensagem);
    }
}
