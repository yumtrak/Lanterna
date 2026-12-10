package br.com.lanterna.lanterna_api.conta;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.com.lanterna.lanterna_api.conta.ContaDtos.EsqueciSenhaRequest;
import br.com.lanterna.lanterna_api.conta.ContaDtos.LoginRequest;
import br.com.lanterna.lanterna_api.conta.ContaDtos.RedefinirSenhaRequest;
import br.com.lanterna.lanterna_api.conta.ContaDtos.RegistroRequest;
import br.com.lanterna.lanterna_api.conta.ContaDtos.SessaoResponse;

/** Rotas públicas de entrada (cadastro, login, esqueci/redefinir senha) e o logout. */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final ContaService conta;

    public AuthController(ContaService conta) {
        this.conta = conta;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public SessaoResponse registrar(@RequestBody RegistroRequest corpo) {
        return conta.registrar(corpo);
    }

    @PostMapping("/login")
    public SessaoResponse entrar(@RequestBody LoginRequest corpo) {
        return conta.entrar(corpo);
    }

    @PostMapping("/logout")
    public Map<String, String> sair(@RequestAttribute(name = AuthInterceptor.ATRIBUTO_TOKEN_HASH) String tokenHash) {
        conta.sair(tokenHash);
        return Map.of("mensagem", "Você saiu da sua conta.");
    }

    @PostMapping("/forgot-password")
    public Map<String, String> esqueciSenha(@RequestBody EsqueciSenhaRequest corpo) {
        conta.esqueciSenha(corpo);
        // Mesma resposta exista a conta ou não.
        return Map.of("mensagem", "Se existir uma conta com este e-mail, enviamos um link para redefinir a senha. Ele vale por 30 minutos.");
    }

    @PostMapping("/reset-password")
    public Map<String, String> redefinirSenha(@RequestBody RedefinirSenhaRequest corpo) {
        conta.redefinirSenha(corpo);
        return Map.of("mensagem", "Senha alterada. Entre com a nova senha.");
    }
}
