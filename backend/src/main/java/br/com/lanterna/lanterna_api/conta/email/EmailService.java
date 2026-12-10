package br.com.lanterna.lanterna_api.conta.email;

/** Envio de e-mails: redefinição de senha e boas-vindas. Há duas implementações: console (padrão) e SMTP. */
public interface EmailService {
    void enviarRedefinicao(String destino, String nome, String link);
    void enviarBoasVindas(String destino, String nome);
}
