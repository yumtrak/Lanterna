# PLANO V3 — Migração do Lanterna para React + Spring Boot + MySQL

> **Versão:** V3 · **Data:** 17/10/2026 · **Entrega do Projeto Final:** 10/12/2026 (quinta-feira) · **Prazo restante:** 54 dias
> **Substitui:** `PLANO_MIGRACAO_LANTERNA_PROJETO_FINAL.md` e `PLANO_MIGRACAO_LANTERNA_V2.md` (ambos desatualizados: assumiam 18 livros com inglês e tradução automática, que **saíram**).
> **Para quem é:** qualquer IA ou agente (Copilot, Claude etc.) que vá implementar o projeto. O dono do projeto é um estudante que está aprendendo; ele valida cada fase.
> **Legenda de confiança:** `[CERTEZA]` evidência sólida · `[PROVÁVEL]` inferência forte · `[SUPOSIÇÃO]` faltam informações.

---

## 0. Leia isto primeiro

1. **Você não vê nada além do que está neste plano e do que o usuário anexar.** Não assuma o conteúdo de nenhum arquivo do projeto antigo (`leitor-capitulos.js`, `baixar-livros.js`, `style.css` etc.). **Inspecione antes de editar.**
2. **Nunca declare algo testado, verificado ou pronto sem ter executado.** Cada fase termina com um relatório: ✅ passou · ❌ falhou · ⚪ não testado. Veja a seção 15.
3. **Pare ao fim de cada fase** e espere o "aprovado" do usuário. Não comece a próxima por conta própria.
4. **Comentários em português, explicando o porquê.** Código enxuto: se dá para fazer em 5 linhas, não use 20, mas sem ficar enigmático (o dono está aprendendo).
5. **Mudança de escopo** (exigência nova do curso, funcionalidade nova): pare e pergunte. Não inclua por conta própria.
6. **Não invente** IDs, anos, citações, biografias ou dados de impacto. Se não conferiu, rotule `[NÃO VERIFICADO]` ou deixe vazio.

---

## 1. Objetivo e requisitos

**Lanterna** é uma biblioteca online de **clássicos em domínio público, só em português**, com **leitor próprio** de identidade visual aconchegante (noturna, âmbar). Será o **Projeto Final do curso** do usuário.

| Item | Valor |
|---|---|
| Requisitos técnicos obrigatórios (únicos, confirmados pelo usuário) | **MySQL** (banco) · **Java** (backend/API) · **ReactJS** (frontend) |
| Exigências extras do curso | **Nenhuma**, segundo o usuário (o print do enunciado tinha um item cortado; qualquer exigência nova = mudança de escopo) |
| Demonstração | **Vídeo gravado** + execução **local**. O examinador provavelmente **clonará o repositório do GitHub** e rodará na máquina dele `[PROVÁVEL]` |
| Prazo | 10/12/2026 |

**Consequência direta do clone no GitHub:** o projeto precisa subir numa máquina limpa com poucos comandos e **sem depender de download de livros na hora** (seção 9).

---

## 2. Posicionamento (ODS) e restrições do enunciado

- **ODS 4** (Educação de Qualidade) como principal; **ODS 10** (Redução das Desigualdades) como complementar.
- Argumento honesto do ODS 10: **acesso gratuito a obras em domínio público** para qualquer pessoa com internet. **Não escrever números de impacto** (usuários alcançados, etc.). Não prometer o que o projeto não mede.
- **Público: 18+.** **Proibido:** esporte, saúde, religião. Conteúdo religioso fica **fora** do catálogo.
- O cadastro tem a **declaração de 18+**. `[CERTEZA]` É autodeclaração, não verificação de idade. Documente isso como limitação.

---

## 3. Decisões já tomadas (não reabrir sem evidência nova)

