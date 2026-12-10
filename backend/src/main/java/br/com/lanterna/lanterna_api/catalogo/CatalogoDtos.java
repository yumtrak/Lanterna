package br.com.lanterna.lanterna_api.catalogo;

import java.util.List;

/**
 * DTOs = "caixinhas de dados" que viram JSON na resposta da API.
 * Um record do Java já traz construtor e getters prontos.
 */
public final class CatalogoDtos {

    private CatalogoDtos() {
    }

    public record AutorResumo(String slug, String name) {
    }

    public record AutorDetalhe(String slug, String name, Integer birthYear, Integer deathYear,
                               String birthplace, String bio, String wikipediaUrl) {
    }

    public record CategoriaResumo(String slug, String name) {
    }

    public record CategoriaComContagem(String slug, String name, long totalLivros) {
    }

    public record LivroResumo(String slug, String title, Integer publicationYear,
                              List<AutorResumo> authors, List<CategoriaResumo> categories) {
    }

    public record LivroDetalhe(String slug, String title, Integer publicationYear, String gutenbergIds,
                               String source, String sourceUrl, String rightsStatus, String rightsNotes,
                               String quote, String sinopse, List<AutorDetalhe> authors, List<CategoriaResumo> categories) {
    }

    /** Mesmo formato do /content do projeto antigo: id/slug, title, authors, content, contentType, licenca, source. */
    public record Conteudo(String slug, String title, List<String> authors, String content,
                           String contentType, String licenca, String source) {
    }

    public record Pagina<T>(List<T> items, int page, int size, long totalItems, int totalPages) {
    }
}
