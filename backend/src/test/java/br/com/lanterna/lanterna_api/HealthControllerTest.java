package br.com.lanterna.lanterna_api;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

/** Teste simples (sem subir o Spring): confere a resposta do /api/health. */
class HealthControllerTest {

    @Test
    void healthDevolveStatusOk() {
        assertEquals("ok", new HealthController().health().get("status"));
    }
}
