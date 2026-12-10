package br.com.lanterna.lanterna_api.erro;

/** Login inválido ou sessão ausente/expirada. Vira HTTP 401. */
public class NaoAutenticadoException extends RuntimeException {
    public NaoAutenticadoException(String mensagem) {
        super(mensagem);
    }
}
