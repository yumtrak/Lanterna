package br.com.lanterna.lanterna_api.resenha;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.com.lanterna.lanterna_api.conta.AuthInterceptor;
import br.com.lanterna.lanterna_api.resenha.ResenhaDtos.ResenhaCriarRequest;
import br.com.lanterna.lanterna_api.resenha.ResenhaDtos.ResenhaEditarRequest;
import br.com.lanterna.lanterna_api.resenha.ResenhaDtos.ResenhaResponse;
import br.com.lanterna.lanterna_api.resenha.ResenhaDtos.ResenhasDoLivro;

/** Ler as resenhas de um livro é público; criar, editar e excluir fica sob /api/me/** (exige login). */
@RestController
@RequestMapping("/api")
public class ResenhaController {

    private final ResenhaService resenhas;

    public ResenhaController(ResenhaService resenhas) {
        this.resenhas = resenhas;
    }

    @GetMapping("/books/{slug}/reviews")
    public ResenhasDoLivro doLivro(@PathVariable("slug") String slug) {
        return resenhas.doLivro(slug);
    }

    @GetMapping("/me/reviews")
    public List<ResenhaResponse> minhas(@RequestAttribute(name = AuthInterceptor.ATRIBUTO_USUARIO) long usuarioId,
                                        @RequestParam(name = "book", required = false) String book) {
        return resenhas.minhas(usuarioId, book);
    }

    @PostMapping("/me/reviews")
    @ResponseStatus(HttpStatus.CREATED)
    public ResenhaResponse criar(@RequestAttribute(name = AuthInterceptor.ATRIBUTO_USUARIO) long usuarioId,
                                 @RequestBody ResenhaCriarRequest corpo) {
        return resenhas.criar(usuarioId, corpo);
    }

    @PutMapping("/me/reviews/{id}")
    public ResenhaResponse editar(@RequestAttribute(name = AuthInterceptor.ATRIBUTO_USUARIO) long usuarioId,
                                  @PathVariable("id") long id, @RequestBody ResenhaEditarRequest corpo) {
        return resenhas.editar(usuarioId, id, corpo);
    }

    @DeleteMapping("/me/reviews/{id}")
    public ResponseEntity<Void> excluir(@RequestAttribute(name = AuthInterceptor.ATRIBUTO_USUARIO) long usuarioId,
                                        @PathVariable("id") long id) {
        resenhas.excluir(usuarioId, id);
        return ResponseEntity.noContent().build();
    }
}
