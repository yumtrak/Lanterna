package br.com.lanterna.lanterna_api.estante;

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
import br.com.lanterna.lanterna_api.estante.EstanteDtos.EstanteDetalhe;
import br.com.lanterna.lanterna_api.estante.EstanteDtos.EstanteRequest;
import br.com.lanterna.lanterna_api.estante.EstanteDtos.EstanteResponse;

/**
 * CRUD de estantes de leitura ("Minhas estantes"): criar, listar, ver, renomear e excluir estantes,
 * e adicionar/tirar livros delas. Toda estante pertence a um usuário: todas as consultas filtram por user_id,
 * e estante de outra pessoa responde 404 (como se não existisse) para não revelar que ela existe.
 */
@Service
public class EstanteService {

    static final int MAX_ESTANTES = 20;
    static final int MAX_LIVROS_POR_ESTANTE = 200;

    private final JdbcTemplate jdbc;
    private final CatalogoService catalogo;

    public EstanteService(JdbcTemplate jdbc, CatalogoService catalogo) {
        this.jdbc = jdbc;
        this.catalogo = catalogo;
    }

    // ---------- Read: lista ----------

    /** Lista as estantes do usuário. Com slugLivro, marca em quais delas esse livro já está (containsBook). */
    public List<EstanteResponse> listar(long userId, String slugLivro) {
        Long livroId = slugLivro == null || slugLivro.isBlank() ? null : catalogo.idDoLivro(slugLivro.trim());
        String sql = "SELECT s.id, s.name, s.description, s.created_at,"
                + " (SELECT COUNT(*) FROM shelf_books sb WHERE sb.shelf_id = s.id) AS total,"
                + (livroId != null
                        ? " EXISTS (SELECT 1 FROM shelf_books sb2 WHERE sb2.shelf_id = s.id AND sb2.book_id = ?) AS tem"
                        : " 0 AS tem")
                + " FROM shelves s WHERE s.user_id = ? ORDER BY s.name";
        List<Object> params = new ArrayList<>();
        if (livroId != null) {
            params.add(livroId);
        }
        params.add(userId);
        return jdbc.query(sql, (rs, i) -> new EstanteResponse(rs.getLong("id"), rs.getString("name"), rs.getString("description"),
                rs.getInt("total"), rs.getBoolean("tem"), rs.getObject("created_at", LocalDateTime.class)), params.toArray());
    }

    // ---------- Create ----------

    public EstanteResponse criar(long userId, EstanteRequest r) {
        exigir(r);
        String nome = nome(r.name());
        String descricao = descricao(r.description());
        Integer total = jdbc.queryForObject("SELECT COUNT(*) FROM shelves WHERE user_id = ?", Integer.class, userId);
        if (total != null && total >= MAX_ESTANTES) {
            throw new RequisicaoInvalidaException("Você já tem " + MAX_ESTANTES + " estantes. Exclua uma para criar outra.");
        }
        try {
            jdbc.update("INSERT INTO shelves (user_id, name, description) VALUES (?, ?, ?)", userId, nome, descricao);
        } catch (DuplicateKeyException e) {
            throw new ConflitoException("Você já tem uma estante com este nome.");
        }
        long id = jdbc.query("SELECT id FROM shelves WHERE user_id = ? AND name = ?", (rs, i) -> rs.getLong(1), userId, nome).get(0);
        return resposta(userId, id);
    }

    // ---------- Read: uma estante com seus livros ----------

    public EstanteDetalhe detalhe(long userId, long id) {
        EstanteResponse e = resposta(userId, id);
        List<Long> ids = jdbc.query("SELECT book_id FROM shelf_books WHERE shelf_id = ? ORDER BY added_at DESC, book_id",
                (rs, i) -> rs.getLong(1), id);
        return new EstanteDetalhe(e.id(), e.name(), e.description(), e.createdAt(), catalogo.resumosDosLivros(ids));
    }

    // ---------- Update ----------

    public EstanteResponse atualizar(long userId, long id, EstanteRequest r) {
        exigir(r);
        exigirEstante(userId, id);
        String nome = nome(r.name());
        String descricao = descricao(r.description());
        try {
            jdbc.update("UPDATE shelves SET name = ?, description = ? WHERE id = ? AND user_id = ?", nome, descricao, id, userId);
        } catch (DuplicateKeyException e) {
            throw new ConflitoException("Você já tem uma estante com este nome.");
        }
        return resposta(userId, id);
    }

    public void adicionarLivro(long userId, long id, String slug) {
        exigirEstante(userId, id);
        long livroId = catalogo.idDoLivro(slug);
        Integer total = jdbc.queryForObject("SELECT COUNT(*) FROM shelf_books WHERE shelf_id = ?", Integer.class, id);
        if (total != null && total >= MAX_LIVROS_POR_ESTANTE) {
            throw new RequisicaoInvalidaException("Esta estante já tem " + MAX_LIVROS_POR_ESTANTE + " livros.");
        }
        jdbc.update("INSERT IGNORE INTO shelf_books (shelf_id, book_id) VALUES (?, ?)", id, livroId); // repetir não duplica
    }

    public void removerLivro(long userId, long id, String slug) {
        exigirEstante(userId, id);
        jdbc.update("DELETE FROM shelf_books WHERE shelf_id = ? AND book_id = ?", id, catalogo.idDoLivro(slug));
    }

    // ---------- Delete ----------

    public void excluir(long userId, long id) {
        exigirEstante(userId, id);
        jdbc.update("DELETE FROM shelves WHERE id = ? AND user_id = ?", id, userId); // os vínculos caem em cascata
    }

    // ---------- auxiliares ----------

    private static void exigir(Object corpo) {
        if (corpo == null) {
            throw new RequisicaoInvalidaException("Corpo da requisição ausente.");
        }
    }

    static String nome(String valor) {
        String nome = valor == null ? "" : valor.trim();
        if (nome.isEmpty() || nome.length() > 60) {
            throw new RequisicaoInvalidaException("Dê um nome à estante (de 1 a 60 caracteres).");
        }
        return nome;
    }

    static String descricao(String valor) {
        String d = valor == null ? "" : valor.trim();
        if (d.length() > 200) {
            throw new RequisicaoInvalidaException("A descrição pode ter no máximo 200 caracteres.");
        }
        return d.isEmpty() ? null : d;
    }

    /** Garante que a estante existe E é deste usuário; senão 404. */
    private void exigirEstante(long userId, long id) {
        List<Long> achados = jdbc.query("SELECT id FROM shelves WHERE id = ? AND user_id = ?", (rs, i) -> rs.getLong(1), id, userId);
        if (achados.isEmpty()) {
            throw new RecursoNaoEncontradoException("Estante não encontrada.");
        }
    }

    private EstanteResponse resposta(long userId, long id) {
        List<EstanteResponse> achadas = jdbc.query(
                "SELECT s.id, s.name, s.description, s.created_at, (SELECT COUNT(*) FROM shelf_books sb WHERE sb.shelf_id = s.id) AS total"
                        + " FROM shelves s WHERE s.id = ? AND s.user_id = ?",
                (rs, i) -> new EstanteResponse(rs.getLong("id"), rs.getString("name"), rs.getString("description"),
                        rs.getInt("total"), false, rs.getObject("created_at", LocalDateTime.class)),
                id, userId);
        if (achadas.isEmpty()) {
            throw new RecursoNaoEncontradoException("Estante não encontrada.");
        }
        return achadas.get(0);
    }
}
