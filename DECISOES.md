# Decisões técnicas do Lanterna

Registro curto de cada decisão, com data e motivo. Atualize sempre que mudar algo.

## Versões (verificadas em 18/10/2026)

| Item | Escolha | Motivo / fonte |
|---|---|---|
| Spring Boot | **4.1.1** (estável atual; a 4.2 está em pré-lançamento e **não** será usada no projeto) | Duas fontes públicas concordam (versão de 21/08/2026). A 4.1.0 era a anterior |
| Java | **21 (LTS)** | É a versão já instalada na máquina do autor (Temurin 21.0.12.1). O Spring Boot 4.1 exige Java 17 ou superior. O Java 25 é o LTS mais novo, mas **não** é necessário |
| Maven | **Maven Wrapper (`mvnw`)** | O autor não tem Maven instalado; o wrapper baixa a versão certa sozinho |
| Node / npm (dev) | Node 24.15 / npm 12.2 (máquina do autor) | Já instalados |
| React | 19.3.1 · React Router 7.18.4 · Vite 8.3.4 · Vitest 5.0.5 | Versões **exatas** fixadas no `package-lock.json` |
| Banco | MySQL 8 (local, instalado no PC); Docker opcional | O autor não tem Docker |

## Decisões

- **Fontes locais** (`@fontsource`): Fraunces e Instrument Sans. Motivo: LGPD (não envia o IP ao Google) e funciona offline para quem avaliar.
- **Proxy do Vite** em `/api` → `http://localhost:8080`: evita CORS no desenvolvimento.
- **Flyway** para o esquema do banco; `spring.jpa.hibernate.ddl-auto=validate`.
- **Segredos fora do Git**: `.env` e `.claude/` no `.gitignore`.
- **Código antigo** em `legado/`, só para consulta e reaproveitamento (CSS, `leitor-capitulos.js`, importador).

## Fase 2 (18/10/2026)

- **Seed por migrações repetíveis do Flyway** (`R__*.sql`), geradas por `tools/importador/importar.mjs`, em vez de um seeder em Java. Motivos: o examinador não depende de internet; o backend não precisa de código para ler JSON (menos risco); é idempotente (`upsert` por `slug`). O texto vai em **base64** (sem problemas de escape e sem conflito com `${...}` do Flyway).
- **Chave natural do livro = `slug`** (não o ID do Gutenberg), porque O Guarani tem 2 IDs (67724 + 67725).
- **Licença:** o cache do legado já veio sem cabeçalho/rodapé do Gutenberg. Para trazer o aviso completo, rode `node tools/importador/importar.mjs --baixar` (precisa de internet).
- **Bios dos autores** foram escritas por nós e estão sujeitas a conferência; Wikidata/IDs ficam nulos até serem verificados.

## Fase 3 (19/10/2026)

- **Livros identificados por slug** na API e nas rotas (`/api/books/dom-casmurro`), não por id numérico: o id do banco pode variar entre máquinas, o slug é estável.
- **JdbcTemplate (SQL direto) em vez de JPA** no catálogo: é só leitura, não há entidades para manter e o SQL fica visível. O Hibernate segue em `validate`.
- **Erros em JSON único** (`status`, `erro`, `mensagem`); `size` máximo 50; sem stack trace (`server.error.include-*=never`).
- **Testes de integração** usam o MySQL real do `.env` (sem Testcontainers, que exigiria Docker).
- **Verificação:** o Java da Fase 3 foi conferido só contra *stubs* do Spring (tipos e sintaxe). A execução real depende do `mvnw.cmd test` na máquina do autor.

## Fase 4a (21/10/2026)

