package br.com.lanterna.lanterna_api.conta;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import br.com.lanterna.lanterna_api.conta.ContaDtos.AlterarSenhaRequest;
import br.com.lanterna.lanterna_api.conta.ContaDtos.AtualizarPerfilRequest;
import br.com.lanterna.lanterna_api.conta.ContaDtos.ExcluirContaRequest;
import br.com.lanterna.lanterna_api.conta.ContaDtos.UsuarioResponse;

/** CRUD da própria conta. Todas as rotas passam pelo AuthInterceptor (exigem login). */
@RestController
@RequestMapping("/api/me")
public class ContaController {

    private final ContaService conta;

    public ContaController(ContaService conta) {
        this.conta = conta;
    }

    @GetMapping
    public UsuarioResponse perfil(@RequestAttribute(name = AuthInterceptor.ATRIBUTO_USUARIO) long usuarioId) {
        return conta.perfil(usuarioId);
    }

    @PutMapping
    public UsuarioResponse atualizar(@RequestAttribute(name = AuthInterceptor.ATRIBUTO_USUARIO) long usuarioId,
                                     @RequestBody AtualizarPerfilRequest corpo) {
        return conta.atualizarPerfil(usuarioId, corpo);
    }

    @PutMapping("/password")
    public ResponseEntity<Void> alterarSenha(@RequestAttribute(name = AuthInterceptor.ATRIBUTO_USUARIO) long usuarioId,
                                             @RequestAttribute(name = AuthInterceptor.ATRIBUTO_TOKEN_HASH) String tokenHash,
                                             @RequestBody AlterarSenhaRequest corpo) {
        conta.alterarSenha(usuarioId, tokenHash, corpo);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping
    public ResponseEntity<Void> excluir(@RequestAttribute(name = AuthInterceptor.ATRIBUTO_USUARIO) long usuarioId,
                                        @RequestBody ExcluirContaRequest corpo) {
        conta.excluirConta(usuarioId, corpo);
        return ResponseEntity.noContent().build();
    }
}
