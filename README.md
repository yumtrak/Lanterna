# Lanterna

Biblioteca online de **clássicos em domínio público, em português**, com leitor próprio.
Projeto Final do curso: **React + Vite** (frontend) + **Spring Boot 4 + Java 21** (API) + **MySQL 8** (banco).

---

## Pré-requisitos

- **Java 21** (testado com Temurin 21.0.12)
- **Node 20+** (testado com 22 e 24)
- **MySQL 8+** (Maven não é necessário; usa `mvnw`)

---

## Passo a passo

1. **Clonar o repositório**
   ```bash
   git clone https://github.com/yumtrak/Lanterna.git
   cd Lanterna
   ```

2. **Criar o banco de dados** (uma vez)

   **Opção A — Script automático (recomendado):**
   ```bash
   # PowerShell (Windows)
   .\scripts\setup-db.ps1
   # ou, se tiver senha do root:
   .\scripts\setup-db.ps1 -RootPassword "sua_senha_root"

   # bash (Linux/Mac/Git Bash)
   ./scripts/setup-db.sh
   # ou, se tiver senha do root:
   ./scripts/setup-db.sh -r "sua_senha_root"
   ```
   > O script cria o banco `lanterna`, o usuário `lanterna` e **mostra a senha gerada** — copie e cole no `.env` como `DB_PASSWORD`.

   **Opção B — Manual (SQL):**
   ```sql
   CREATE DATABASE lanterna CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
   CREATE USER 'lanterna'@'localhost' IDENTIFIED BY 'sua_senha_aqui';
   GRANT ALL PRIVILEGES ON lanterna.* TO 'lanterna'@'localhost';
   FLUSH PRIVILEGES;
   ```
   > As tabelas são criadas automaticamente pelo Flyway ao subir o backend.

3. **Configurar variáveis de ambiente**
   ```bash
   # PowerShell
   Copy-Item .env.example .env
   # bash
   cp .env.example .env
   ```
   Edite o arquivo `.env` e preencha **obrigatoriamente**:
   - `DB_PASSWORD` — a senha do usuário `lanterna` criada no passo 2.

   As demais variáveis têm padrão e funcionam sem alteração:
   - `EMAIL_MODO=console` — **padrão**; escreve links de e-mail no log do backend (não envia nada).
   - `BREVO_API_KEY` — **opcional**; só se quiser envio real via Brevo/Sendinblue (`EMAIL_MODO=brevo`).
   - SMTP — **opcional**; só se quiser envio real via Gmail/outro (`EMAIL_MODO=smtp`).

4. **Subir o backend** (porta 8080)
   ```bash
   cd backend
   ./mvnw spring-boot:run
   ```
   Aguarde a mensagem `Started LanternaApiApplication in X seconds`.
   Teste: `curl http://localhost:8080/api/health` → `{"status":"ok"}`

5. **Subir o frontend** (porta 5173)
   ```bash
   cd ../frontend
   npm install
   npm run dev
   ```
   Abra no navegador: **http://localhost:5173**
   O proxy do Vite encaminha `/api/*` para o backend (porta 8080) — sem CORS.

---

## Variáveis do `.env`

| Nome | Obrigatória? | Padrão | Para quê |
|------|--------------|--------|----------|
| `DB_HOST` | Não | `localhost` | Host do MySQL |
| `DB_PORT` | Não | `3306` | Porta do MySQL |
| `DB_NAME` | Não | `lanterna` | Nome do banco |
| `DB_USER` | Não | `lanterna` | Usuário do banco |
| `DB_PASSWORD` | **Sim** | — | Senha do banco (crie no passo 2) |
| `FRONTEND_URL` | Não | `http://localhost:5173` | URL do frontend para links de e-mail |
| `EMAIL_MODO` | Não | `console` | `console` (log), `smtp`, ou `brevo` |
| `BREVO_API_KEY` | Se `brevo` | — | Chave API Brevo/Sendinblue |
| `EMAIL_REMETENTE` | Se e-mail real | — | E-mail remetente visível |
| `EMAIL_REMETENTE_NOME` | Não | `Lanterna` | Nome do remetente |
| `MAIL_HOST` | Se `smtp` | — | Host SMTP (ex.: `smtp.gmail.com`) |
| `MAIL_PORT` | Se `smtp` | `587` | Porta SMTP |
| `MAIL_USER` | Se `smtp` | — | Usuário SMTP |
| `MAIL_PASSWORD` | Se `smtp` | — | Senha SMTP (senha de app) |

> **`EMAIL_MODO=console` funciona sem nenhuma chave.** O link de "Esqueci minha senha" e o e-mail de boas-vindas aparecem no log do backend. `BREVO_API_KEY` e SMTP são **opcionais**.

---

## Como testar

1. Acesse http://localhost:5173 → clique em **"Criar conta"**.
2. Preencha nome, e-mail, senha (mín. 8 chars, com letra e número), marque 18+.
3. Após cadastrar, você já está logado. O log do backend mostra:
   ```
   [E-MAIL SIMULADO] Boas-vindas para seu@email.com: Oi, Seu Nome! Seja muito bem-vindo ao Lanterna 😊
   ```
4. Para testar "Esqueci minha senha": vá em `/esqueci-senha`, informe o e-mail cadastrado. O log do backend mostra:
   ```
   [E-MAIL SIMULADO] Redefinição de senha para seu@email.com: http://localhost:5173/redefinir-senha?token=...
   ```
   Copie o link do log, abra no navegador e defina nova senha.

> A leitura de livros exige login. O catálogo público (busca, listagem) funciona sem login.

---

## Testes

```bash
# Frontend (Vitest + React Testing Library)
cd frontend && npm test
# 97 testes passando

# Backend (JUnit + Spring Boot Test) — precisa MySQL rodando
cd backend && ./mvnw test
# 73 testes (1 falha conhecida: isolamento de seed em ResenhaServiceTest)
```

---

## Importador (opcional)

Só para **regenerar o catálogo** (migrations Flyway) a partir do Project Gutenberg.
O catálogo **já vem pronto nas migrations** (12 livros versionados em `backend/src/main/resources/db/migration/R__livro_*.sql`).

```bash
cd tools/importador
node importar.mjs           # usa cache local (4 livros com licença completa)
node importar.mjs --baixar  # baixa dos espelhos (todos os 12, licença completa, precisa internet)
```
> O importador tenta usar detecção de capítulos do projeto antigo (`legado/leitor-capitulos.js`). Se não estiver disponível, avisa no console e continua sem detectar capítulos.

---

## Estrutura de pastas

```
backend/            API Spring Boot (mvnw, src/, pom.xml)
frontend/           React + Vite (src/, index.html, leitor.html, package.json)
catalogo/           RELATORIO.md do importador
tools/importador/   Script que gera migrations SQL a partir do Gutenberg
docs/               Documentos de planejamento (PLANO_MIGRACAO_LANTERNA_V3.md)
```

---

## Limitações conhecidas

- Sem rate-limit em tentativas de login.
- Sem verificação de e-mail no cadastro.
- A declaração de 18 anos é autodeclaração.
- Token de sessão fica no `localStorage` do navegador.