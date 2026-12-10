package br.com.lanterna.lanterna_api.conta;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.CompletableFuture;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import br.com.lanterna.lanterna_api.conta.ContaDtos.AlterarSenhaRequest;
import br.com.lanterna.lanterna_api.conta.ContaDtos.AtualizarPerfilRequest;
import br.com.lanterna.lanterna_api.conta.ContaDtos.EsqueciSenhaRequest;
import br.com.lanterna.lanterna_api.conta.ContaDtos.ExcluirContaRequest;
import br.com.lanterna.lanterna_api.conta.ContaDtos.LoginRequest;
import br.com.lanterna.lanterna_api.conta.ContaDtos.RedefinirSenhaRequest;
import br.com.lanterna.lanterna_api.conta.ContaDtos.RegistroRequest;
import br.com.lanterna.lanterna_api.conta.ContaDtos.SessaoResponse;
import br.com.lanterna.lanterna_api.conta.ContaDtos.UsuarioResponse;
import br.com.lanterna.lanterna_api.conta.email.EmailService;
import br.com.lanterna.lanterna_api.erro.ConflitoException;
import br.com.lanterna.lanterna_api.erro.NaoAutenticadoException;
import br.com.lanterna.lanterna_api.erro.RequisicaoInvalidaException;

/**
 * O CRUD da conta (cadastrar, ver, editar, excluir), o login com sessão guardada no banco
 * e a redefinição de senha por e-mail. Toda consulta usa "?" (parâmetros): nada é colado no SQL.
 */
@Service
public class ContaService {

    private static final Logger log = LoggerFactory.getLogger(ContaService.class);
    private static final int MINUTOS_VALIDADE_REDEFINICAO = 30;
    private static final int SEGUNDOS_ENTRE_PEDIDOS = 60;
    private static final String MSG_LINK_INVALIDO = "Link inválido ou expirado. Peça um novo link em \"Esqueci minha senha\".";

    private final JdbcTemplate jdbc;
    private final EmailService email;
    private final int diasSessao;
    private final String urlFrontend;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    // Hash de uma senha qualquer: usado para o login gastar o mesmo tempo quando o e-mail não existe.
    private final String hashFalso = encoder.encode("senha-falsa-apenas-para-igualar-o-tempo-1");

    public ContaService(JdbcTemplate jdbc, EmailService email,
                        @Value("${lanterna.sessao.dias:7}") int diasSessao,
                        @Value("${lanterna.frontend-url:http://localhost:5173}") String urlFrontend) {
        this.jdbc = jdbc;
        this.email = email;
        this.diasSessao = diasSessao;
        this.urlFrontend = urlFrontend.endsWith("/") ? urlFrontend.substring(0, urlFrontend.length() - 1) : urlFrontend;
    }

    private record Credencial(long id, String nome, String senhaHash) {
    }

    // ---------- Create: cadastro ----------

    public SessaoResponse registrar(RegistroRequest r) {
        exigir(r);
        String nome = Validacao.nome(r.name());
        String emailLimpo = Validacao.email(r.email());
        Validacao.senha(r.password(), emailLimpo);
        if (!Boolean.TRUE.equals(r.adult())) {
            throw new RequisicaoInvalidaException("Para criar a conta, confirme que você tem 18 anos ou mais.");
        }
        try {
            jdbc.update("INSERT INTO users (name, email, password_hash, adult_declared_at) VALUES (?, ?, ?, NOW())",
                    nome, emailLimpo, encoder.encode(r.password()));
        } catch (DuplicateKeyException e) { // a restrição UNIQUE do banco é a garantia final contra e-mail repetido
            throw new ConflitoException("Já existe uma conta com este e-mail.");
        }
        SessaoResponse sessao = criarSessao(idPorEmail(emailLimpo));

        // Envia e-mail de boas-vindas em segundo plano (não bloqueia a resposta)
        CompletableFuture.runAsync(() -> {
            try {
                email.enviarBoasVindas(emailLimpo, nome);
            } catch (Exception e) {
                log.error("Falha ao enviar e-mail de boas-vindas para {}", emailLimpo, e);
            }
        });

        return sessao;
    }

    // ---------- Login e sessão ----------