| # | Decisão |
|---|---|
| 1 | Refazer com **React** (Vite + React Router, sem Redux nem biblioteca de UI), **Java + Spring Boot**, **MySQL 8** |
| 2 | **Manter o visual atual** (home com arco de livros + leitor vertical); o mockup "livro aberto" é evolução futura |
| 3 | **Reaproveitar CSS** (`style.css`, `leitor.css`) como estilos globais. **Sem** Tailwind, CSS-in-JS ou UI kits |
| 4 | **Só livros em português.** Tradução automática e ferramenta de revisão (`revisao.*`, `revisor.js`) **saem** do produto |
| 5 | Fonte dos textos: **Project Gutenberg em português** (principal); **Wikisource PT** (secundária, conferir licença); **Wikidata** para dados de autores (CC0). Biografias **escritas por nós** (3 a 5 linhas) com link para a Wikipédia |
| 6 | `baixelivros.com.br` e `livrosdominiopublico.com.br`: **só inspiração**, nunca fonte de texto nem de biografia |
| 7 | **Ortografia antiga: manter** e avisar na página "Sobre o texto". Nunca modernizar por script |
| 8 | **Publicação de livros por usuários: fora.** **Painel de administração (CRUD): fora.** Catálogo entra por script |
| 9 | Versões: **Spring Boot 4.1.1** (estável atual, verificado em 18/10/2026) e **Java 21** (já instalado no PC do autor; o Boot 4.1 exige 17+). Registradas em `DECISOES.md` |
| 10 | Implementação por **agente de terminal, em fases com parada**; o usuário valida |
| 11 | Extras escolhidos: **continuar lendo, favoritos, escolha de fonte**. **Anotações: fora** |
| 12 | **Prioridade máxima: backend e frontend funcionando sem falhas.** Poucos livros funcionando bem valem mais que muitos com defeito. **Catálogo da entrega: 8 a 12 livros** |
| 13 | Contexto do aluno: **Spring Boot e React ainda não foram ensinados** no curso (aulas aceleradas; ele estuda por fora). O plano precisa ser **aprendível**, não só executável |

---

## 4. Escopo em camadas e linha de corte

> **Regra:** ao fim da **Camada A** o projeto já é **entregável** e cumpre os três requisitos obrigatórios. Tudo depois dela é bônus e **cai primeiro** se o prazo apertar.

### Camada A — obrigatória (LINHA DE CORTE)
- MySQL com catálogo (**mínimo 8 livros**, os 8 com ID já conferido; **meta 12** se mais IDs forem resolvidos), autores e categorias. Os 25 são o **horizonte**, depois da entrega.
- API Java: livros, detalhe, conteúdo, categorias.
- React: home (arco + lista, busca, filtro por categoria) e leitor.
- Leitor: capítulos, **sumário com informações do escritor**, personalização (claro/escuro, tamanho da fonte, espaçamento), **marcador e progresso salvos no navegador** (`localStorage`), aviso de licença do Gutenberg, página "Sobre o texto".
- `docker-compose.yml`, `.env.example`, `README` que funciona **em máquina limpa**, catálogo carregado por *seed* versionado.

### Camada B — contas e sincronização (decisão do usuário: "contas: sim"; **primeira a cair** se o prazo apertar)
- Cadastro (e-mail + senha com BCrypt, declaração 18+), login, rotas de escrita protegidas.
- Progresso e marcadores **sincronizados no servidor** para quem tem conta; sem login continua no navegador.
- **Continuar lendo** e **favoritos**.
- Excluir a própria conta (LGPD). Sem verificação de e-mail nem recuperação de senha (documentar como limitação).

### Camada C — só se sobrar tempo
Ambiente (canvas: névoa, estrelas, vagalumes) · expansão do catálogo até 25 · escolha de fonte (com/sem serifa) · largura do texto · busca dentro do livro · *Úrsula* (se houver fonte de texto livre, seção 8) · mockup "livro aberto".

---

## 5. Cronograma-alvo `[SUPOSIÇÃO]`

> As datas **dependem das horas por semana** que o usuário tem (ainda **desconhecidas**; pergunta 6 da seção 16). Se forem poucas, a linha de corte da Camada A **não muda**: o que cai são as Camadas B e C.

| Fase | Conteúdo | Alvo |
|---|---|---|
| 0 | Levantamento (já feita pelo Copilot em 15/10) | ✅ |
| 1 | Fundações (Git, estrutura, Docker, esqueletos) | 18/10 – 25/10 |
| 2 | Banco, importação e *seed* do catálogo | 26/10 – 04/11 |
| 3 | API do catálogo + testes | 05/11 – 10/11 |
| 4 | Frontend base + home | 11/11 – 18/11 |
| 5 | Leitor em React | 19/11 – 27/11 → **FIM DA CAMADA A** |
| 6 | Contas e sincronização (Camada B) | 28/11 – 03/12 |
| — | **Congelamento de funcionalidades: 03/12** | |
| 7 | Fechamento: README, teste em máquina limpa, vídeo, QA final | 04/12 – 09/12 |
| — | **Entrega** | **10/12** |

Folga da Camada A: 13 dias antes do congelamento. A Fase 2 é a mais arriscada (IDs ainda por resolver).

