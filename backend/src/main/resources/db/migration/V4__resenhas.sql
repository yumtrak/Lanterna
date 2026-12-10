-- V4: resenhas (CRUD 4 do projeto): nota de 1 a 5 e texto sobre um livro. Uma resenha por usuário por livro.
CREATE TABLE reviews (
  id         BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id    BIGINT        NOT NULL,
  book_id    BIGINT        NOT NULL,
  rating     TINYINT       NOT NULL,
  title      VARCHAR(80)   NULL,
  body       VARCHAR(2000) NOT NULL,
  created_at DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uk_reviews_user_book UNIQUE (user_id, book_id),   -- uma resenha por pessoa por livro (para mudar, edite)
  CONSTRAINT ck_reviews_rating CHECK (rating BETWEEN 1 AND 5),
  INDEX idx_reviews_book (book_id, created_at),
  CONSTRAINT fk_reviews_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_reviews_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