    public SessaoResponse entrar(LoginRequest r) {
        exigir(r);
        String emailLimpo = r.email() == null ? "" : r.email().trim().toLowerCase();
        String senha = r.password() == null ? "" : r.password();
        List<Credencial> achados = buscarCredencial(emailLimpo);
        boolean ok;
        if (achados.isEmpty()) {
            senhaConfere(senha, hashFalso); // gasta o mesmo tempo, para não revelar se o e-mail existe
            ok = false;
        } else {
            ok = senhaConfere(senha, achados.get(0).senhaHash());
        }
        if (!ok) {
            throw new NaoAutenticadoException("E-mail ou senha incorretos."); // mesma mensagem nos dois casos
        }
        limparExpirados();
        return criarSessao(achados.get(0).id());
    }

    /** Descobre de quem é a sessão. Lança 401 se o token não existe ou já expirou. */
    public long usuarioDaSessao(String token) {
        List<Long> ids = jdbc.query("SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > NOW()",
                (rs, i) -> rs.getLong(1), TokenUtil.hash(token));
        if (ids.isEmpty()) {
            throw new NaoAutenticadoException("Sua sessão expirou. Entre novamente.");
        }
        return ids.get(0);
    }

    public void sair(String tokenHash) {
        jdbc.update("DELETE FROM sessions WHERE token_hash = ?", tokenHash);
    }

    // ---------- Read / Update / Delete: a própria conta ----------

    public UsuarioResponse perfil(long userId) {
        List<UsuarioResponse> achados = jdbc.query("SELECT id, name, email, created_at FROM users WHERE id = ?",
                (rs, i) -> new UsuarioResponse(rs.getLong("id"), rs.getString("name"), rs.getString("email"),
                        rs.getObject("created_at", java.time.LocalDateTime.class)),
                userId);
        if (achados.isEmpty()) {
            throw new NaoAutenticadoException("Sua sessão expirou. Entre novamente.");
        }
        return achados.get(0);
    }

    public UsuarioResponse atualizarPerfil(long userId, AtualizarPerfilRequest r) {
        exigir(r);
        String nome = Validacao.nome(r.name());
        String emailLimpo = Validacao.email(r.email());
        try {
            jdbc.update("UPDATE users SET name = ?, email = ? WHERE id = ?", nome, emailLimpo, userId);
        } catch (DuplicateKeyException e) {
            throw new ConflitoException("Já existe uma conta com este e-mail.");
        }
        return perfil(userId);
    }

    /** Troca a senha. Encerra as OUTRAS sessões (a atual continua), para quem roubou um token perder o acesso. */
    public void alterarSenha(long userId, String tokenHashAtual, AlterarSenhaRequest r) {
        exigir(r);
        if (!senhaDoUsuarioConfere(userId, r.currentPassword())) {
            throw new RequisicaoInvalidaException("Senha atual incorreta.");
        }
        Validacao.senha(r.newPassword(), perfil(userId).email());
        if (r.newPassword().equals(r.currentPassword())) {
            throw new RequisicaoInvalidaException("A nova senha precisa ser diferente da atual.");
        }
        jdbc.update("UPDATE users SET password_hash = ? WHERE id = ?", encoder.encode(r.newPassword()), userId);
        jdbc.update("DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?", userId, tokenHashAtual);
    }

    /** Exclui a conta e, em cascata (regra do banco), sessões e tokens. Exige a senha. */
    public void excluirConta(long userId, ExcluirContaRequest r) {
        exigir(r);
        if (!senhaDoUsuarioConfere(userId, r.password())) {
            throw new RequisicaoInvalidaException("Senha incorreta. A conta não foi excluída.");
        }
        jdbc.update("DELETE FROM users WHERE id = ?", userId);
    }

    // ---------- "Esqueci minha senha" ----------

