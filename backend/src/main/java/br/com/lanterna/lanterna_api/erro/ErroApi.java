package br.com.lanterna.lanterna_api.erro;

/** Formato único de erro devolvido pela API: sempre JSON, nunca stack trace. */
public record ErroApi(int status, String erro, String mensagem) {
}
