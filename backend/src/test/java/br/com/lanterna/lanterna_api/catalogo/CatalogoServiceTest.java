package br.com.lanterna.lanterna_api.catalogo;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import br.com.lanterna.lanterna_api.catalogo.CatalogoDtos.LivroResumo;
import br.com.lanterna.lanterna_api.erro.RecursoNaoEncontradoException;
import br.com.lanterna.lanterna_api.erro.RequisicaoInvalidaException;

/**
 * Teste de integração: sobe o Spring e usa o MySQL REAL (o mesmo do .env), já com o catálogo carregado pelo Flyway.
 * Por isso exige o MySQL ligado e o .env configurado.
 */
@SpringBootTest
class CatalogoServiceTest {

    @Autowired
    CatalogoService service;

    private static List<String> slugs(List<LivroResumo> livros) {
        return livros.stream().map(LivroResumo::slug).toList();
    }

    @Test
    void listaOCatalogoCompleto() {
        var p = service.listarLivros(null, null, null, 50);
        assertTrue(p.totalItems() >= 8);
        assertEquals(p.totalItems(), p.items().size());
        assertTrue(slugs(p.items()).containsAll(List.of("dom-casmurro", "iracema", "o-guarani", "o-cortico")));
    }

    @Test
    void buscaIgnoraAcentoEMaiuscula() {
        var p = service.listarLivros("ESAU", null, null, null);
        assertEquals(List.of("esau-e-jaco"), slugs(p.items()));
    }

    @Test
    void buscaPeloNomeDoAutor() {
        var s = slugs(service.listarLivros("alencar", null, null, null).items());
        assertTrue(s.contains("iracema") && s.contains("o-guarani"));
        assertFalse(s.contains("dom-casmurro"));
    }

    @Test
    void filtraPorCategoria() {
        var s = slugs(service.listarLivros(null, "romantismo", null, 50).items());
        assertTrue(s.contains("iracema") && s.contains("o-guarani"));
        assertFalse(s.contains("dom-casmurro"));
    }

    @Test
    void paginaRespeitaOTamanho() {
        var p = service.listarLivros(null, null, 0, 3);
        assertEquals(3, p.items().size());
        assertEquals((int) Math.ceil(p.totalItems() / 3.0), p.totalPages());
    }

    @Test
    void curingasDoLikeNaoVazam() {
        assertEquals(0, service.listarLivros("%", null, null, null).totalItems());
    }

    @Test
    void detalheTrazAutorEDireitos() {
        var d = service.buscarLivro("o-guarani");
        assertEquals("67724,67725", d.gutenbergIds());
        assertEquals(1, d.authors().size());
        assertEquals("José de Alencar", d.authors().get(0).name());
        assertEquals("dominio-publico", d.rightsStatus());
    }

    @Test
    void conteudoDoGuaraniTemOsDoisVolumes() {
        var c = service.buscarConteudo("o-guarani");
        assertEquals("text", c.contentType());
        assertTrue(c.content().length() > 600_000);
        assertEquals(List.of("José de Alencar"), c.authors());
    }

    @Test
    void categoriasVemComContagem() {
        var cats = service.listarCategorias();
        assertTrue(cats.stream().anyMatch(c -> c.slug().equals("realismo") && c.totalLivros() >= 5));
    }

    @Test
    void livroInexistenteDa404() {
        assertThrows(RecursoNaoEncontradoException.class, () -> service.buscarLivro("nao-existe"));
        assertThrows(RecursoNaoEncontradoException.class, () -> service.buscarConteudo("nao-existe"));
    }

    @Test
    void parametrosInvalidosSaoRejeitados() {
        assertThrows(RequisicaoInvalidaException.class, () -> service.listarLivros(null, null, 0, 51));
        assertThrows(RequisicaoInvalidaException.class, () -> service.listarLivros(null, null, 0, 0));
        assertThrows(RequisicaoInvalidaException.class, () -> service.listarLivros(null, null, -1, 10));
    }
}
