package br.com.lanterna.lanterna_api.marcador;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import br.com.lanterna.lanterna_api.conta.ContaDtos.RegistroRequest;
import br.com.lanterna.lanterna_api.conta.ContaService;
import br.com.lanterna.lanterna_api.erro.RecursoNaoEncontradoException;
import br.com.lanterna.lanterna_api.erro.RequisicaoInvalidaException;
import br.com.lanterna.lanterna_api.marcador.MarcadorDtos.MarcadorCriarRequest;
import br.com.lanterna.lanterna_api.marcador.MarcadorDtos.MarcadorEditarRequest;

/** Integração com o MySQL real; usuários "teste-...@exemplo.com" são apagados no fim (marcadores em cascata). */
@SpringBootTest(properties = "lanterna.email.modo=console")
class MarcadorServiceTest {

    @Autowired MarcadorService marcadores;
    @Autowired ContaService contas;
    @Autowired JdbcTemplate jdbc;

    long a;
    long b;

    private long novoUsuario(String nome) {
        return contas.registrar(new RegistroRequest(nome, "teste-" + UUID.randomUUID() + "@exemplo.com", "senha1234", true)).user().id();
    }

    @BeforeEach
    void usuarios() {
        a = novoUsuario("Ana Teste");
        b = novoUsuario("Bia Teste");
    }

    @AfterEach
    void limpar() {
        jdbc.update("DELETE FROM users WHERE email LIKE 'teste-%@exemplo.com'");
    }

    private MarcadorCriarRequest novo(String slug, int capitulo, int posicao, String rotulo, String nota) {
        return new MarcadorCriarRequest(slug, capitulo, posicao, rotulo, nota);
    }

    @Test
    void criaComPosicaoRotuloENotaELista() {
        var m = marcadores.criar(a, novo("dom-casmurro", 3, 12345, "  Capitu  ", "Aqui ela olha pra ele"));
        assertEquals("dom-casmurro", m.bookSlug());
        assertEquals("Dom Casmurro", m.bookTitle());
        assertEquals(3, m.chapterIndex());
        assertEquals(12345, m.charOffset());
        assertEquals("Capitu", m.label());
        assertEquals("Aqui ela olha pra ele", m.note());
        assertEquals(1, marcadores.listar(a, null).size());
    }

    @Test
    void rotuloENotaSaoOpcionais() {
        var m = marcadores.criar(a, novo("iracema", 0, 0, null, "   "));
        assertNull(m.label());
        assertNull(m.note());
    }

    @Test
    void listaPorLivroEDoMaisNovoParaOMaisAntigo() {
        var primeiro = marcadores.criar(a, novo("iracema", 1, 100, "um", null));
        var segundo = marcadores.criar(a, novo("iracema", 2, 200, "dois", null));
        marcadores.criar(a, novo("dom-casmurro", 1, 300, "outro livro", null));
        var doLivro = marcadores.listar(a, "iracema");
        assertEquals(2, doLivro.size());
        assertEquals(segundo.id(), doLivro.get(0).id());
        assertEquals(primeiro.id(), doLivro.get(1).id());
        assertEquals(3, marcadores.listar(a, null).size());
    }

    @Test
    void editaRotuloENotaMasNaoAPosicao() {
        var m = marcadores.criar(a, novo("iracema", 4, 777, "velho", "nota velha"));
        var e = marcadores.editar(a, m.id(), new MarcadorEditarRequest("novo", "nota nova"));
        assertEquals("novo", e.label());
        assertEquals("nota nova", e.note());
        assertEquals(777, e.charOffset()); // a posição não muda
        assertEquals(4, e.chapterIndex());
        assertNull(marcadores.editar(a, m.id(), new MarcadorEditarRequest(null, "")).label()); // pode limpar
    }

    @Test
    void excluiMarcador() {
        var m = marcadores.criar(a, novo("iracema", 0, 10, "apagar", null));
        marcadores.excluir(a, m.id());
        assertEquals(0, marcadores.listar(a, null).size());
        assertThrows(RecursoNaoEncontradoException.class, () -> marcadores.excluir(a, m.id())); // já foi
    }

    @Test
    void validaEntradas() {
        assertThrows(RequisicaoInvalidaException.class, () -> marcadores.criar(a, null));
        assertThrows(RequisicaoInvalidaException.class, () -> marcadores.criar(a, novo(null, 0, 0, null, null)));
        assertThrows(RecursoNaoEncontradoException.class, () -> marcadores.criar(a, novo("livro-inexistente", 0, 0, null, null)));
        assertThrows(RequisicaoInvalidaException.class, () -> marcadores.criar(a, novo("iracema", -1, 0, null, null)));
        assertThrows(RequisicaoInvalidaException.class, () -> marcadores.criar(a, novo("iracema", 0, -5, null, null)));
        assertThrows(RequisicaoInvalidaException.class, () -> marcadores.criar(a, new MarcadorCriarRequest("iracema", null, 0, null, null)));
        assertThrows(RequisicaoInvalidaException.class, () -> marcadores.criar(a, novo("iracema", 0, 0, "x".repeat(81), null)));
        assertThrows(RequisicaoInvalidaException.class, () -> marcadores.criar(a, novo("iracema", 0, 0, null, "x".repeat(501))));
        var m = marcadores.criar(a, novo("iracema", 0, 0, "x".repeat(80), "y".repeat(500))); // nos limites: ok
        assertEquals(500, m.note().length());
    }

    @Test
    void usuarioNaoEnxergaNemMexeNoMarcadorDeOutro() {
        var daAna = marcadores.criar(a, novo("iracema", 2, 50, "segredo", "nota privada"));
        assertEquals(0, marcadores.listar(b, null).size());
        assertThrows(RecursoNaoEncontradoException.class, () -> marcadores.editar(b, daAna.id(), new MarcadorEditarRequest("x", "y")));
        assertThrows(RecursoNaoEncontradoException.class, () -> marcadores.excluir(b, daAna.id()));
        assertEquals("segredo", marcadores.listar(a, null).get(0).label()); // intacto
    }

    @Test
    void limiteDe200Marcadores() {
        for (int i = 0; i < 200; i++) {
            marcadores.criar(a, novo("iracema", 0, i, null, null));
        }
        assertThrows(RequisicaoInvalidaException.class, () -> marcadores.criar(a, novo("iracema", 0, 999, null, null)));
    }

    @Test
    void excluirAContaApagaOsMarcadores() {
        var m = marcadores.criar(a, novo("iracema", 0, 5, "some junto", null));
        jdbc.update("DELETE FROM users WHERE id = ?", a);
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM bookmarks WHERE id = ?", Integer.class, m.id()).intValue());
    }
}
