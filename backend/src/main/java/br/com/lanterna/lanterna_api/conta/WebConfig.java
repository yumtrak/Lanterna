package br.com.lanterna.lanterna_api.conta;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Liga o porteiro (AuthInterceptor) apenas nas rotas que exigem login. */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final AuthInterceptor autenticacao;

    public WebConfig(AuthInterceptor autenticacao) {
        this.autenticacao = autenticacao;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registro) {
        registro.addInterceptor(autenticacao).addPathPatterns("/api/me", "/api/me/**", "/api/auth/logout");
    }
}