**Gatilho de corte (04/11):** se até lá não houver **8 livros no banco e a API no ar**, pare de mexer em visual, reduza o escopo à Camada A mínima e corte B e C.

**Resposta pronta se perguntarem por que há poucos livros:** o foco foi fazer as três tecnologias funcionarem sem falhas dentro do prazo; o catálogo cresce **rodando o importador**, sem mexer no código.

---

## 6. Arquitetura e versões

- **Estrutura do repositório:**
  ```
  lanterna/
    backend/            Spring Boot (Maven, com mvnw)
    frontend/           Vite + React
    catalogo/           JSON do seed (metadados + texto), versionado
    tools/importador/   script que gera catalogo/ (uso único, precisa de internet)
    docs/baseline/      screenshots de referência (seção 12)
    legado/             código antigo (HTML/CSS/JS + server.js), somente consulta
    docker-compose.yml  .env.example  README.md  DECISOES.md
  ```
- **Backend:** Maven **com wrapper (`mvnw`)** para o examinador não precisar instalar Maven. Flyway (`flyway-core` + `flyway-mysql`), `spring.jpa.hibernate.ddl-auto=validate` (**nunca** `update`), compressão HTTP ligada.
- **Versões (verificadas em 18/10/2026):** Spring Boot **4.1.1** (a 4.2 está em pré-lançamento: **não usar** no projeto) e **Java 21**. O Java 25 é o LTS mais novo, mas não é necessário. Ambiente do autor: Windows/PowerShell, Temurin 21.0.12.1, Node 24.15, npm 12.2, **sem Maven e sem Docker**. Declare Java 21 como versão mínima no `README` (se o examinador tiver Java mais velho, o build quebra `[PROVÁVEL]`).
- **Dev:** proxy do Vite para `/api` (evita CORS). **MySQL 8 instalado localmente** (o autor não tem Docker); o `docker-compose.yml` é **opcional** e **não testado**. `.env.example`; **nenhuma credencial no repositório**.
- **Caminho principal:** MySQL local, configurado por variáveis do `.env`. **Plano B para quem tem Docker:** `docker compose up` sobe só o MySQL.
- **Fontes (Fraunces, Instrument Sans):** hospedar **localmente** (woff2) em vez de Google Fonts. Motivos: LGPD (evita enviar o IP do visitante ao Google) e funciona offline para o examinador. Antes, **verifique** como as fontes são carregadas hoje.

---

## 7. Modelo de dados e migrações Flyway

Collation `utf8mb4_0900_ai_ci` nas colunas pesquisáveis (busca ignora acento e maiúscula). Migrações em `backend/src/main/resources/db/migration/`:

| Migração | Conteúdo |
|---|---|
| `V1__catalogo.sql` | `authors`, `categories`, `books`, `book_authors`, `book_categories`, `book_contents` |
| `V2__usuarios.sql` (Camada B) | `users` |
| `V3__progresso_marcadores_favoritos.sql` (Camada B) | `reading_progress`, `bookmarks`, `favorites` |

**Tabelas e colunas principais:**
- `authors`: `id`, `name`, `birth_year`, `death_year`, `birthplace`, `bio` (nossa, 3 a 5 linhas), `wikipedia_url`, `wikidata_id`. Campo não conferido fica **nulo**.
- `books`: `id`, `title`, `publication_year`, `gutenberg_id` (ou lista, para obras em volumes), `source`, `source_url`, `rights_status`, `rights_notes`, `cover_color`, `quote` (**vazia** se não houver fonte confirmada).
- `book_contents` (tabela **separada**): `book_id` (PK/FK), `content` `LONGTEXT` (texto limpo), `license_header` e `license_footer` (aviso do Gutenberg **guardado à parte, mas sempre acessível** no leitor).
- `users`: `id`, `email` (único), `password_hash` (BCrypt), `adult_declared_at`, `created_at`. Coletar o **mínimo** (LGPD).
- `reading_progress`: PK (`user_id`, `book_id`), `chapter_index`, `char_offset`, `updated_at`.
- `bookmarks`: `id`, `user_id`, `book_id`, `chapter_index`, `char_offset`, `label`, `created_at`.
- `favorites`: PK (`user_id`, `book_id`), `created_at`.

---

## 8. Catálogo e fontes (direitos)

**Regra de direitos:** obra **originalmente em português**, de autor **falecido até 1955**, sem tradutor. O Gutenberg garante domínio público **nos EUA**; por isso a lista fica em obras antigas.
**Excluídas de propósito:** *O Crime do Padre Amaro* e *A Relíquia* (Eça), sermões de Vieira (religião); *Clara dos Anjos* (Lima Barreto, póstuma de 1948).

