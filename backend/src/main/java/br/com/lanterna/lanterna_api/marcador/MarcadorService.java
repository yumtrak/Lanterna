package br.com.lanterna.lanterna_api.marcador;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Service;

import br.com.lanterna.lanterna_api.catalogo.CatalogoService;
import br.com.lanterna.lanterna_api.erro.RecursoNaoEncontradoException;
import br.com.lanterna.lanterna_api.erro.RequisicaoInvalidaException;
import br.com.lanterna.lanterna_api.marcador.MarcadorDtos.MarcadorCriarRequest;
import br.com.lanterna.lanterna_api.marcador.MarcadorDtos.MarcadorEditarRequest;
import br.com.lanterna.lanterna_api.marcador.MarcadorDtos.MarcadorResponse;

/**
 * CRUD de marcadores com anotação: criar (posição no livro + rótulo + nota), listar, editar rótulo/nota e excluir.
 * Cada marcador é de um usuário; marcador de outra pessoa responde 404.
 */
@Service
public class MarcadorService {

    static final int MAX_MARCADORES = 200;
    private static final int MAX_POSICAO = 10_000_000;
    private static final String SELECT = "SELECT m.id, b.slug, b.title, m.chapter_index, m.char_offset, m.label, m.note, m.created_at, m.updated_at"
            + " FROM bookmarks m JOIN books b ON b.id = m.book_id";

    private final JdbcTemplate jdbc;
    private final CatalogoService catalogo;

    public MarcadorService(JdbcTemplate jdbc, CatalogoService catalogo) {
        this.jdbc = jdbc;
        this.catalogo = catalogo;
    }

    // ---------- Read ----------

    /** Marcadores do usuário, do mais novo para o mais antigo. Com slugLivro, só os desse livro. */
    public List<MarcadorResponse> listar(long userId, String slugLivro) {
        String sql = SELECT + " WHERE m.user_id = ?";
        List<Object> params = new ArrayList<>();
        params.add(userId);
        if (slugLivro != null && !slugLivro.isBlank()) {
            sql += " AND b.slug = ?";
            params.add(slugLivro.trim());
        }
        return jdbc.query(sql + " ORDER BY m.created_at DESC, m.id DESC", (rs, i) -> linha(rs), params.toArray());
    }

    // ---------- Create ----------

    public MarcadorResponse criar(long userId, MarcadorCriarRequest r) {
        exigir(r);
        if (r.bookSlug() == null || r.bookSlug().isBlank()) {
            throw new RequisicaoInvalidaException("Informe o livro do marcador.");
        }
        long livroId = catalogo.idDoLivro(r.bookSlug().trim()); // 404 se o livro não existe
        int capitulo = inteiro(r.chapterIndex(), "o capítulo");
        int posicao = inteiro(r.charOffset(), "a posição");
        String rotulo = texto(r.label(), 80, "O rótulo");
        String nota = texto(r.note(), 500, "A nota");
        Integer total = jdbc.queryForObject("SELECT COUNT(*) FROM bookmarks WHERE user_id = ?", Integer.class, userId);
        if (total != null && total >= MAX_MARCADORES) {
            throw new RequisicaoInvalidaException("Você já tem " + MAX_MARCADORES + " marcadores. Exclua alguns para criar outros.");
        }
        KeyHolder chave = new GeneratedKeyHolder(); // pega o id gerado pelo banco com segurança (mesma conexão)
        jdbc.update(conexao -> {
            PreparedStatement ps = conexao.prepareStatement(
                    "INSERT INTO bookmarks (user_id, book_id, chapter_index, char_offset, label, note) VALUES (?, ?, ?, ?, ?, ?)",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, userId);
            ps.setLong(2, livroId);
            ps.setInt(3, capitulo);
            ps.setInt(4, posicao);
            ps.setString(5, rotulo);
            ps.setString(6, nota);
            return ps;
        }, chave);
        return buscar(userId, chave.getKey().longValue());
    }

    // ---------- Update ----------

    public MarcadorResponse editar(long userId, long id, MarcadorEditarRequest r) {
        exigir(r);
        buscar(userId, id); // 404 se não for deste usuário
        jdbc.update("UPDATE bookmarks SET label = ?, note = ? WHERE id = ? AND user_id = ?",
                texto(r.label(), 80, "O rótulo"), texto(r.note(), 500, "A nota"), id, userId);
        return buscar(userId, id);
    }

    // ---------- Delete ----------

    public void excluir(long userId, long id) {
        buscar(userId, id);
        jdbc.update("DELETE FROM bookmarks WHERE id = ? AND user_id = ?", id, userId);
    }

    // ---------- auxiliares ----------

    private static void exigir(Object corpo) {
        if (corpo == null) {
            throw new RequisicaoInvalidaException("Corpo da requisição ausente.");
        }
    }

    private static int inteiro(Integer valor, String o) {
        if (valor == null || valor < 0 || valor > MAX_POSICAO) {
            throw new RequisicaoInvalidaException("Valor inválido para " + o + " do marcador.");
        }
        return valor;
    }

    /** Texto opcional: vazio vira nulo; acima do limite dá erro 400. */
    static String texto(String valor, int max, String quem) {
        String t = valor == null ? "" : valor.trim();
        if (t.length() > max) {
            throw new RequisicaoInvalidaException(quem + " pode ter no máximo " + max + " caracteres.");
        }
        return t.isEmpty() ? null : t;
    }

    private MarcadorResponse buscar(long userId, long id) {
        List<MarcadorResponse> achados = jdbc.query(SELECT + " WHERE m.id = ? AND m.user_id = ?", (rs, i) -> linha(rs), id, userId);
        if (achados.isEmpty()) {
            throw new RecursoNaoEncontradoException("Marcador não encontrado.");
        }
        return achados.get(0);
    }

    private static MarcadorResponse linha(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new MarcadorResponse(rs.getLong("id"), rs.getString("slug"), rs.getString("title"), rs.getInt("chapter_index"),
                rs.getInt("char_offset"), rs.getString("label"), rs.getString("note"),
                rs.getObject("created_at", LocalDateTime.class), rs.getObject("updated_at", LocalDateTime.class));
    }
}
