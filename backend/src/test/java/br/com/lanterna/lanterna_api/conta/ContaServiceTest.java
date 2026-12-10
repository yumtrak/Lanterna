package br.com.lanterna.lanterna_api.conta;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import br.com.lanterna.lanterna_api.conta.ContaDtos.AlterarSenhaRequest;
import br.com.lanterna.lanterna_api.conta.ContaDtos.AtualizarPerfilRequest;
import br.com.lanterna.lanterna_api.conta.ContaDtos.EsqueciSenhaRequest;
import br.com.lanterna.lanterna_api.conta.ContaDtos.ExcluirContaRequest;
import br.com.lanterna.lanterna_api.conta.ContaDtos.LoginRequest;
import br.com.lanterna.lanterna_api.conta.ContaDtos.RedefinirSenhaRequest;
import br.com.lanterna.lanterna_api.conta.ContaDtos.RegistroRequest;
import br.com.lanterna.lanterna_api.conta.ContaDtos.SessaoResponse;
import br.com.lanterna.lanterna_api.conta.email.ConsoleEmailService;
import br.com.lanterna.lanterna_api.erro.ConflitoException;
import br.com.lanterna.lanterna_api.erro.NaoAutenticadoException;
import br.com.lanterna.lanterna_api.erro.RequisicaoInvalidaException;

/**
 * Teste de integração das contas: usa o MySQL real (do .env). O e-mail fica em modo "console" (nada é enviado)
 * e cada teste cria usuários "teste-...@exemplo.com", apagados no fim.
 */
@SpringBootTest(properties = "lanterna.email.modo=console")
class ContaServiceTest {

    private static final String SENHA = "senha1234";

    @Autowired ContaService conta;
    @Autowired ConsoleEmailService emails;
    @Autowired JdbcTemplate jdbc;

    String email;

    @BeforeEach
    void novoEmail() {
        email = "teste-" + UUID.randomUUID() + "@exemplo.com";
    }

    @AfterEach
    void limpar() {
        jdbc.update("DELETE FROM users WHERE email LIKE 'teste-%@exemplo.com'");
    }

    private SessaoResponse cadastrar() {
        return conta.registrar(new RegistroRequest("Ana Teste", email, SENHA, true));
    }

    private SessaoResponse logar(String senha) {
        return conta.entrar(new LoginRequest(email, senha));
    }

    /** O e-mail é enviado em segundo plano; espera até 3 s o link aparecer. */
    private String esperarLink(String destino) throws InterruptedException {
        for (int i = 0; i < 60; i++) {
            String link = emails.ultimoLink(destino);
            if (link != null) {
                return link;
            }
            Thread.sleep(50);
        }
        return null;
    }

    private static String tokenDoLink(String link) {
        return link.substring(link.indexOf("token=") + 6);
    }

    @Test
    void cadastroCriaContaEJaDevolveSessaoValida() {
        SessaoResponse s = cadastrar();
        assertNotNull(s.token());
        assertEquals(email, s.user().email());
        assertEquals(s.user().id(), conta.usuarioDaSessao(s.token()));
    }

    @Test
    void senhaNuncaFicaEmTextoPuroENemOTokenDaSessao() {
        SessaoResponse s = cadastrar();
        String hash = jdbc.queryForObject("SELECT password_hash FROM users WHERE email = ?", String.class, email);
        assertTrue(hash.startsWith("$2")); // formato do BCrypt
        assertTrue(!hash.contains(SENHA));
        Integer comTokenPuro = jdbc.queryForObject("SELECT COUNT(*) FROM sessions WHERE token_hash = ?", Integer.class, s.token());
        assertEquals(0, comTokenPuro.intValue());
    }

    @Test
    void emailRepetidoDeConflitoMesmoComMaiusculas() {
        cadastrar();
        assertThrows(ConflitoException.class,
                () -> conta.registrar(new RegistroRequest("Outra", email.toUpperCase(), SENHA, true)));
    }

    @Test
    void cadastroExigeDeclaracaoDe18Anos() {
        assertThrows(RequisicaoInvalidaException.class,
                () -> conta.registrar(new RegistroRequest("Ana Teste", email, SENHA, false)));
        assertThrows(RequisicaoInvalidaException.class,
                () -> conta.registrar(new RegistroRequest("Ana Teste", email, SENHA, null)));
    }

    @Test
    void cadastroRecusaSenhaFraca() {
        assertThrows(RequisicaoInvalidaException.class,
                () -> conta.registrar(new RegistroRequest("Ana Teste", email, "123", true)));
    }

    @Test
    void loginCertoFuncionaEErradoDaMesmaMensagemParaEmailInexistente() {
        cadastrar();
        assertNotNull(logar(SENHA).token());
        var senhaErrada = assertThrows(NaoAutenticadoException.class, () -> logar("outra-senha9"));
        var emailInexistente = assertThrows(NaoAutenticadoException.class,
                () -> conta.entrar(new LoginRequest("nao-existe-" + email, SENHA)));
        assertEquals(senhaErrada.getMessage(), emailInexistente.getMessage());
    }

    @Test
    void logoutInvalidaOToken() {
        SessaoResponse s = cadastrar();
        conta.sair(TokenUtil.hash(s.token()));
        assertThrows(NaoAutenticadoException.class, () -> conta.usuarioDaSessao(s.token()));
    }

    @Test
    void tokenInventadoOuSessaoExpiradaDa401() {
        assertThrows(NaoAutenticadoException.class, () -> conta.usuarioDaSessao("token-inventado"));
        SessaoResponse s = cadastrar();
        jdbc.update("UPDATE sessions SET expires_at = DATE_SUB(NOW(), INTERVAL 1 MINUTE) WHERE user_id = ?", s.user().id());
        assertThrows(NaoAutenticadoException.class, () -> conta.usuarioDaSessao(s.token()));
    }

