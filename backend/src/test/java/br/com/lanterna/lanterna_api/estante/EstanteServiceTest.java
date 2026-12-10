package br.com.lanterna.lanterna_api.estante;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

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
import br.com.lanterna.lanterna_api.estante.EstanteDtos.EstanteRequest;

/** Integração com o MySQL real. Cria usuários "teste-...@exemplo.com" e apaga todos no fim (as estantes caem em cascata). */
@SpringBootTest(properties = "lanterna.email.modo=console")
class EstanteServiceTest {

    @Autowired EstanteService estantes;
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

    @Test
    void criaELista() {
        var criada = estantes.criar(a, new EstanteRequest("  Favoritos  ", "Os que eu mais amo"));
        assertEquals("Favoritos", criada.name()); // espaços das pontas saem
        assertEquals("Os que eu mais amo", criada.description());
        assertEquals(0, criada.bookCount());
        var lista = estantes.listar(a, null);
        assertEquals(1, lista.size());
        assertEquals(criada.id(), lista.get(0).id());
    }

    @Test
    void descricaoVaziaViraNula() {
        assertNull(estantes.criar(a, new EstanteRequest("Sem descrição", "   ")).description());
    }

    @Test
    void validaNomeEDescricao() {
        assertThrows(RequisicaoInvalidaException.class, () -> estantes.criar(a, new EstanteRequest("   ", null)));
        assertThrows(RequisicaoInvalidaException.class, () -> estantes.criar(a, new EstanteRequest("x".repeat(61), null)));
        assertThrows(RequisicaoInvalidaException.class, () -> estantes.criar(a, new EstanteRequest("Ok", "x".repeat(201))));
        assertThrows(RequisicaoInvalidaException.class, () -> estantes.criar(a, null));
    }

    @Test
    void nomeRepetidoDoMesmoUsuarioDaConflitoMasOutroUsuarioPode() {
        estantes.criar(a, new EstanteRequest("Clássicos", null));
        assertThrows(ConflitoException.class, () -> estantes.criar(a, new EstanteRequest("classicos", null))); // sem diferenciar acento/maiúscula
        estantes.criar(b, new EstanteRequest("Clássicos", null)); // outra pessoa pode usar o mesmo nome
    }

    @Test
    void renomeiaEDetectaConflito() {
        var x = estantes.criar(a, new EstanteRequest("Para ler", null));
        var y = estantes.criar(a, new EstanteRequest("Lidos", null));
        var novo = estantes.atualizar(a, x.id(), new EstanteRequest("Quero ler", "Fila de leitura"));
        assertEquals("Quero ler", novo.name());
        assertEquals("Fila de leitura", novo.description());
        assertThrows(ConflitoException.class, () -> estantes.atualizar(a, y.id(), new EstanteRequest("Quero ler", null)));
    }

    @Test
    void adicionaLivroSemDuplicarEMostraNoDetalhe() {
        var e = estantes.criar(a, new EstanteRequest("Machado", null));
        estantes.adicionarLivro(a, e.id(), "dom-casmurro");
        estantes.adicionarLivro(a, e.id(), "dom-casmurro"); // repetir não duplica
        estantes.adicionarLivro(a, e.id(), "iracema");
        var d = estantes.detalhe(a, e.id());
        assertEquals(2, d.books().size());
        assertTrue(d.books().stream().anyMatch(l -> l.slug().equals("dom-casmurro") && !l.authors().isEmpty()));
        assertEquals(2, estantes.listar(a, null).get(0).bookCount());
    }

    @Test
    void listarComLivroMarcaEmQuaisEstantesEleEsta() {
        var com = estantes.criar(a, new EstanteRequest("Com", null));
        var sem = estantes.criar(a, new EstanteRequest("Sem", null));
        estantes.adicionarLivro(a, com.id(), "iracema");
        var lista = estantes.listar(a, "iracema");
        assertTrue(lista.stream().filter(x -> x.id() == com.id()).findFirst().get().containsBook());
        assertFalse(lista.stream().filter(x -> x.id() == sem.id()).findFirst().get().containsBook());
        assertThrows(RecursoNaoEncontradoException.class, () -> estantes.listar(a, "livro-inexistente"));
    }

    @Test
    void removeLivroDaEstante() {
        var e = estantes.criar(a, new EstanteRequest("Temporária", null));
        estantes.adicionarLivro(a, e.id(), "iracema");
        estantes.removerLivro(a, e.id(), "iracema");
        assertEquals(0, estantes.detalhe(a, e.id()).books().size());
        assertThrows(RecursoNaoEncontradoException.class, () -> estantes.adicionarLivro(a, e.id(), "nao-existe"));
    }

    @Test
    void excluirEstanteApagaOsVinculosMasNaoOsLivros() {
        var e = estantes.criar(a, new EstanteRequest("Apagar", null));
        estantes.adicionarLivro(a, e.id(), "iracema");
        estantes.excluir(a, e.id());
        assertEquals(0, estantes.listar(a, null).size());
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM shelf_books WHERE shelf_id = ?", Integer.class, e.id()).intValue());
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM books WHERE slug = 'iracema'", Integer.class).intValue()); // o livro continua no acervo
    }

    @Test
    void usuarioNaoEnxergaNemMexeNaEstanteDeOutro() {
        var daAna = estantes.criar(a, new EstanteRequest("Privada", null));
        assertEquals(0, estantes.listar(b, null).size());
        assertThrows(RecursoNaoEncontradoException.class, () -> estantes.detalhe(b, daAna.id()));
        assertThrows(RecursoNaoEncontradoException.class, () -> estantes.atualizar(b, daAna.id(), new EstanteRequest("Roubada", null)));
        assertThrows(RecursoNaoEncontradoException.class, () -> estantes.adicionarLivro(b, daAna.id(), "iracema"));
        assertThrows(RecursoNaoEncontradoException.class, () -> estantes.removerLivro(b, daAna.id(), "iracema"));
        assertThrows(RecursoNaoEncontradoException.class, () -> estantes.excluir(b, daAna.id()));
        assertEquals("Privada", estantes.detalhe(a, daAna.id()).name()); // continua intacta
    }

    @Test
    void limiteDe20Estantes() {
        for (int i = 1; i <= 20; i++) {
            estantes.criar(a, new EstanteRequest("Estante " + i, null));
        }
        assertThrows(RequisicaoInvalidaException.class, () -> estantes.criar(a, new EstanteRequest("Estante 21", null)));
    }

    @Test
    void excluirAContaApagaAsEstantes() {
        var e = estantes.criar(a, new EstanteRequest("Some junto", null));
        estantes.adicionarLivro(a, e.id(), "iracema");
        jdbc.update("DELETE FROM users WHERE id = ?", a);
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM shelves WHERE id = ?", Integer.class, e.id()).intValue());
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM shelf_books WHERE shelf_id = ?", Integer.class, e.id()).intValue());
    }
}
