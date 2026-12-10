package br.com.lanterna.lanterna_api.conta.email;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

/** Envio real por SMTP (lanterna.email.modo=smtp). Configure MAIL_HOST, MAIL_PORT, MAIL_USER e MAIL_PASSWORD no .env. */
@Service
@ConditionalOnProperty(name = "lanterna.email.modo", havingValue = "smtp")
public class SmtpEmailService implements EmailService {

    private static final Logger log = LoggerFactory.getLogger(SmtpEmailService.class);

    private final JavaMailSender enviador;
    private final String remetente;

    public SmtpEmailService(JavaMailSender enviador, @Value("${lanterna.email.remetente:}") String remetente) {
        this.enviador = enviador;
        this.remetente = remetente;
        log.info("E-mail em modo SMTP: envio real pelo servidor configurado em MAIL_HOST (remetente configurado: {}).", remetente.isBlank() ? "não" : "sim");
    }

    @Override
    public void enviarRedefinicao(String destino, String nome, String link) {
        SimpleMailMessage mensagem = new SimpleMailMessage();
        if (!remetente.isBlank()) {
            mensagem.setFrom(remetente);
        }
        mensagem.setTo(destino);
        mensagem.setSubject("Lanterna: redefinir sua senha");
        mensagem.setText("Olá, " + nome + "!\n\n"
                + "Recebemos um pedido para redefinir a senha da sua conta no Lanterna.\n"
                + "Para escolher uma nova senha, abra o link abaixo (vale por 30 minutos e só pode ser usado uma vez):\n\n"
                + link + "\n\n"
                + "Se você não pediu isso, ignore este e-mail: sua senha continua a mesma.\n\n"
                + "Lanterna · livros que iluminam");
        enviador.send(mensagem);
        log.info("E-mail de redefinição de senha entregue ao servidor SMTP.");
    }

    @Override
    public void enviarBoasVindas(String destino, String nome) {
        SimpleMailMessage mensagem = new SimpleMailMessage();
        if (!remetente.isBlank()) mensagem.setFrom(remetente);
        mensagem.setTo(destino);
        mensagem.setSubject("Bem-vindo ao Lanterna!");
        mensagem.setText("Oi, " + nome + "!\n\n" +
                "Seja muito bem-vindo ao Lanterna 😊\n\n" +
                "Aqui você encontra clássicos da literatura brasileira em domínio público — Machado de Assis,\n" +
                "José de Alencar, Raul Pompeia e muitos outros — prontos para ler no celular, tablet ou computador.\n\n" +
                "O leitor é simples: ajuste a fonte, mude para o modo escuro, marque onde parou e organize\n" +
                "seus favoritos nas estantes.\n\n" +
                "Boa leitura!\n\n" +
                "Equipe Lanterna");
        enviador.send(mensagem);
        log.info("E-mail de boas-vindas entregue ao servidor SMTP.");
    }
}