- **Home em React com o CSS do legado copiado** (`frontend/src/estilos/style.css`), então o visual vem igual; só o JavaScript foi reescrito.
- **Cor da capa (`--matiz`) derivada do slug** do livro (função `matizDoSlug`): estável e sem coluna nova no banco. As 4 capas antigas mudam de cor em relação ao legado.
- **Busca com espera de 350 ms** depois de parar de digitar, e também ao enviar o formulário. Categorias (chips) vêm de `/api/categories`.
- **Fica para a Fase 4b:** o arco de livros em leque, o vento (canvas) e as estrelas. Enquanto isso, a home usa só o modo lista.
- **Removido do produto:** botão "Buscar no Project Gutenberg", link "Assistente" e as fontes extras do rodapé (só o Gutenberg é usado de fato).

## Fase 5 (21/10/2026)

- **O leitor é uma página separada** (`leitor.html?livro=<slug>`, segunda entrada do Vite), não uma rota da home. Motivo: o CSS do leitor e o da home usam as mesmas classes (`.marca`, `.so-leitor`, `body`…) com estilos diferentes; juntos num só pacote um estragaria o outro. Conferido no build: cada página carrega só o seu CSS.
- **Detector de capítulos reaproveitado** do legado (`src/leitor/capitulos.js`, só mudou a exportação) e coberto por testes com textos reais.
- **Fallback por partes:** se o detector achar menos de 2 capítulos, ou capítulos com média acima de 45 mil caracteres (caso do *Papéis Avulsos*), o texto é dividido em "Parte 1, 2…" de ~12 mil caracteres, sempre em início de parágrafo.
- **Posição de leitura = deslocamento em caracteres** do primeiro parágrafo visível (`data-inicio`), salva 250 ms depois da rolagem parar. Nunca por pixel ou página.
- **localStorage:** `lanterna:v2:preferencias`, `lanterna:v2:posicao:<slug>`, `lanterna:v2:marcadores:<slug>`. Sem compatibilidade com as chaves do legado (usavam o ID numérico do Gutenberg).
- **Tema/tamanho/espaçamento** ficam na classe e nas variáveis CSS do `<body>`: mudar não redesenha os parágrafos.
- **Texto de livro nunca vira HTML:** parágrafos são nós de texto do React; itálico `_assim_` vira `<em>`.
- **Fica de fora (Camada C):** ambiente animado (céu com estrelas), painel de configurações com "Ambiente", botões de rolagem. **Fica para a Fase 6:** sincronizar posição e marcadores com o servidor.

## Fase 6a: contas, sessão e "Esqueci minha senha" (backend)

- **Exigência nova do curso: 3 CRUDs.** Propostos: (1) conta de usuário, (2) estantes de leitura, (3) marcadores com anotação. Este pacote entrega o CRUD da conta; os outros dois vêm depois.
- **Sessão por token opaco guardado no banco** (tabela `sessions`), não JWT. Motivo: menos peças que podem quebrar, e o logout/redefinição de senha derrubam a sessão de verdade. O token tem 256 bits aleatórios e **só o hash SHA-256 é guardado**.
- **Senha com BCrypt**, 8 a 72 bytes, com letra e número. O BCrypt ignora tudo depois de 72 bytes, então senhas maiores são recusadas em vez de cortadas.
- **Só `spring-security-crypto` (BCrypt)**, sem o Spring Security completo. A proteção das rotas é um `HandlerInterceptor` em `/api/me/**` e `/api/auth/logout`.
- **Esqueci minha senha:** token de 256 bits, **uso único, validade de 30 minutos**, no máximo 1 pedido por minuto por conta, só o hash fica no banco. Resposta **idêntica** exista a conta ou não, e o envio do e-mail é em segundo plano, para nem a mensagem nem o tempo revelarem quais e-mails estão cadastrados. Trocar ou redefinir a senha **encerra as outras sessões**.
- **E-mail com dois modos** (`EMAIL_MODO`): `console` (padrão; o link aparece no log da API, sem configuração, serve para o examinador) e `smtp` (envio real, ex.: Gmail com senha de app).
- **Login com mensagem única** ("E-mail ou senha incorretos.") e com tempo igualado quando o e-mail não existe.
- **Limitações conhecidas** (devem ir para o README): sem limite de tentativas de login, sem verificação do e-mail no cadastro, a declaração de 18 anos é autodeclaração, o token fica no `localStorage` do navegador.
- **Verificação:** o Java foi conferido contra *stubs* do Spring e a lógica pura (hash, token, validação) foi executada de verdade. O restante exige o MySQL e fica ⚪ até `mvnw.cmd test` e `tools\verificar-contas.ps1` rodarem na máquina do autor.