**Regras do Gutenberg para o código (obrigatórias):**
- **Nunca** baixar de `www.gutenberg.org` **por programa**: os termos pedem acesso automatizado só por **espelhos** (risco de bloqueio de IP; causou o 504 do leitor antigo).
- Espelhos: `https://gutenberg.pglaf.org`, `https://aleph.pglaf.org`, `https://ftp.nl.freebsd.org/os/Linux/distr/gutenberg`.
- Caminho: dígitos do ID menos o último. `84` → `8/84/84-0.txt` · `1342` → `1/3/4/1342/1342-0.txt` · `5` → `0/5/5.txt`. Variações: `-0.txt` (UTF-8), `-8.txt` (ISO-8859-1), `.txt` (ASCII).
- **Manter o aviso de licença acessível** no leitor (cabeçalho `*** START OF ... ***` e rodapé `*** END OF ... ***`). Pode ficar recolhido, mas não sumir. Manter link para a página original da obra.
- `gutendex.com` serve para **descobrir IDs** e a máquina do usuário consegue acessá-lo. Conferir sempre o cabeçalho `Title:`/`Author:` do texto baixado.

### Catálogo aprovado (25 obras = horizonte; **entrega: 8 a 12**)
Os **8 com ID ✓** (Dom Casmurro, Memórias Póstumas, Quincas Borba, Esaú e Jacó, Papéis Avulsos, Iracema, O Guarani, O Cortiço) formam o catálogo mínimo. Os demais entram **só depois** de ID e texto conferidos.

Legenda: `ID ✓` conferido · `existe` título visto no Gutenberg, ID a resolver · `a confirmar` pode não existir em português no Gutenberg (se não existir, a obra sai ou vem do Wikisource).

| Autor (morte) | Obra (ano) | Categoria | Gutenberg |
|---|---|---|---|
| Machado de Assis (1908) | Dom Casmurro (1899) | Realismo | 55752 ✓ |
| | Memórias Póstumas de Brás Cubas (1881) | Realismo | 54829 ✓ |
| | Quincas Borba (1891) | Realismo | 55682 ✓ |
| | Esaú e Jacó (1904) | Realismo | 56737 ✓ |
| | Papéis Avulsos (1882; inclui *O Alienista*) | Realismo | 57001 ✓ |
| | Helena (1876) | Romantismo | existe (confirmado em listagem do Gutenberg em 17/10/2026) |
| | Memorial de Aires (1908) | Realismo | existe |
| José de Alencar (1877) | Iracema (1865) | Romantismo | 67740 ✓ |
| | O Guarani (1857) | Romantismo | **67724 (vol. 1) + 67725 (vol. 2) ✓** — **duas partes**, ver nota |
| | Senhora (1875) | Romantismo | a confirmar |
| Aluísio Azevedo (1913) | O Cortiço (1890) | Naturalismo | 69187 ✓ |
| | O Mulato (1881) | Naturalismo | a confirmar |
| Raul Pompeia (1895) | O Ateneu (1888) | Realismo | existe |
| Lima Barreto (1922) | Triste Fim de Policarpo Quaresma (1915) | Pré-Modernismo | existe |
| Euclides da Cunha (1909) | Os Sertões (1902) | Pré-Modernismo | a confirmar |
| Manuel Antônio de Almeida (1861) | Memórias de um Sargento de Milícias (1854) | Romantismo | a confirmar |
| Bernardo Guimarães (1884) | A Escrava Isaura (1875) | Romantismo | existe (confirmado em listagem do Gutenberg em 17/10/2026) |
| Visconde de Taunay (1899) | Inocência (1872) | Romantismo | a confirmar |
| Júlia Lopes de Almeida (1934) | A Intrusa (1908) | Realismo | existe |
| Eça de Queirós (1900) | O Primo Basílio (1878) | Literatura Portuguesa | a confirmar |
| | Os Maias (1888) | Literatura Portuguesa | a confirmar |
| | A Cidade e as Serras (1901) | Literatura Portuguesa | a confirmar |
| Camilo Castelo Branco (1890) | Amor de Perdição (1862) | Literatura Portuguesa | a confirmar |
| Júlio Dinis (1871) | As Pupilas do Senhor Reitor (1867) | Literatura Portuguesa | a confirmar |
| Almeida Garrett (1854) | Viagens na Minha Terra (1846) | Literatura Portuguesa | a confirmar |

