package br.com.lanterna.lanterna_api.catalogo;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.stereotype.Service;

import br.com.lanterna.lanterna_api.catalogo.CatalogoDtos.AutorDetalhe;
import br.com.lanterna.lanterna_api.catalogo.CatalogoDtos.AutorResumo;
import br.com.lanterna.lanterna_api.catalogo.CatalogoDtos.CategoriaComContagem;
import br.com.lanterna.lanterna_api.catalogo.CatalogoDtos.CategoriaResumo;
import br.com.lanterna.lanterna_api.catalogo.CatalogoDtos.Conteudo;
import br.com.lanterna.lanterna_api.catalogo.CatalogoDtos.LivroDetalhe;
import br.com.lanterna.lanterna_api.catalogo.CatalogoDtos.LivroResumo;
import br.com.lanterna.lanterna_api.catalogo.CatalogoDtos.Pagina;
import br.com.lanterna.lanterna_api.erro.RecursoNaoEncontradoException;
import br.com.lanterna.lanterna_api.erro.RequisicaoInvalidaException;
import org.springframework.dao.EmptyResultDataAccessException;

/**
 * Regras e consultas do catálogo. Usa SQL direto (JdbcTemplate): o catálogo é só leitura,
 * então não precisamos de entidades JPA, e o SQL fica visível e fácil de entender.
 * O "?" nas consultas é um parâmetro: o valor nunca é colado no texto SQL (evita SQL injection).
 */
@Service
public class CatalogoService {

    static final int TAMANHO_PADRAO = 12;
    static final int TAMANHO_MAXIMO = 50;

    private final JdbcTemplate jdbc;

    public CatalogoService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Linha interna da listagem (inclui o id do banco, que não sai na API). */
    private record Linha(long id, String slug, String title, Integer year) {
    }

    public Pagina<LivroResumo> listarLivros(String busca, String categoria, Integer pagina, Integer tamanho) {
        int page = pagina == null ? 0 : pagina;
        int size = tamanho == null ? TAMANHO_PADRAO : tamanho;
        if (page < 0) {
            throw new RequisicaoInvalidaException("page deve ser 0 ou maior.");
        }
        if (size < 1 || size > TAMANHO_MAXIMO) {
            throw new RequisicaoInvalidaException("size deve estar entre 1 e " + TAMANHO_MAXIMO + ".");
        }

        // Monta o WHERE conforme os filtros recebidos.
        StringBuilder where = new StringBuilder(" WHERE 1 = 1");
        List<Object> params = new ArrayList<>();
        if (busca != null && !busca.isBlank()) {
            // A collation das colunas (utf8mb4_0900_ai_ci) ignora acento e maiúscula: "esau" acha "Esaú".
            where.append(" AND (b.title LIKE ? OR EXISTS (SELECT 1 FROM book_authors ba JOIN authors a ON a.id = ba.author_id"
                    + " WHERE ba.book_id = b.id AND a.name LIKE ?))");
            String padrao = "%" + escaparLike(busca.trim()) + "%";
            params.add(padrao);
            params.add(padrao);
        }
        if (categoria != null && !categoria.isBlank()) {
            where.append(" AND EXISTS (SELECT 1 FROM book_categories bc JOIN categories c ON c.id = bc.category_id"
                    + " WHERE bc.book_id = b.id AND c.slug = ?)");
            params.add(categoria.trim());
        }

        Long total = jdbc.queryForObject("SELECT COUNT(*) FROM books b" + where, Long.class, params.toArray());
        long totalItens = total == null ? 0 : total;
        int totalPaginas = (int) ((totalItens + size - 1) / size);

        List<Object> paramsPagina = new ArrayList<>(params);
        paramsPagina.add(size);
        paramsPagina.add((long) page * size);
        List<Linha> linhas = jdbc.query(
                "SELECT b.id, b.slug, b.title, b.publication_year FROM books b" + where
                        + " ORDER BY b.title LIMIT ? OFFSET ?",
                (rs, i) -> new Linha(rs.getLong("id"), rs.getString("slug"), rs.getString("title"),
                        rs.getObject("publication_year", Integer.class)),
                paramsPagina.toArray());

        List<Long> ids = linhas.stream().map(Linha::id).toList();
        Map<Long, List<AutorResumo>> autores = autoresPorLivro(ids);
        Map<Long, List<CategoriaResumo>> categorias = categoriasPorLivro(ids);

        List<LivroResumo> itens = linhas.stream()
                .map(l -> new LivroResumo(l.slug(), l.title(), l.year(),
                        autores.getOrDefault(l.id(), List.of()), categorias.getOrDefault(l.id(), List.of())))
                .toList();
        return new Pagina<>(itens, page, size, totalItens, totalPaginas);
    }

