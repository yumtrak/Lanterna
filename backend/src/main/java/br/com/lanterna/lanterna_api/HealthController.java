package br.com.lanterna.lanterna_api;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Endpoint de saúde: o frontend chama GET /api/health para saber se o backend está de pé.
 * @RestController = esta classe responde requisições HTTP e devolve JSON.
 */
@RestController
public class HealthController {

    @GetMapping("/api/health")
    public Map<String, String> health() {
        return Map.of("status", "ok");
    }
}
