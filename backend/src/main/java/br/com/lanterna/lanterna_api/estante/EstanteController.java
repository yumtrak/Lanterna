package br.com.lanterna.lanterna_api.estante;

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
import br.com.lanterna.lanterna_api.estante.EstanteDtos.EstanteDetalhe;
import br.com.lanterna.lanterna_api.estante.EstanteDtos.EstanteRequest;
import br.com.lanterna.lanterna_api.estante.EstanteDtos.EstanteResponse;

/** CRUD de estantes. Fica sob /api/me/**, então o AuthInterceptor já exige login em todas as rotas. */
@RestController
@RequestMapping("/api/me/shelves")
public class EstanteController {

    private final EstanteService estantes;

    public EstanteController(EstanteService estantes) {
        this.estantes = estantes;
    }

    @GetMapping
    public List<EstanteResponse> listar(@RequestAttribute(name = AuthInterceptor.ATRIBUTO_USUARIO) long usuarioId,
                                        @RequestParam(name = "book", required = false) String book) {
        return estantes.listar(usuarioId, book);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EstanteResponse criar(@RequestAttribute(name = AuthInterceptor.ATRIBUTO_USUARIO) long usuarioId,
                                 @RequestBody EstanteRequest corpo) {
        return estantes.criar(usuarioId, corpo);
    }

    @GetMapping("/{id}")
    public EstanteDetalhe detalhe(@RequestAttribute(name = AuthInterceptor.ATRIBUTO_USUARIO) long usuarioId,
                                  @PathVariable("id") long id) {
        return estantes.detalhe(usuarioId, id);
    }

    @PutMapping("/{id}")
    public EstanteResponse atualizar(@RequestAttribute(name = AuthInterceptor.ATRIBUTO_USUARIO) long usuarioId,
                                     @PathVariable("id") long id, @RequestBody EstanteRequest corpo) {
        return estantes.atualizar(usuarioId, id, corpo);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@RequestAttribute(name = AuthInterceptor.ATRIBUTO_USUARIO) long usuarioId,
                                        @PathVariable("id") long id) {
        estantes.excluir(usuarioId, id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/books/{slug}")
    public ResponseEntity<Void> adicionarLivro(@RequestAttribute(name = AuthInterceptor.ATRIBUTO_USUARIO) long usuarioId,
                                               @PathVariable("id") long id, @PathVariable("slug") String slug) {
        estantes.adicionarLivro(usuarioId, id, slug);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}/books/{slug}")
    public ResponseEntity<Void> removerLivro(@RequestAttribute(name = AuthInterceptor.ATRIBUTO_USUARIO) long usuarioId,
                                             @PathVariable("id") long id, @PathVariable("slug") String slug) {
        estantes.removerLivro(usuarioId, id, slug);
        return ResponseEntity.noContent().build();
    }
}
