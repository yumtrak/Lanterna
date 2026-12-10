package br.com.lanterna.lanterna_api.resenha;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import br.com.lanterna.lanterna_api.catalogo.CatalogoService;
import br.com.lanterna.lanterna_api.erro.ConflitoException;
import br.com.lanterna.lanterna_api.erro.RecursoNaoEncontradoException;
import br.com.lanterna.lanterna_api.erro.RequisicaoInvalidaException;
import br.com.lanterna.lanterna_api.resenha.ResenhaDtos.ResenhaCriarRequest;
import br.com.lanterna.lanterna_api.resenha.ResenhaDtos.ResenhaEditarRequest;
import br.com.lanterna.lanterna_api.resenha.ResenhaDtos.ResenhaResponse;
import br.com.lanterna.lanterna_api.resenha.ResenhaDtos.ResenhasDoLivro;

/**
 * CRUD de resenhas: qualquer pessoa LÊ as resenhas de um livro; quem tem conta cria (uma por livro),
 * edita e exclui só as SUAS. Resenha de outra pessoa responde 404 em editar/excluir.
 */
@Service
public class ResenhaService {

    static final int MAX_LISTA = 50;
    private static final String SELECT = "SELECT r.id, b.slug, b.title AS book_title, r.rating, r.title, r.body, u.name, r.created_at, r.updated_at"
            + " FROM reviews r JOIN books b ON b.id = r.book_id JOIN users u ON u.id = r.user_id";

    private final JdbcTemplate jdbc;
    private final CatalogoService catalogo;

    public ResenhaService(JdbcTemplate jdbc, CatalogoService catalogo) {
        this.jdbc = jdbc;
        this.catalogo = catalogo;
    }

    // ---------- Read ----------

    /** Público: resenhas de um livro (as 50 mais novas) e a nota média. */
    public ResenhasDoLivro doLivro(String slug) {
        long livroId = catalogo.idDoLivro(slug);
        List<ResenhaResponse> itens = jdbc.query(SELECT + " WHERE r.book_id = ? ORDER BY r.created_at DESC, r.id DESC LIMIT " + MAX_LISTA,
                (rs, i) -> linha(rs), livroId);
        long total = jdbc.queryForObject("SELECT COUNT(*) FROM reviews WHERE book_id = ?", Long.class, livroId);
        Double media = jdbc.queryForObject("SELECT AVG(rating) FROM reviews WHERE book_id = ?", Double.class, livroId);
        Double arredondada = media == null ? null : Math.round(media * 10.0) / 10.0;
        return new ResenhasDoLivro(slug, total, arredondada, itens);
    }

    /** As resenhas da própria pessoa (todas, ou só de um livro). */
    public List<ResenhaResponse> minhas(long userId, String slugLivro) {
        String sql = SELECT + " WHERE r.user_id = ?";
        List<Object> params = new ArrayList<>();
        params.add(userId);
        if (slugLivro != null && !slugLivro.isBlank()) {
            sql += " AND b.slug = ?";
            params.add(slugLivro.trim());
        }
        return jdbc.query(sql + " ORDER BY r.updated_at DESC, r.id DESC", (rs, i) -> linha(rs), params.toArray());
    }

    // ---------- Create ----------

    public ResenhaResponse criar(long userId, ResenhaCriarRequest r) {
        exigir(r);
        if (r.bookSlug() == null || r.bookSlug().isBlank()) {
            throw new RequisicaoInvalidaException("Informe o livro da resenha.");
        }
        long livroId = catalogo.idDoLivro(r.bookSlug().trim());
        int nota = nota(r.rating());
        String titulo = titulo(r.title());
        String texto = texto(r.text());
        try {
            jdbc.update("INSERT INTO reviews (user_id, book_id, rating, title, body) VALUES (?, ?, ?, ?, ?)", userId, livroId, nota, titulo, texto);
        } catch (DuplicateKeyException e) {
            throw new ConflitoException("Você já escreveu uma resenha para este livro. Edite a que você já tem.");
        }
        long id = jdbc.query("SELECT id FROM reviews WHERE user_id = ? AND book_id = ?", (rs, i) -> rs.getLong(1), userId, livroId).get(0);
        return minha(userId, id);
    }

    // ---------- Update ----------

    public ResenhaResponse editar(long userId, long id, ResenhaEditarRequest r) {
        exigir(r);
        minha(userId, id); // 404 se não existir ou for de outra pessoa
        jdbc.update("UPDATE reviews SET rating = ?, title = ?, body = ? WHERE id = ? AND user_id = ?",
                nota(r.rating()), titulo(r.title()), texto(r.text()), id, userId);
        return minha(userId, id);
    }

    // ---------- Delete ----------

    public void excluir(long userId, long id) {
        minha(userId, id);
        jdbc.update("DELETE FROM reviews WHERE id = ? AND user_id = ?", id, userId);
    }

    // ---------- auxiliares ----------

    private static void exigir(Object corpo) {
        if (corpo == null) {
            throw new RequisicaoInvalidaException("Corpo da requisição ausente.");
        }
    }

    static int nota(Integer valor) {
        if (valor == null || valor < 1 || valor > 5) {
            throw new RequisicaoInvalidaException("A nota deve ser de 1 a 5.");
        }
        return valor;
    }

    static String titulo(String valor) {
        String t = valor == null ? "" : valor.trim();
        if (t.length() > 80) {
            throw new RequisicaoInvalidaException("O título pode ter no máximo 80 caracteres.");
        }
        return t.isEmpty() ? null : t;
    }

    static String texto(String valor) {
        String t = valor == null ? "" : valor.trim();
        if (t.isEmpty() || t.length() > 2000) {
            throw new RequisicaoInvalidaException("Escreva sua resenha (de 1 a 2000 caracteres).");
        }
        return t;
    }

    /** Só o primeiro nome aparece para os outros leitores. */
    static String primeiroNome(String nome) {
        String limpo = nome == null ? "" : nome.trim();
        int espaco = limpo.indexOf(' ');
        return espaco < 0 ? limpo : limpo.substring(0, espaco);
    }

    private ResenhaResponse minha(long userId, long id) {
        List<ResenhaResponse> achadas = jdbc.query(SELECT + " WHERE r.id = ? AND r.user_id = ?", (rs, i) -> linha(rs), id, userId);
        if (achadas.isEmpty()) {
            throw new RecursoNaoEncontradoException("Resenha não encontrada.");
        }
        return achadas.get(0);
    }

    private static ResenhaResponse linha(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new ResenhaResponse(rs.getLong("id"), rs.getString("slug"), rs.getString("book_title"), rs.getInt("rating"),
                rs.getString("title"), rs.getString("body"), primeiroNome(rs.getString("name")),
                rs.getObject("created_at", LocalDateTime.class), rs.getObject("updated_at", LocalDateTime.class));
    }
}