**Notas:**
- **O Guarani em dois volumes:** o importador deve aceitar **lista de IDs por livro** e concatenar os volumes na ordem em um único `book_contents`. `[CERTEZA]` (páginas do Gutenberg conferidas em 17/10/2026).
- **Front matter:** os textos do Gutenberg trazem prefácios e ensaios da edição antiga (o de *Iracema* começa com um texto biográfico sobre o autor). **Inspecione o início de cada livro** e trate como "Apresentação" ou remova do corpo; não deixe virar "Capítulo 1".
- **Anos de publicação** já usados no acervo antigo: Dom Casmurro 1899, Memórias Póstumas 1881, O Cortiço 1890, Iracema 1865. Os demais estão na tabela acima (vindos do handoff, **não reconferidos**).
- **Reserva:** uma obra de Alencar (*A Pata da Gazela*) apareceu na listagem de ficção brasileira do Gutenberg; só serve de substituta se faltar título (não conferida quanto a licença/categoria).
- **Citações:** **nunca atribua citação sem fonte.** (Exemplo: "Ao vencedor, as batatas" é de *Quincas Borba*, não das *Memórias Póstumas*.) Deixe `quote` vazia.

### Úrsula (Maria Firmina dos Reis) — ODS 10
- **Não encontrada** no Gutenberg nem no Wikisource nas buscas de 17/10/2026 `[NÃO VERIFICADO]` (a busca não prova ausência).
- A obra (1859) está em domínio público (autora † 1917), mas as edições achadas (Edições Câmara, Internet Archive) são **edições modernas**, algumas com **texto atualizado** `[PROVÁVEL]`; os **direitos editoriais dessas edições não foram verificados**.
- **Regra:** só entra se houver fonte de texto de licença comprovadamente livre (Wikisource ou transcrição do fac-símile de 1859, com licença conferida). Fica na **Camada C**.
- **Biografia:** as fontes divergem no ano de nascimento (1822 ou 1825); a morte em 1917 é consistente. Na biografia, **use só o que o Wikidata confirmar** ou omita o ano.

---

## 9. Pipeline de importação (uso único, gera o *seed*)

**Por que *seed* versionado:** se o examinador tivesse que baixar os livros, qualquer falha de rede deixaria o site vazio. Por isso o importador **gera migrações SQL repetíveis do Flyway** em `backend/src/main/resources/db/migration/` (texto em base64), que vão para o Git; ao subir, o Flyway as aplica no MySQL. Em tempo de leitura **não há dependência de site externo.** `[PROVÁVEL]` (estimativa de 10 MB no repositório é `[SUPOSIÇÃO]`; meça na Fase 2.)

1. **Resolver IDs:** busca por título/autor no Gutendex (na máquina do usuário) → lista candidata. Os 8 livros com ID conferido (seção 8) entram direto.
2. **Baixar dos espelhos** (regras da seção 8; reaproveitar `baixar-livros.js` **depois de inspecioná-lo**), com cache local e retentativas.
3. **Conferir** o cabeçalho `Title:`/`Author:` do texto contra o catálogo.
4. **Separar a licença:** `license_header`, `license_footer` e corpo.
5. **Gravar** `R__00_autores_categorias.sql` e um `R__livro_<slug>.sql` por livro (metadados curados em `tools/importador/catalogo.config.json`).
6. **Relatório de divergências** (`catalogo/RELATORIO.md`): o que bateu, o que não achou, o que ficou duvidoso. **O usuário aprova** antes de entrar no seed.
7. **Sem seeder em Java:** o próprio Flyway aplica os SQLs, que são **idempotentes** (`upsert` por `slug`). Menos código a escrever e a depurar.

**Regra de robustez:** livro cujo ID/texto não for conferido **sai do seed** e vai para o relatório. Não trave o projeto por causa dele (mínimo da Camada A: 8 livros).

---

## 10. API

Base `/api`. Erros em **JSON consistente**, sem *stack trace* (`@RestControllerAdvice`). Validar entradas. `size` com **limite máximo** (ex.: 50). Compressão HTTP ligada.

**Camada A (públicas):**
- `GET /api/books` — paginada; filtros `search`, `category`, `page`, `size`.
- `GET /api/books/{slug}` — metadados, autores, categorias.
- `GET /api/books/{slug}/content` — **manter o formato JSON atual:** `id`, `title`, `authors`, `content`, `contentType`, `licenca`, `source`.
- `GET /api/categories`.
- `GET /actuator/health` (ou equivalente) para verificar que subiu.

