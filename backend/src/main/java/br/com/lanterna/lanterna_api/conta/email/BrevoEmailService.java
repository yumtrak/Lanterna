package br.com.lanterna.lanterna_api.conta.email;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import sendinblue.ApiClient;
import sendinblue.ApiException;
import sendinblue.Configuration;
import sendinblue.auth.ApiKeyAuth;
import sibApi.TransactionalEmailsApi;
import sibModel.SendSmtpEmail;
import sibModel.SendSmtpEmailSender;
import sibModel.SendSmtpEmailTo;

/**
 * Envio real via Brevo (Sendinblue) — API HTTP, não SMTP.
 * Ative com: lanterna.email.modo=brevo
 * Configure no .env: BREVO_API_KEY=sua_chave_aqui
 */
@Service
@ConditionalOnProperty(name = "lanterna.email.modo", havingValue = "brevo")
public class BrevoEmailService implements EmailService {

    private static final Logger log = LoggerFactory.getLogger(BrevoEmailService.class);

    private final TransactionalEmailsApi api;
    private final String remetenteNome;
    private final String remetenteEmail;

    public BrevoEmailService(
            @Value("${brevo.api-key:}") String apiKey,
            @Value("${lanterna.email.remetente:noreply@lanterna.local}") String remetenteEmail,
            @Value("${lanterna.email.remetente-nome:Lanterna}") String remetenteNome) {

        this.remetenteEmail = remetenteEmail;
        this.remetenteNome = remetenteNome;

        ApiClient defaultClient = Configuration.getDefaultApiClient();
        ApiKeyAuth apiKeyAuth = (ApiKeyAuth) defaultClient.getAuthentication("api-key");
        apiKeyAuth.setApiKey(apiKey);
        this.api = new TransactionalEmailsApi();

        log.info("E-mail em modo BREVO: envio via API HTTP (remetente: {} <{}>).", remetenteNome, remetenteEmail);
    }

    @Override
    public void enviarRedefinicao(String destino, String nome, String link) {
        SendSmtpEmail email = new SendSmtpEmail()
                .to(java.util.List.of(new SendSmtpEmailTo().email(destino).name(nome)))
                .sender(new SendSmtpEmailSender().name(remetenteNome).email(remetenteEmail))
                .subject("Lanterna: redefinir sua senha")
                .htmlContent(htmlRedefinicao(nome, link))
                .textContent(textoRedefinicao(nome, link));

        enviar(email, destino, "redefinição de senha");
    }

    @Override
    public void enviarBoasVindas(String destino, String nome) {
        SendSmtpEmail email = new SendSmtpEmail()
                .to(java.util.List.of(new SendSmtpEmailTo().email(destino).name(nome)))
                .sender(new SendSmtpEmailSender().name(remetenteNome).email(remetenteEmail))
                .subject("Bem-vindo ao Lanterna!")
                .htmlContent(htmlBoasVindas(nome))
                .textContent(textoBoasVindas(nome));

        enviar(email, destino, "boas-vindas");
    }

    private void enviar(SendSmtpEmail email, String destino, String tipo) {
        try {
            api.sendTransacEmail(email);
            log.info("E-mail de {} entregue à API Brevo para {}", tipo, destino);
        } catch (ApiException e) {
            String corpo = e.getResponseBody() != null ? e.getResponseBody() : "sem corpo";
            log.error("Falha ao enviar e-mail de {} para {}: HTTP {} - {}", tipo, destino, e.getCode(), corpo, e);
            throw new RuntimeException("Falha ao enviar e-mail via Brevo: " + e.getMessage(), e);
        }
    }

    private String htmlRedefinicao(String nome, String link) {
        return """
                <!DOCTYPE html>
                <html>
                <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
                    <h2 style="color: #2c3e50;">Olá, %s!</h2>
                    <p>Recebemos um pedido para redefinir a senha da sua conta no Lanterna.</p>
                    <p>Para escolher uma nova senha, clique no botão abaixo (vale por 30 minutos e só pode ser usado uma vez):</p>
                    <p style="text-align: center; margin: 30px 0;">
                        <a href="%s" style="background-color: #3498db; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">Redefinir senha</a>
                    </p>
                    <p>Ou copie e cole este link no navegador:</p>
                    <p style="word-break: break-all; color: #7f8c8d; font-size: 14px;">%s</p>
                    <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
                    <p style="color: #95a5a6; font-size: 12px;">Se você não pediu isso, ignore este e-mail: sua senha continua a mesma.</p>
                    <p style="color: #95a5a6; font-size: 12px;">Lanterna · livros que iluminam</p>
                </body>
                </html>
                """.formatted(nome, link, link);
    }

    private String textoRedefinicao(String nome, String link) {
        return """
                Olá, %s!

                Recebemos um pedido para redefinir a senha da sua conta no Lanterna.
                Para escolher uma nova senha, abra o link abaixo (vale por 30 minutos e só pode ser usado uma vez):

                %s

                Se você não pediu isso, ignore este e-mail: sua senha continua a mesma.

                Lanterna · livros que iluminam
                """.formatted(nome, link);
    }

    private String htmlBoasVindas(String nome) {
        return """
                <!DOCTYPE html>
                <html>
                <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
                    <h2 style="color: #2c3e50;">Oi, %s! 😊</h2>
                    <p>Seja muito bem-vindo ao Lanterna!</p>
                    <p>Aqui você encontra clássicos da literatura brasileira em domínio público — Machado de Assis, José de Alencar, Raul Pompeia e muitos outros — prontos para ler no celular, tablet ou computador.</p>
                    <p>O leitor é simples: ajuste a fonte, mude para o modo escuro, marque onde parou e organize seus favoritos nas estantes.</p>
                    <p style="text-align: center; margin: 30px 0;">
                        <a href="http://localhost:5173" style="background-color: #27ae60; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">Começar a ler</a>
                    </p>
                    <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
                    <p style="color: #95a5a6; font-size: 12px;">Boa leitura!</p>
                    <p style="color: #95a5a6; font-size: 12px;">Equipe Lanterna</p>
                </body>
                </html>
                """.formatted(nome);
    }

    private String textoBoasVindas(String nome) {
        return """
                Oi, %s!

                Seja muito bem-vindo ao Lanterna 😊

                Aqui você encontra clássicos da literatura brasileira em domínio público — Machado de Assis,
                José de Alencar, Raul Pompeia e muitos outros — prontos para ler no celular, tablet ou computador.

                O leitor é simples: ajuste a fonte, mude para o modo escuro, marque onde parou e organize
                seus favoritos nas estantes.

                Boa leitura!

                Equipe Lanterna
                """.formatted(nome);
    }
}