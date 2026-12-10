package br.com.lanterna.lanterna_api.estante;

import java.time.LocalDateTime;
import java.util.List;

import br.com.lanterna.lanterna_api.catalogo.CatalogoDtos.LivroResumo;

public final class EstanteDtos {

    private EstanteDtos() {
    }

    public record EstanteRequest(String name, String description) {
    }

    /** containsBook só tem sentido quando a lista é pedida com ?book=slug (senão vem false). */
    public record EstanteResponse(long id, String name, String description, int bookCount, boolean containsBook,
                                  LocalDateTime createdAt) {
    }

    public record EstanteDetalhe(long id, String name, String description, LocalDateTime createdAt, List<LivroResumo> books) {
    }
}
