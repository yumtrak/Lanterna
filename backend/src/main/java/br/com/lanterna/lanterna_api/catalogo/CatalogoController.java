package br.com.lanterna.lanterna_api.catalogo;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import br.com.lanterna.lanterna_api.catalogo.CatalogoDtos.CategoriaComContagem;
import br.com.lanterna.lanterna_api.catalogo.CatalogoDtos.Conteudo;
import br.com.lanterna.lanterna_api.catalogo.CatalogoDtos.LivroDetalhe;
import br.com.lanterna.lanterna_api.catalogo.CatalogoDtos.LivroResumo;
import br.com.lanterna.lanterna_api.catalogo.CatalogoDtos.Pagina;

/**
 * Porta de entrada HTTP do catálogo (só leitura). O controller não tem regra: só recebe
 * os parâmetros e chama o service. Os livros são identificados pelo slug (ex.: "dom-casmurro"),
 * que é estável; o id numérico do banco pode mudar de uma máquina para outra.
 */
@RestController
@RequestMapping("/api")
public class CatalogoController {

    private final CatalogoService service;

    public CatalogoController(CatalogoService service) {
        this.service = service;
    }

    /** GET /api/books?search=esau&category=romantismo&page=0&size=12 */
    @GetMapping("/books")
    public Pagina<LivroResumo> listar(
            @RequestParam(name = "search", required = false) String search,
            @RequestParam(name = "category", required = false) String category,
            @RequestParam(name = "page", required = false) Integer page,
            @RequestParam(name = "size", required = false) Integer size) {
        return service.listarLivros(search, category, page, size);
    }

    @GetMapping("/books/{slug}")
    public LivroDetalhe detalhe(@PathVariable("slug") String slug) {
        return service.buscarLivro(slug);
    }

    @GetMapping("/books/{slug}/content")
    public Conteudo conteudo(@PathVariable("slug") String slug) {
        return service.buscarConteudo(slug);
    }

    @GetMapping("/categories")
    public List<CategoriaComContagem> categorias() {
        return service.listarCategorias();
    }
}