## Fase 6b: telas de conta (frontend)

- **Rotas novas na home (React Router):** `/entrar`, `/cadastro`, `/esqueci-senha`, `/redefinir-senha?token=...` (é o link do e-mail) e `/conta`. O leitor continua sendo uma página separada.
- **`AuthProvider`** guarda quem está logado para o site todo. Ao abrir, se há token salvo, pergunta `GET /api/me`. Só apaga o token em caso de **401**; se o backend estiver apenas desligado, o token é mantido.
- **Mesmas regras de senha/e-mail/nome no formulário e no backend.** O backend continua sendo quem decide; o formulário só evita idas desnecessárias à API.
- **Erros da API** aparecem com a mensagem em português vinda do backend. Backend desligado vira "Confira se a API está ligada".
- **`/conta`** é protegida: sem login, leva a `/entrar` e volta depois do login. Sair e excluir levam à home.
- **Testes:** `src/testes/apiFalsa.jsx` simula o backend (rotas, status e corpos) para testar as telas sem precisar da API.

## Fase 7a: estantes de leitura e marcadores (backend) — CRUDs 2 e 3

- **Os 3 CRUDs do projeto:** (1) conta de usuário, (2) estantes de leitura, (3) marcadores com anotação. Escolhidos por se encaixarem no Lanterna sem tocar nas restrições do enunciado (nada de publicação de livros por usuários, nem painel de administração do catálogo).
- **Tudo pertence a um usuário e fica sob `/api/me/**`**, protegido pelo mesmo `AuthInterceptor` da conta. **Recurso de outra pessoa responde 404** (não 403), para não revelar que ele existe.
- **Estantes:** até 20 por usuário, nome único por usuário (sem diferenciar maiúscula/acento), até 200 livros por estante. Adicionar o mesmo livro duas vezes não duplica. `GET /api/me/shelves?book=slug` marca em quais estantes o livro já está.
- **Marcadores:** até 200 por usuário; rótulo (80) e nota (500) opcionais. A **posição fixa** (`charOffset`, em caracteres do texto): editar só muda rótulo e nota. O `chapterIndex` é só uma dica, porque os capítulos são calculados no navegador.
- **Exclusões em cascata no banco:** apagar a estante leva os vínculos (o livro continua no acervo); apagar a conta leva estantes e marcadores.
- **Verificação:** Java conferido contra *stubs*; a execução real depende de `mvnw.cmd test` (esperado: 63 testes) e de `tools\verificar-crud.ps1` na máquina do autor.

## Fase 7b: telas de estantes e marcadores (frontend)

- **Estantes (CRUD 2):** `/estantes` (criar, renomear, excluir) e `/estantes/:id` (livros da estante, tirar livro, editar e excluir a estante). No acervo, quem está logado vê **"＋ Estante"** em cada livro: abre uma janela com as estantes marcáveis e a opção de criar uma nova já com o livro dentro.
- **Marcadores (CRUD 3):** no **leitor**, o botão ♧ guarda posição, rótulo e nota na conta (editar e excluir ali mesmo); a página `/marcadores` lista os de todos os livros, com "Abrir no leitor" (`leitor.html?livro=...&posicao=<caracteres>`).
- **Sem login, o leitor continua funcionando:** os marcadores simples ficam só no navegador (modo local) e o painel convida a entrar na conta. Se a sessão vencer (401), o painel volta sozinho ao modo local. (Substituído na Fase 8c: agora é preciso estar logado para ler.)
- **A posição vale mais que o número do capítulo:** ao abrir um marcador, o capítulo é recalculado a partir da posição em caracteres, porque os capítulos são detectados no navegador.
- **Telas protegidas** por `ExigeLogin`: sem login, vão para `/entrar` e voltam depois.
- **Testes:** 22 novos. Foi feito um *teste de mutação* manual (estragar o código de propósito) em 3 pontos, e os testes falharam nos 3, como deveriam.