**Camada B (exigem login):**
- `POST /api/auth/register` · `POST /api/auth/login` (JWT sem estado, expiração curta; **decisão a registrar em `DECISOES.md`**).
- `GET|PUT /api/me/progress/{bookId}` · `GET|POST|DELETE /api/me/bookmarks` · `GET|PUT|DELETE /api/me/favorites/{bookId}` · `DELETE /api/me`.

---

## 11. Leitor em React — regras

- **Um capítulo por vez**; **um nó por parágrafo**, memoizado. **Nunca** renderizar o livro inteiro como árvore de componentes (Os Sertões e similares são longos).
- **Capítulos detectados no frontend:** reaproveitar `leitor-capitulos.js` (função pura) **depois de inspecioná-lo**; portar os testes para Vitest. **Não portar para Java.** Se a detecção falhar num livro, **fallback:** seções de tamanho fixo por parágrafos, e registrar no relatório.
- **Personalização** (tema, tamanho, espaçamento) por **variáveis CSS/classe no contêiner**, **sem re-renderizar parágrafos**.
- **Posição de leitura por deslocamento no texto** (capítulo + caracteres), **nunca** por pixel ou página. O Sumário lista capítulos, **sem número de página** (o mockup antigo tinha; foi descartado por esse motivo).
- **Segurança:** **nunca** `innerHTML`/`dangerouslySetInnerHTML` com texto de livro.
- **Armazenamento local:** chaves `lanterna:v2:preferencias`, `lanterna:v2:posicao:<id>`, `lanterna:v2:marcadores:<id>` (com compatibilidade para as chaves antigas). Com conta (Camada B), sincronizar no servidor; sem login, continua no navegador.
- **Sumário com informações do escritor:** nome, anos, naturalidade, biografia (nossa), link da Wikipédia.
- **Aviso de licença do Gutenberg acessível** (recolhível) e link para a página original da obra. Página **"Sobre o texto"** explicando a ortografia antiga.
- **Ambiente** (névoa, estrelas, vagalumes): **Camada C**. Na Camada A, fundo simples em CSS. Se entrar: *canvas* via hook com `useEffect` + limpeza; respeitar `prefers-reduced-motion`; botão "Ambiente".

---

## 12. Continuidade visual (screenshots)

- Paleta: azul-noite `#060a1c` a `#1a2a63`; **âmbar `#f3b968` é a única cor quente**. Fontes: Fraunces (títulos) e Instrument Sans (texto). **Sem redesign.**
- Guardar as referências em **`docs/baseline/`** dentro do projeto (as da Fase 0 ficaram **fora** dele, na pasta de sessão do Copilot).
- **Comparar antes/depois** em 390×844, 768×1024, 1280×720, 1536×1024, 1920×1080, para home, leitor e página de livro.
- **Bug conhecido (Fase 0):** a 390 px alguns elementos da biblioteca parecem cortados na horizontal. Corrigir na Fase 4.
- **Como medir overflow:** o `body` usa `overflow-x: clip`, que **esconde estouros**. Meça por elemento (`getBoundingClientRect().right > innerWidth`), **não** só com `scrollWidth`.
- **Não sequestrar a rolagem da página** (já foi um erro de UX no arco). Não repetir.

---

## 13. Segurança e LGPD

- Senhas com **BCrypt**, nunca em texto puro. Rotas de escrita protegidas (Spring Security). Nenhuma credencial no repositório.
- Coletar o **mínimo**: e-mail e senha. Sem rastreadores de terceiros. Fontes locais (seção 6).
- Página de **privacidade** curta (o que é guardado, por quê, como excluir a conta) e **excluir conta** funcional.
- **Limitações documentadas no README:** sem verificação de e-mail, sem recuperação de senha, 18+ é autodeclaração, sem limite de tentativas de login.
- **Antes do primeiro `git commit`:** criar `.gitignore` e **varrer segredos** (chave da DeepL, `.env`, `tradução.md`, `cache/traducao/`). A pasta atual **não é repositório Git**: faça **backup em .zip** antes de mexer.

---

## 14. Testes

