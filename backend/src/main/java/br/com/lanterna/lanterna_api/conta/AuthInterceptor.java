package br.com.lanterna.lanterna_api.conta;

import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import br.com.lanterna.lanterna_api.erro.NaoAutenticadoException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * "Porteiro" das rotas protegidas (/api/me/** e /api/auth/logout): antes de o controller rodar,
 * lê "Authorization: Bearer <token>", confere a sessão no banco e anota quem é o usuário na requisição.
 */
@Component
public class AuthInterceptor implements HandlerInterceptor {

    public static final String ATRIBUTO_USUARIO = "lanterna.usuarioId";
    public static final String ATRIBUTO_TOKEN_HASH = "lanterna.tokenHash";

    private final ContaService conta;

    public AuthInterceptor(ContaService conta) {
        this.conta = conta;
    }

    @Override
    public boolean preHandle(HttpServletRequest requisicao, HttpServletResponse resposta, Object handler) {
        String cabecalho = requisicao.getHeader("Authorization");
        if (cabecalho == null || !cabecalho.startsWith("Bearer ") || cabecalho.length() < 8) {
            throw new NaoAutenticadoException("É preciso entrar na sua conta.");
        }
        String token = cabecalho.substring(7).trim();
        long usuarioId = conta.usuarioDaSessao(token); // lança 401 se inválido
        requisicao.setAttribute(ATRIBUTO_USUARIO, usuarioId);
        requisicao.setAttribute(ATRIBUTO_TOKEN_HASH, TokenUtil.hash(token));
        return true;
    }
}