    /**
     * Sempre termina "sem erro", exista ou não a conta: assim ninguém descobre quais e-mails estão cadastrados.
     * O e-mail é enviado em segundo plano para o tempo de resposta também não revelar nada.
     */
    public void esqueciSenha(EsqueciSenhaRequest r) {
        exigir(r);
        String emailLimpo = Validacao.email(r.email());
        List<Credencial> achados = buscarCredencial(emailLimpo);
        if (achados.isEmpty()) {
            log.info("Redefinição de senha: pedido ignorado (nenhuma conta com esse e-mail).");
            return;
        }
        Credencial conta = achados.get(0);
        Integer recentes = jdbc.queryForObject(
                "SELECT COUNT(*) FROM password_reset_tokens WHERE user_id = ? AND created_at > DATE_SUB(NOW(), INTERVAL ? SECOND)",
                Integer.class, conta.id(), SEGUNDOS_ENTRE_PEDIDOS);
        if (recentes != null && recentes > 0) {
            log.info("Redefinição de senha: pedido ignorado (já houve um pedido para esta conta há menos de {} s).", SEGUNDOS_ENTRE_PEDIDOS);
            return; // no máximo um pedido por minuto por conta (evita encher a caixa de e-mail de alguém)
        }
        jdbc.update("DELETE FROM password_reset_tokens WHERE user_id = ? AND used_at IS NULL", conta.id());
        String token = TokenUtil.gerar();
        jdbc.update("INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))",
                conta.id(), TokenUtil.hash(token), MINUTOS_VALIDADE_REDEFINICAO);
        String link = urlFrontend + "/redefinir-senha?token=" + token;
        CompletableFuture.runAsync(() -> {
            try {
                email.enviarRedefinicao(emailLimpo, conta.nome(), link);
            } catch (Exception e) {
                log.error("Falha ao enviar o e-mail de redefinição de senha", e);
            }
        });
    }

    /** Usa o token do e-mail (uso único, 30 minutos), troca a senha e encerra TODAS as sessões da conta. */
    public void redefinirSenha(RedefinirSenhaRequest r) {
        exigir(r);
        String token = r.token() == null ? "" : r.token().trim();
        Validacao.senha(r.newPassword(), null); // valida antes de "gastar" o token
        if (token.isEmpty()) {
            throw new RequisicaoInvalidaException(MSG_LINK_INVALIDO);
        }
        String hash = TokenUtil.hash(token);
        // "Reserva" o token com um UPDATE condicional: se dois pedidos chegarem juntos, só um consegue (n == 1).
        int reservado = jdbc.update(
                "UPDATE password_reset_tokens SET used_at = NOW() WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW()", hash);
        if (reservado != 1) {
            throw new RequisicaoInvalidaException(MSG_LINK_INVALIDO);
        }
        long userId = jdbc.query("SELECT user_id FROM password_reset_tokens WHERE token_hash = ?", (rs, i) -> rs.getLong(1), hash).get(0);
        jdbc.update("UPDATE users SET password_hash = ? WHERE id = ?", encoder.encode(r.newPassword()), userId);
        jdbc.update("DELETE FROM sessions WHERE user_id = ?", userId);
    }

    // ---------- auxiliares ----------

    private static void exigir(Object corpo) {
        if (corpo == null) {
            throw new RequisicaoInvalidaException("Corpo da requisição ausente.");
        }
    }

    private List<Credencial> buscarCredencial(String emailLimpo) {
        return jdbc.query("SELECT id, name, password_hash FROM users WHERE email = ?",
                (rs, i) -> new Credencial(rs.getLong("id"), rs.getString("name"), rs.getString("password_hash")), emailLimpo);
    }

    private long idPorEmail(String emailLimpo) {
        return buscarCredencial(emailLimpo).get(0).id();
    }

    /** O BCrypt só considera 72 bytes; acima disso a senha nunca confere (e evita erro de bibliotecas mais novas). */
    private boolean senhaConfere(String senha, String hash) {
        if (senha.getBytes(StandardCharsets.UTF_8).length > 72) {
            return false;
        }
        return encoder.matches(senha, hash);
    }

    private boolean senhaDoUsuarioConfere(long userId, String senha) {
        List<String> hashes = jdbc.query("SELECT password_hash FROM users WHERE id = ?", (rs, i) -> rs.getString(1), userId);
        return senha != null && !hashes.isEmpty() && senhaConfere(senha, hashes.get(0));
    }

    private SessaoResponse criarSessao(long userId) {
        String token = TokenUtil.gerar();
        jdbc.update("INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? DAY))",
                userId, TokenUtil.hash(token), diasSessao);
        return new SessaoResponse(token, perfil(userId));
    }

    private void limparExpirados() {
        jdbc.update("DELETE FROM sessions WHERE expires_at < NOW()");
        jdbc.update("DELETE FROM password_reset_tokens WHERE expires_at < DATE_SUB(NOW(), INTERVAL 1 DAY)");
    }
}