## Fase 8a: resenhas (backend) — CRUD 4 e leitura do enunciado

- **O enunciado oficial (PDF) exige "pelo menos 3 CRUDs completos": criar, LISTAR, atualizar e remover, todos pela interface.** A conta de usuário só tem "ver o próprio perfil", sem uma lista de registros; por isso ela passa a ser um CRUD **extra**, e os 3 que valem sem discussão são **estantes, marcadores e resenhas**.
- **Resenhas:** nota de 1 a 5, título opcional e texto (até 2000). **Uma resenha por pessoa por livro** (para mudar, edita). A **leitura é pública** (`GET /api/books/{slug}/reviews`, com contagem e média); criar, editar e excluir exigem login e só valem para as **próprias** resenhas (de outra pessoa: 404).
- **Privacidade:** a lista pública mostra **só o primeiro nome** de quem escreveu.
- **Limitação conhecida (README):** não há moderação de conteúdo; o texto é sempre exibido como texto puro (nunca HTML).
- **Scripts de teste que criam contas agora exigem `-ModoConsole`:** em modo brevo/smtp eles disparariam e-mails reais para endereços que não existem (gasta cota e pode suspender a conta de e-mail).

## Fase 8b: resenhas (telas), página do livro e "Sobre o projeto"

- **Resenhas (CRUD 4) pela interface:** a página **`/livro/:slug`** mostra o livro, o autor, a nota média e as resenhas de todos; quem tem conta escreve, edita e exclui a **sua** (exclusão com confirmação). **`/resenhas`** lista todas as resenhas da pessoa. O título de cada card do acervo agora leva à página do livro.
- **Kit de interface reutilizável** (exigência de componentização do enunciado): `Botao`, `Alerta`, `CampoTexto`, `Modal`, `Secao` (em `componentes/ui/`), `Rodape`, `Estrelas`, `FormularioResenha`, `ItemResenha`. `AdicionarEstante` já usa o `Modal`. As páginas antigas serão migradas para o kit na próxima etapa.
- **"Sobre o projeto" (`/projeto`)** responde ao que o enunciado pede (problema, ODS, público-alvo, impacto) e foi escrita **sem números inventados**.
- **Descoberta importante da pesquisa:** em abril de 2026 o MEC lançou o **MEC Livros** (login gov.br, leitor integrado, inclui obras do antigo Domínio Público). Portanto o argumento do Lanterna **não pode ser "falta acesso gratuito"**; é a **experiência de ler** (sem login, capítulos, posição guardada) e os recursos de organização e comunidade (estantes, marcadores com nota, resenhas). A página do projeto foi escrita assim.
- **Testes:** 19 novos. Teste de mutação manual em 4 pontos (validação da nota, formulário duplicado, papel do alerta, exclusão sem confirmação): os testes falharam em todos.

## Fase 8c: leitura só para quem está logado
- **Decisão do autor (28/11/2026):** o leitor só abre para quem está logado; visitante navega pelo acervo e é levado ao login ao tentar ler.
- **Onde é aplicada:** `frontend/src/leitor/Leitor.jsx:17-35` — o componente `Leitor` usa `useAuth()` (que valida a sessão via `GET /api/me` no `AuthContext`) e, se `usuario` for nulo, redireciona com `window.location.href = \`/entrar?next=${encodeURIComponent(window.location.href)}\``.
- **Ressalva:** a regra vale na interface; `GET /api/books/{slug}/content` continua aberto (textos de domínio público). Registrada como limitação.
- **Efeito:** o diferencial "ler sem login" deixou de valer (o MEC Livros também exige login); o diferencial passa a ser a experiência de leitura e os recursos de organização e comunidade.
