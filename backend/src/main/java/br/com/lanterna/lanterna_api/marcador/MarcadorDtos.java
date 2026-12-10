package br.com.lanterna.lanterna_api.marcador;

import java.time.LocalDateTime;

public final class MarcadorDtos {

    private MarcadorDtos() {
    }

    public record MarcadorCriarRequest(String bookSlug, Integer chapterIndex, Integer charOffset, String label, String note) {
    }

    /** Só rótulo e nota podem mudar; a posição do marcador é fixa (para mudar a posição, crie outro). */
    public record MarcadorEditarRequest(String label, String note) {
    }

    public record MarcadorResponse(long id, String bookSlug, String bookTitle, int chapterIndex, int charOffset,
                                   String label, String note, LocalDateTime createdAt, LocalDateTime updatedAt) {
    }
}
