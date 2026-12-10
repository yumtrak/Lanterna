package br.com.lanterna.lanterna_api.resenha;

import java.time.LocalDateTime;
import java.util.List;

public final class ResenhaDtos {

    private ResenhaDtos() {
    }

    public record ResenhaCriarRequest(String bookSlug, Integer rating, String title, String text) {
    }

    public record ResenhaEditarRequest(Integer rating, String title, String text) {
    }

    /** authorName é só o PRIMEIRO nome de quem escreveu (privacidade). */
    public record ResenhaResponse(long id, String bookSlug, String bookTitle, int rating, String title, String text,
                                  String authorName, LocalDateTime createdAt, LocalDateTime updatedAt) {
    }

    /** average é null quando ainda não há resenhas. */
    public record ResenhasDoLivro(String bookSlug, long count, Double average, List<ResenhaResponse> items) {
    }
}
