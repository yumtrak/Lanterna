package br.com.lanterna.lanterna_api.conta;

import java.time.LocalDateTime;

/** Corpos de entrada (…Request) e de saída (…Response) das rotas de conta. */
public final class ContaDtos {

    private ContaDtos() {
    }

    public record RegistroRequest(String name, String email, String password, Boolean adult) {
    }

    public record LoginRequest(String email, String password) {
    }

    public record EsqueciSenhaRequest(String email) {
    }

    public record RedefinirSenhaRequest(String token, String newPassword) {
    }

    public record AtualizarPerfilRequest(String name, String email) {
    }

    public record AlterarSenhaRequest(String currentPassword, String newPassword) {
    }

    public record ExcluirContaRequest(String password) {
    }

    public record UsuarioResponse(long id, String name, String email, LocalDateTime createdAt) {
    }

    /** O token só aparece aqui, uma vez. Guarde-o no navegador e envie em "Authorization: Bearer ...". */
    public record SessaoResponse(String token, UsuarioResponse user) {
    }
}
