-- V1: esquema do catálogo (autores, categorias, livros, texto dos livros).
-- Padrão de texto: utf8mb4 com collation que ignora acento e maiúscula (busca "sertoes" acha "Sertões").

CREATE TABLE authors (
  id            BIGINT AUTO_INCREMENT PRIMARY KEY,
  slug          VARCHAR(120) NOT NULL,
  name          VARCHAR(200) NOT NULL,
  birth_year    SMALLINT NULL,
  death_year    SMALLINT NULL,
  birthplace    VARCHAR(200) NULL,
  bio           TEXT NULL,
  wikipedia_url VARCHAR(300) NULL,
  wikidata_id   VARCHAR(20) NULL,
  CONSTRAINT uk_authors_slug UNIQUE (slug),
  INDEX idx_authors_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE categories (
  id   BIGINT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(80) NOT NULL,
  name VARCHAR(120) NOT NULL,
  CONSTRAINT uk_categories_slug UNIQUE (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE books (
  id               BIGINT AUTO_INCREMENT PRIMARY KEY,
  slug             VARCHAR(120) NOT NULL,
  title            VARCHAR(250) NOT NULL,
  publication_year SMALLINT NULL,
  gutenberg_ids    VARCHAR(60) NULL,        -- lista separada por vírgula (O Guarani = "67724,67725")
  source           VARCHAR(80) NOT NULL,
  source_url       VARCHAR(300) NULL,
  rights_status    VARCHAR(40) NOT NULL,
  rights_notes     VARCHAR(500) NULL,
  quote            TEXT NULL,               -- só com fonte confirmada; senão fica nula
  sinopse          TEXT NULL,               -- descrição/sinopse do livro (exibida na página do livro)
  CONSTRAINT uk_books_slug UNIQUE (slug),
  INDEX idx_books_title (title)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE book_authors (
  book_id   BIGINT NOT NULL,
  author_id BIGINT NOT NULL,
  PRIMARY KEY (book_id, author_id),
  CONSTRAINT fk_ba_book   FOREIGN KEY (book_id)   REFERENCES books(id)   ON DELETE CASCADE,
  CONSTRAINT fk_ba_author FOREIGN KEY (author_id) REFERENCES authors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE book_categories (
  book_id     BIGINT NOT NULL,
  category_id BIGINT NOT NULL,
  PRIMARY KEY (book_id, category_id),
  CONSTRAINT fk_bc_book     FOREIGN KEY (book_id)     REFERENCES books(id)      ON DELETE CASCADE,
  CONSTRAINT fk_bc_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- O texto fica em tabela separada: listar livros não carrega megabytes de texto.
CREATE TABLE book_contents (
  book_id        BIGINT PRIMARY KEY,
  content        LONGTEXT NOT NULL,
  license_header TEXT NULL,                 -- aviso de licença do Gutenberg (início)
  license_footer TEXT NULL,                 -- aviso de licença do Gutenberg (fim)
  CONSTRAINT fk_bcont_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