    public LivroDetalhe buscarLivro(String slug) {
        record Base(long id, LivroDetalhe parcial) {
        }
        List<Base> achados = jdbc.query(
                "SELECT id, slug, title, publication_year, gutenberg_ids, source, source_url, rights_status,"
                        + " rights_notes, quote, sinopse FROM books WHERE slug = ?",
                (rs, i) -> new Base(rs.getLong("id"), new LivroDetalhe(rs.getString("slug"), rs.getString("title"),
                        rs.getObject("publication_year", Integer.class), rs.getString("gutenberg_ids"),
                        rs.getString("source"), rs.getString("source_url"), rs.getString("rights_status"),
                        rs.getString("rights_notes"), rs.getString("quote"), rs.getString("sinopse"), List.of(), List.of())),
                slug);
        if (achados.isEmpty()) {
            throw new RecursoNaoEncontradoException("Livro não encontrado: " + slug);
        }
        Base base = achados.get(0);
        LivroDetalhe p = base.parcial();

        List<AutorDetalhe> autores = jdbc.query(
                "SELECT a.slug, a.name, a.birth_year, a.death_year, a.birthplace, a.bio, a.wikipedia_url"
                        + " FROM book_authors ba JOIN authors a ON a.id = ba.author_id WHERE ba.book_id = ? ORDER BY a.name",
                (rs, i) -> new AutorDetalhe(rs.getString("slug"), rs.getString("name"),
                        rs.getObject("birth_year", Integer.class), rs.getObject("death_year", Integer.class),
                        rs.getString("birthplace"), rs.getString("bio"), rs.getString("wikipedia_url")),
                base.id());
        List<CategoriaResumo> categorias = categoriasPorLivro(List.of(base.id())).getOrDefault(base.id(), List.of());

        return new LivroDetalhe(p.slug(), p.title(), p.publicationYear(), p.gutenbergIds(), p.source(), p.sourceUrl(),
                p.rightsStatus(), p.rightsNotes(), p.quote(), p.sinopse(), autores, categorias);
    }

    public Conteudo buscarConteudo(String slug) {
        record Texto(long bookId, String title, String sourceUrl, String content, String header, String footer) {
        }
        List<Texto> achados = jdbc.query(
                "SELECT b.id, b.title, b.source_url, c.content, c.license_header, c.license_footer"
                        + " FROM books b JOIN book_contents c ON c.book_id = b.id WHERE b.slug = ?",
                (rs, i) -> new Texto(rs.getLong("id"), rs.getString("title"), rs.getString("source_url"),
                        rs.getString("content"), rs.getString("license_header"), rs.getString("license_footer")),
                slug);
        if (achados.isEmpty()) {
            throw new RecursoNaoEncontradoException("Livro não encontrado: " + slug);
        }
        Texto t = achados.get(0);
        List<String> nomes = autoresPorLivro(List.of(t.bookId())).getOrDefault(t.bookId(), List.of())
                .stream().map(AutorResumo::name).toList();
        return new Conteudo(slug, t.title(), nomes, t.content(), "text", montarLicenca(t.header(), t.footer()), t.sourceUrl());
    }

    public List<CategoriaComContagem> listarCategorias() {
        return jdbc.query(
                "SELECT c.slug, c.name, COUNT(bc.book_id) AS total FROM categories c"
                        + " LEFT JOIN book_categories bc ON bc.category_id = c.id GROUP BY c.id, c.slug, c.name ORDER BY c.name",
                (rs, i) -> new CategoriaComContagem(rs.getString("slug"), rs.getString("name"), rs.getLong("total")));
    }