- **Backend (JUnit):** serviços e controladores (MockMvc): paginação, filtros, limite de `size`, formato do erro, formato do `/content`. Testes de repositório com **Testcontainers (MySQL)** exigem Docker `[SUPOSIÇÃO]`; se atrapalhar o examinador, marque como opcionais e documente.
- **Frontend (Vitest):** `leitor-capitulos` (portar os testes existentes), cálculo de posição por deslocamento, leitura/gravação de preferências.
- **Legado:** os **22 testes** do `npm test` devem continuar passando enquanto o código antigo estiver em uso. Registre quando deixarem de ser executados.
- **Checklist manual** (marque ✅/❌/⚪ no relatório de cada fase): abrir 3 livros, trocar de capítulo, mudar tema/tamanho/espaçamento, criar marcador, fechar e reabrir (progresso volta), aviso de licença visível, busca com e sem acento, filtro por categoria, 390 px sem corte horizontal.
- **Máquina limpa (Fase 7):** clonar em pasta nova (ideal: outro computador ou VM) e seguir **só o README**.

---

## 15. Fases com parada obrigatória

**Formato do relatório ao fim de cada fase:** lista do que foi feito · ✅ passou · ❌ falhou · ⚪ não testado · decisões tomadas · riscos novos. **Pare e espere o "aprovado".**

### Fase 1 — Fundações (alvo 18/10 – 25/10)
Fazer: perguntas da seção 16 · backup `.zip` · `git init`, `.gitignore`, varredura de segredos · estrutura da seção 6 (código antigo em `legado/`) · MySQL local configurado (`.env`) · esqueleto Spring Boot (gerado no start.spring.io, ver `backend/LEIA-ME.md`) com Flyway `V1` vazio/mínimo · esqueleto Vite+React com proxy `/api` · verificar versões e registrar em `DECISOES.md` · `docs/baseline/` com os 5 tamanhos do site atual.
**Aceite:** o backend conecta no MySQL local, o Flyway aplica a migração e `GET /api/health` responde · `mvnw.cmd test` verde · `npm run dev` abre a página e uma chamada `/api/...` passa pelo proxy · nenhum segredo no histórico · baseline salvo no projeto.

### Fase 2 — Banco, importação e *seed* (26/10 – 04/11)
Fazer: `V1__catalogo.sql` completa · importador (seção 9) · SQLs gerados · `catalogo/RELATORIO.md`.
**Aceite:** relatório entregue e **aprovado pelo usuário** · ≥ 8 livros conferidos no banco · O Guarani com os dois volumes · cabeçalho/rodapé de licença separados e **não perdidos** · seeder idempotente (rodar 2× sem duplicar) · `ddl-auto=validate` passando · início de cada livro inspecionado (sem prefácio virando capítulo).

### Fase 3 — API do catálogo (05/11 – 10/11)
Fazer: endpoints da Camada A · erros padronizados · testes JUnit.
**Aceite:** `curl` de cada endpoint com resposta anexada ao relatório · testes verdes (anexar saída) · `size` acima do limite rejeitado · erro sem *stack trace* · `/content` no formato antigo.

### Fase 4 — Frontend base e home (11/11 – 18/11)
Fazer: rotas · CSS global portado · home com **arco de livros** e **modo lista** · busca (sem acento) e filtro · fontes locais · correção do corte a 390 px.
**Aceite:** comparação de screenshots (seção 12) sem redesign · nenhum elemento passa de `innerWidth` a 390 px (medido por elemento) · busca e filtro funcionando contra a API.

### Fase 5 — Leitor em React (19/11 – 27/11) — **FIM DA CAMADA A**
Fazer: tudo da seção 11 (exceto sincronização com servidor).
**Aceite:** checklist manual completo · progresso e marcador sobrevivem a fechar/reabrir · mudar tema/fonte/espaçamento não re-renderiza parágrafos · aviso de licença acessível · Vitest verde.
**Marco:** o projeto está entregável. Se estiver atrasado aqui, **corte B e C** e vá para a Fase 7.

### Fase 6 — Contas e sincronização, Camada B (28/11 – 03/12)
Fazer: `V2`/`V3` · cadastro/login/JWT · rotas `/api/me/*` · sincronização · continuar lendo · favoritos · excluir conta · página de privacidade.
**Aceite:** senha nunca em texto puro (mostrar o hash no banco) · rota protegida responde 401 sem token · progresso do usuário A não aparece para o B · excluir conta apaga os dados · testes JUnit de segurança.
**Congelamento de funcionalidades em 03/12.**

### Fase 7 — Fechamento (04/12 – 09/12)
Fazer: `README` completo (pré-requisitos, comandos, plano B sem Docker, limitações) · `DECISOES.md` · teste em **máquina limpa** · roteiro e gravação do vídeo · QA final com o checklist · varredura final de segredos · remover do repositório o que não serve (cache, tradução).
**Aceite:** alguém que não fez o projeto sobe tudo seguindo só o README · vídeo gravado · repositório sem segredos.

