package br.com.lanterna.lanterna_api.marcador;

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
import br.com.lanterna.lanterna_api.marcador.MarcadorDtos.MarcadorCriarRequest;
import br.com.lanterna.lanterna_api.marcador.MarcadorDtos.MarcadorEditarRequest;
import br.com.lanterna.lanterna_api.marcador.MarcadorDtos.MarcadorResponse;

/** CRUD de marcadores. Sob /api/me/**: o AuthInterceptor exige login. */
@RestController
@RequestMapping("/api/me/bookmarks")
public class MarcadorController {

    private final MarcadorService marcadores;

    public MarcadorController(MarcadorService marcadores) {
        this.marcadores = marcadores;
    }

    @GetMapping
    public List<MarcadorResponse> listar(@RequestAttribute(name = AuthInterceptor.ATRIBUTO_USUARIO) long usuarioId,
                                         @RequestParam(name = "book", required = false) String book) {
        return marcadores.listar(usuarioId, book);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MarcadorResponse criar(@RequestAttribute(name = AuthInterceptor.ATRIBUTO_USUARIO) long usuarioId,
                                  @RequestBody MarcadorCriarRequest corpo) {
        return marcadores.criar(usuarioId, corpo);
    }

    @PutMapping("/{id}")
    public MarcadorResponse editar(@RequestAttribute(name = AuthInterceptor.ATRIBUTO_USUARIO) long usuarioId,
                                   @PathVariable("id") long id, @RequestBody MarcadorEditarRequest corpo) {
        return marcadores.editar(usuarioId, id, corpo);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@RequestAttribute(name = AuthInterceptor.ATRIBUTO_USUARIO) long usuarioId,
                                        @PathVariable("id") long id) {
        marcadores.excluir(usuarioId, id);
        return ResponseEntity.noContent().build();
    }
}
