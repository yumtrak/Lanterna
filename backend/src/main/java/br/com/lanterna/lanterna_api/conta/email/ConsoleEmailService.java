package br.com.lanterna.lanterna_api.conta.email;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

/**
 * Modo padrão (lanterna.email.modo=console): NÃO envia e-mail; escreve o link no log do backend.
 * Serve para desenvolver e para quem clonar o projeto sem ter uma conta de e-mail configurada.
 * ATENÇÃO: o link do log redefine a senha. Use só em ambiente local.
 */
@Service
@ConditionalOnProperty(name = "lanterna.email.modo", havingValue = "console", matchIfMissing = true)
public class ConsoleEmailService implements EmailService {

    private static final Logger log = LoggerFactory.getLogger(ConsoleEmailService.class);
    private final Map<String, String> ultimosLinks = new ConcurrentHashMap<>();

    public ConsoleEmailService() {
        log.info("E-mail em modo CONSOLE: nada será enviado; o link de redefinição aparece neste log.");
    }

    @Override
    public void enviarRedefinicao(String destino, String nome, String link) {
        ultimosLinks.put(destino, link);
        log.info("[E-MAIL SIMULADO] Redefinição de senha para {}: {}", destino, link);
    }

    @Override
    public void enviarBoasVindas(String destino, String nome) {
        log.info("[E-MAIL SIMULADO] Boas-vindas para {}: Oi, {}! Seja muito bem-vindo ao Lanterna 😊", destino, nome);
    }

    /** Usado pelos testes para pegar o link "enviado". */
    public String ultimoLink(String destino) {
        return ultimosLinks.get(destino);
    }
}
