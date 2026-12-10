-- V3: estantes de leitura (CRUD 2) e marcadores com anotação (CRUD 3). Tudo pertence a um usuário;
-- apagar a conta apaga as estantes e os marcadores em cascata.

CREATE TABLE shelves (
  id          BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id     BIGINT       NOT NULL,
  name        VARCHAR(60)  NOT NULL,
  description VARCHAR(200) NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uk_shelves_user_name UNIQUE (user_id, name),   -- nome único por usuário (sem diferenciar maiúscula/acento)
  CONSTRAINT fk_shelves_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE shelf_books (
  shelf_id BIGINT   NOT NULL,
  book_id  BIGINT   NOT NULL,
  added_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (shelf_id, book_id),
  CONSTRAINT fk_sb_shelf FOREIGN KEY (shelf_id) REFERENCES shelves(id) ON DELETE CASCADE,
  CONSTRAINT fk_sb_book  FOREIGN KEY (book_id)  REFERENCES books(id)   ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE bookmarks (
  id            BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id       BIGINT       NOT NULL,
  book_id       BIGINT       NOT NULL,
  chapter_index INT          NOT NULL,          -- só uma dica; o que vale é char_offset
  char_offset   INT          NOT NULL,          -- posição no texto, em caracteres
  label         VARCHAR(80)  NULL,
  note          VARCHAR(500) NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_bookmarks_user_book (user_id, book_id),
  CONSTRAINT fk_bm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_bm_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
