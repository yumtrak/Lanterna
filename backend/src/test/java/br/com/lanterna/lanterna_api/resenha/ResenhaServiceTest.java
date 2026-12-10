package br.com.lanterna.lanterna_api.resenha;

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
import br.com.lanterna.lanterna_api.erro.ConflitoException;
import br.com.lanterna.lanterna_api.erro.RecursoNaoEncontradoException;
import br.com.lanterna.lanterna_api.erro.RequisicaoInvalidaException;
import br.com.lanterna.lanterna_api.resenha.ResenhaDtos.ResenhaCriarRequest;
import br.com.lanterna.lanterna_api.resenha.ResenhaDtos.ResenhaEditarRequest;

/** Integração com o MySQL real; usuários "teste-...@exemplo.com" são apagados no fim (resenhas em cascata). */
@SpringBootTest(properties = "lanterna.email.modo=console")
class ResenhaServiceTest {

    @Autowired ResenhaService resenhas;
    @Autowired ContaService contas;
    @Autowired JdbcTemplate jdbc;

    long a;
    long b;

    private long novoUsuario(String nome) {
        return contas.registrar(new RegistroRequest(nome, "teste-" + UUID.randomUUID() + "@exemplo.com", "senha1234", true)).user().id();
    }

    private ResenhaCriarRequest nova(String slug, Integer nota, String titulo, String texto) {
        return new ResenhaCriarRequest(slug, nota, titulo, texto);
    }

    @BeforeEach
    void usuarios() {
        a = novoUsuario("Ana Maria Teste");
        b = novoUsuario("Bia Teste");
    }

    @AfterEach
    void limpar() {
        jdbc.update("DELETE FROM users WHERE email LIKE 'teste-%@exemplo.com'");
    }

    @Test
    void criaELeNaListaPublicaMostrandoSoOPrimeiroNome() {
        var r = resenhas.criar(a, nova("dom-casmurro", 5, "  Imperdível ", "  Capitu é um mistério.  "));
        assertEquals(5, r.rating());
        assertEquals("Imperdível", r.title());
        assertEquals("Capitu é um mistério.", r.text());
        assertEquals("Ana", r.authorName()); // só o primeiro nome
        var publica = resenhas.doLivro("dom-casmurro");
        assertEquals(1, publica.count());
        assertEquals(5.0, publica.average().doubleValue());
        assertEquals("Ana", publica.items().get(0).authorName());
    }

    @Test
    void livroSemResenhasTemMediaNula() {
        var vazia = resenhas.doLivro("iracema");
        assertEquals(0, vazia.count());
        assertNull(vazia.average());
        assertEquals(0, vazia.items().size());
    }

    @Test
    void mediaConsideraTodasAsNotas() {
        resenhas.criar(a, nova("iracema", 5, null, "Ótimo"));
        resenhas.criar(b, nova("iracema", 4, null, "Bom"));
        var publica = resenhas.doLivro("iracema");
        assertEquals(2, publica.count());
        assertEquals(4.5, publica.average().doubleValue());
    }

    @Test
    void umaResenhaPorLivroPorPessoa() {
        resenhas.criar(a, nova("iracema", 4, null, "Primeira"));
        assertThrows(ConflitoException.class, () -> resenhas.criar(a, nova("iracema", 2, null, "Segunda")));
        resenhas.criar(a, nova("dom-casmurro", 3, null, "Outro livro pode")); // outro livro: ok
    }

    @Test
    void validaNotaTituloETexto() {
        assertThrows(RequisicaoInvalidaException.class, () -> resenhas.criar(a, null));
        assertThrows(RequisicaoInvalidaException.class, () -> resenhas.criar(a, nova(null, 5, null, "x")));
        assertThrows(RecursoNaoEncontradoException.class, () -> resenhas.criar(a, nova("nao-existe", 5, null, "x")));
        assertThrows(RequisicaoInvalidaException.class, () -> resenhas.criar(a, nova("iracema", null, null, "x")));
        assertThrows(RequisicaoInvalidaException.class, () -> resenhas.criar(a, nova("iracema", 0, null, "x")));
        assertThrows(RequisicaoInvalidaException.class, () -> resenhas.criar(a, nova("iracema", 6, null, "x")));
        assertThrows(RequisicaoInvalidaException.class, () -> resenhas.criar(a, nova("iracema", 5, "t".repeat(81), "x")));
        assertThrows(RequisicaoInvalidaException.class, () -> resenhas.criar(a, nova("iracema", 5, null, "   ")));
        assertThrows(RequisicaoInvalidaException.class, () -> resenhas.criar(a, nova("iracema", 5, null, "x".repeat(2001))));
        assertEquals(2000, resenhas.criar(a, nova("iracema", 5, "t".repeat(80), "x".repeat(2000))).text().length()); // limites: ok
    }

    @Test
    void listaMinhasResenhasTodasOuDeUmLivro() {
        resenhas.criar(a, nova("iracema", 4, null, "um"));
        resenhas.criar(a, nova("dom-casmurro", 3, null, "dois"));
        resenhas.criar(b, nova("iracema", 5, null, "da Bia"));
        assertEquals(2, resenhas.minhas(a, null).size());
        assertEquals(1, resenhas.minhas(a, "iracema").size());
        assertEquals("um", resenhas.minhas(a, "iracema").get(0).text());
    }

    @Test
    void editaNotaTituloETexto() {
        var r = resenhas.criar(a, nova("iracema", 3, "velho", "texto velho"));
        var e = resenhas.editar(a, r.id(), new ResenhaEditarRequest(5, "novo", "texto novo"));
        assertEquals(5, e.rating());
        assertEquals("novo", e.title());
        assertEquals("texto novo", e.text());
        assertEquals(5.0, resenhas.doLivro("iracema").average().doubleValue()); // a média acompanha
        assertThrows(RequisicaoInvalidaException.class, () -> resenhas.editar(a, r.id(), new ResenhaEditarRequest(9, null, "x")));
    }

    @Test
    void excluiResenha() {
        var r = resenhas.criar(a, nova("iracema", 4, null, "apagar"));
        resenhas.excluir(a, r.id());
        assertEquals(0, resenhas.doLivro("iracema").count());
        assertThrows(RecursoNaoEncontradoException.class, () -> resenhas.excluir(a, r.id()));
        resenhas.criar(a, nova("iracema", 2, null, "pode escrever de novo depois de apagar"));
    }

    @Test
    void ninguemEditaNemApagaResenhaDeOutraPessoa() {
        var daAna = resenhas.criar(a, nova("iracema", 5, null, "da Ana"));
        assertThrows(RecursoNaoEncontradoException.class, () -> resenhas.editar(b, daAna.id(), new ResenhaEditarRequest(1, null, "vandalismo")));
        assertThrows(RecursoNaoEncontradoException.class, () -> resenhas.excluir(b, daAna.id()));
        assertEquals(0, resenhas.minhas(b, null).size());
        assertEquals("da Ana", resenhas.doLivro("iracema").items().get(0).text()); // intacta
    }

    @Test
    void excluirAContaApagaAsResenhas() {
        var r = resenhas.criar(a, nova("iracema", 4, null, "some junto"));
        jdbc.update("DELETE FROM users WHERE id = ?", a);
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM reviews WHERE id = ?", Integer.class, r.id()).intValue());
    }
}