    // ---------- métodos auxiliares para outros serviços (estante, marcador, resenha) ----------

    /**
     * Retorna o ID interno do livro a partir do slug.
     * Lança RecursoNaoEncontradoException se o livro não existe.
     */
    public long idDoLivro(String slug) {
        try {
            Long id = jdbc.queryForObject("SELECT id FROM books WHERE slug = ?", Long.class, slug);
            if (id == null) {
                throw new RecursoNaoEncontradoException("Livro não encontrado: " + slug);
            }
            return id;
        } catch (EmptyResultDataAccessException e) {
            throw new RecursoNaoEncontradoException("Livro não encontrado: " + slug);
        }
    }

    /**
     * Retorna a lista de LivroResumo para os IDs fornecidos.
     * Usado por estantes para listar os livros com autores e categorias.
     */
    public List<LivroResumo> resumosDosLivros(List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }
        String placeholders = String.join(",", Collections.nCopies(ids.size(), "?"));
        List<Linha> linhas = jdbc.query(
                "SELECT b.id, b.slug, b.title, b.publication_year FROM books b WHERE b.id IN (" + placeholders + ")",
                (rs, i) -> new Linha(rs.getLong("id"), rs.getString("slug"), rs.getString("title"),
                        rs.getObject("publication_year", Integer.class)),
                ids.toArray());

        Map<Long, List<AutorResumo>> autores = autoresPorLivro(ids);
        Map<Long, List<CategoriaResumo>> categorias = categoriasPorLivro(ids);

        return linhas.stream()
                .map(l -> new LivroResumo(l.slug(), l.title(), l.year(),
                        autores.getOrDefault(l.id(), List.of()), categorias.getOrDefault(l.id(), List.of())))
                .toList();
    }

    // ---------- auxiliares ----------

    /** Neutraliza % e _ digitados pelo usuário, para não virarem curingas do LIKE. */
    static String escaparLike(String s) {
        return s.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    static String montarLicenca(String cabecalho, String rodape) {
        if (cabecalho == null && rodape == null) {
            return null;
        }
        return (cabecalho == null ? "" : cabecalho) + "\n\n[ ... texto do livro ... ]\n\n" + (rodape == null ? "" : rodape);
    }

    private static String marcas(int quantidade) {
        return String.join(",", Collections.nCopies(quantidade, "?"));
    }

    private Map<Long, List<AutorResumo>> autoresPorLivro(List<Long> ids) {
        Map<Long, List<AutorResumo>> mapa = new HashMap<>();
        if (ids.isEmpty()) {
            return mapa;
        }
        jdbc.query("SELECT ba.book_id, a.slug, a.name FROM book_authors ba JOIN authors a ON a.id = ba.author_id"
                + " WHERE ba.book_id IN (" + marcas(ids.size()) + ") ORDER BY a.name",
                (RowCallbackHandler) rs -> mapa.computeIfAbsent(rs.getLong("book_id"), k -> new ArrayList<>())
                        .add(new AutorResumo(rs.getString("slug"), rs.getString("name"))),
                ids.toArray());
        return mapa;
    }

    private Map<Long, List<CategoriaResumo>> categoriasPorLivro(List<Long> ids) {
        Map<Long, List<CategoriaResumo>> mapa = new HashMap<>();
        if (ids.isEmpty()) {
            return mapa;
        }
        jdbc.query("SELECT bc.book_id, c.slug, c.name FROM book_categories bc JOIN categories c ON c.id = bc.category_id"
                + " WHERE bc.book_id IN (" + marcas(ids.size()) + ") ORDER BY c.name",
                (RowCallbackHandler) rs -> mapa.computeIfAbsent(rs.getLong("book_id"), k -> new ArrayList<>())
                        .add(new CategoriaResumo(rs.getString("slug"), rs.getString("name"))),
                ids.toArray());
        return mapa;
    }
}