---

## 16. Perguntas que o agente faz antes da Fase 1 (uma por vez)

1. ✅ *Respondida (18/10):* Windows/PowerShell, Java 21 (Temurin 21.0.12.1), Node 24.15, npm 12.2, **sem Maven**.
2. ✅ *Docker:* **não instalado**. **Nova pergunta 2:** há **MySQL instalado** no PC (Server ou Workbench)? Qual versão?
3. Já existe repositório no GitHub? Qual a URL e a visibilidade (público/privado)?
4. ✅ *Respondida por inspeção (18/10):* o legado usa **Google Fonts** (`index.html` e `leitor.html`); a Fase 1 hospeda localmente.
5. O usuário confirma que **contas ficam na Camada B** (depois da linha de corte)?
6. Quantas **horas por semana** ele tem até 10/12? (muda a viabilidade das Camadas B e C, não a da A.)

---

## 17. Instruções operacionais para o agente

- **O aluno ainda não viu Spring Boot nem React.** Antes de usar um conceito novo (controller, entidade, `useEffect`, estado), explique em **3 a 5 linhas** o que é e por quê. Ao fim de cada fase, faça **3 perguntas curtas** para ele explicar com as próprias palavras o que foi feito. Ele precisa conseguir **defender o código na apresentação**; isso pesa mais que o tamanho do catálogo. `[PROVÁVEL]`
- **Qualidade antes de quantidade:** não adicione livro, funcionalidade ou efeito enquanto houver falha conhecida na fase atual.
- **Inspecione antes de editar.** Liste a pasta, leia o arquivo, só então proponha a mudança. Não presuma o conteúdo de arquivos que não abriu.
- **Mudança pequena por vez.** Mostre o que mudou (diff) e por quê.
- **Entregue arquivos completos** quando muita coisa mudar (o usuário aplica apagando o antigo e colando o novo), estruturados e com comentários em português.
- **QA antes de entregar:** rode, teste, melhore o que ficar estranho. **Nunca** escreva "pronto", "testado" ou "funcionando" sem ter executado; diga o que passou, falhou e não foi testado.
- **Uma pergunta por vez** ao usuário. Se ele disser "padrão", use o padrão sugerido.
- **Não** baixe nada de `www.gutenberg.org` por programa (só espelhos). **Não** invente IDs, anos, citações ou biografias.
- **Não** modernize ortografia. **Não** use `innerHTML` com texto de livro. **Não** introduza Tailwind, CSS-in-JS ou biblioteca de UI.
- **Não** apague o código antigo antes de o novo ter paridade comprovada.
- Registre toda decisão técnica em `DECISOES.md`.

---

## 18. Riscos e itens não verificados

| Item | Estado |
|---|---|
| Horas semanais do usuário | **Desconhecidas** `[SUPOSIÇÃO]`; o cronograma depende delas |
| IDs de 17 dos 25 livros (8 estão conferidos) | **Por resolver** na Fase 2; livro sem ID conferido sai do seed |
| *Úrsula* e direitos das edições modernas | **Não verificado**; Camada C |
| Versões de Java e Spring Boot | **A verificar na Fase 1**, em fonte oficial |
| Conteúdo e comportamento de `leitor-capitulos.js`, `baixar-livros.js`, CSS atual | **Não vistos** pelo autor deste plano; o agente inspeciona |
| Tamanho do repositório com os textos do seed | Estimativa de ~10 MB `[SUPOSIÇÃO]`; medir na Fase 2 |
| Testcontainers exige Docker | Pode atrapalhar o examinador; marcar como opcional |
| Claude não consegue executar Java/Maven/MySQL no ambiente dele (sem Maven Central e sem Docker) | O backend é escrito por Claude, **mas executado e testado na máquina do autor**; cada fase exige a saída de `mvnw.cmd test` |
| Escolha de JWT (em vez de sessão) | Decisão deste plano `[PROVÁVEL]`; registrar em `DECISOES.md` |
| Exigências do curso além dos três requisitos | **Nenhuma**, segundo o usuário; o print do enunciado tinha um item cortado |
| Curva de aprendizado (Spring e React não ensinados) | **Maior risco do prazo** `[PROVÁVEL]`; mitigado pelo catálogo reduzido, pelo gatilho de 04/11 e pelas perguntas de fim de fase |
| Aluno não conseguir explicar o código ao examinador | Risco real se o agente fizer tudo sozinho; mitigado pela seção 17 |