    @Test
    void atualizarPerfilTrocaNomeEEmail() {
        SessaoResponse s = cadastrar();
        String novo = "teste-" + UUID.randomUUID() + "@exemplo.com";
        var u = conta.atualizarPerfil(s.user().id(), new AtualizarPerfilRequest("Ana Maria", novo));
        assertEquals("Ana Maria", u.name());
        assertEquals(novo, u.email());
        assertEquals("Ana Maria", conta.perfil(s.user().id()).name());
    }

    @Test
    void atualizarPerfilParaEmailDeOutraContaDaConflito() {
        SessaoResponse a = cadastrar();
        String outro = "teste-" + UUID.randomUUID() + "@exemplo.com";
        conta.registrar(new RegistroRequest("Bia", outro, SENHA, true));
        assertThrows(ConflitoException.class,
                () -> conta.atualizarPerfil(a.user().id(), new AtualizarPerfilRequest("Ana", outro)));
    }

    @Test
    void alterarSenhaExigeASenhaAtualEEncerraAsOutrasSessoes() {
        SessaoResponse atual = cadastrar();
        SessaoResponse outra = logar(SENHA);
        long id = atual.user().id();

        assertThrows(RequisicaoInvalidaException.class,
                () -> conta.alterarSenha(id, TokenUtil.hash(atual.token()), new AlterarSenhaRequest("errada123", "nova-senha9")));

        conta.alterarSenha(id, TokenUtil.hash(atual.token()), new AlterarSenhaRequest(SENHA, "nova-senha9"));

        assertEquals(id, conta.usuarioDaSessao(atual.token())); // a sessão atual continua
        assertThrows(NaoAutenticadoException.class, () -> conta.usuarioDaSessao(outra.token())); // as outras caem
        assertThrows(NaoAutenticadoException.class, () -> logar(SENHA)); // a senha antiga não vale mais
        assertNotNull(logar("nova-senha9").token());
    }

    @Test
    void excluirContaExigeSenhaEApagaTudo() {
        SessaoResponse s = cadastrar();
        assertThrows(RequisicaoInvalidaException.class,
                () -> conta.excluirConta(s.user().id(), new ExcluirContaRequest("errada123")));
        conta.excluirConta(s.user().id(), new ExcluirContaRequest(SENHA));
        assertThrows(NaoAutenticadoException.class, () -> conta.usuarioDaSessao(s.token()));
        assertThrows(NaoAutenticadoException.class, () -> logar(SENHA));
    }

    @Test
    void esqueciSenhaEnviaLinkEORedefinirFuncionaUmaVezSo() throws InterruptedException {
        SessaoResponse antiga = cadastrar();
        conta.esqueciSenha(new EsqueciSenhaRequest(email));
        String link = esperarLink(email);
        assertNotNull(link);
        assertTrue(link.contains("/redefinir-senha?token="));
        String token = tokenDoLink(link);

        conta.redefinirSenha(new RedefinirSenhaRequest(token, "senha-nova99"));

        assertNotNull(logar("senha-nova99").token());
        assertThrows(NaoAutenticadoException.class, () -> logar(SENHA));
        assertThrows(NaoAutenticadoException.class, () -> conta.usuarioDaSessao(antiga.token())); // sessões antigas caem
        assertThrows(RequisicaoInvalidaException.class,
                () -> conta.redefinirSenha(new RedefinirSenhaRequest(token, "outra-senha99"))); // uso único
    }

    @Test
    void esqueciSenhaDeEmailInexistenteNaoDaErroNemEnviaNada() {
        String fantasma = "teste-" + UUID.randomUUID() + "@exemplo.com";
        conta.esqueciSenha(new EsqueciSenhaRequest(fantasma)); // não lança
        assertNull(emails.ultimoLink(fantasma));
    }

    @Test
    void tokenDeRedefinicaoExpiradoOuInventadoEhRecusado() throws InterruptedException {
        cadastrar();
        conta.esqueciSenha(new EsqueciSenhaRequest(email));
        String token = tokenDoLink(esperarLink(email));
        jdbc.update("UPDATE password_reset_tokens SET expires_at = DATE_SUB(NOW(), INTERVAL 1 MINUTE) WHERE user_id = (SELECT id FROM users WHERE email = ?)", email);
        assertThrows(RequisicaoInvalidaException.class,
                () -> conta.redefinirSenha(new RedefinirSenhaRequest(token, "senha-nova99")));
        assertThrows(RequisicaoInvalidaException.class,
                () -> conta.redefinirSenha(new RedefinirSenhaRequest("inventado", "senha-nova99")));
    }

    @Test
    void senhaFracaNaRedefinicaoNaoGastaOToken() throws InterruptedException {
        cadastrar();
        conta.esqueciSenha(new EsqueciSenhaRequest(email));
        String token = tokenDoLink(esperarLink(email));
        assertThrows(RequisicaoInvalidaException.class, () -> conta.redefinirSenha(new RedefinirSenhaRequest(token, "123")));
        conta.redefinirSenha(new RedefinirSenhaRequest(token, "senha-nova99")); // o token continua valendo
    }

    @Test
    void doisPedidosSeguidosNaoGeramDoisLinks() throws InterruptedException {
        cadastrar();
        conta.esqueciSenha(new EsqueciSenhaRequest(email));
        String primeiro = esperarLink(email);
        conta.esqueciSenha(new EsqueciSenhaRequest(email)); // dentro de 1 minuto: ignorado
        Thread.sleep(300);
        assertEquals(primeiro, emails.ultimoLink(email));
        conta.redefinirSenha(new RedefinirSenhaRequest(tokenDoLink(primeiro), "senha-nova99")); // o 1º segue válido
    }
}
