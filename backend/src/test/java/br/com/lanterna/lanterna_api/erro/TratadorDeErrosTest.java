package br.com.lanterna.lanterna_api.erro;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

/** Testes sem subir o Spring: conferem o formato JSON dos erros. */
class TratadorDeErrosTest {

    private final TratadorDeErros tratador = new TratadorDeErros();

    @Test
    void naoEncontradoDevolve404ComMensagem() {
        var r = tratador.naoEncontrado(new RecursoNaoEncontradoException("Livro não encontrado: x"));
        assertEquals(HttpStatus.NOT_FOUND, r.getStatusCode());
        assertEquals(404, r.getBody().status());
        assertEquals("Livro não encontrado: x", r.getBody().mensagem());
    }

    @Test
    void requisicaoInvalidaDevolve400() {
        var r = tratador.requisicaoInvalida(new RequisicaoInvalidaException("size deve estar entre 1 e 50."));
        assertEquals(HttpStatus.BAD_REQUEST, r.getStatusCode());
        assertEquals("Bad Request", r.getBody().erro());
    }

    @Test
    void naoAutenticadoDevolve401() {
        var r = tratador.naoAutenticado(new NaoAutenticadoException("E-mail ou senha incorretos."));
        assertEquals(HttpStatus.UNAUTHORIZED, r.getStatusCode());
        assertEquals(401, r.getBody().status());
    }

    @Test
    void conflitoDevolve409() {
        var r = tratador.conflito(new ConflitoException("Já existe uma conta com este e-mail."));
        assertEquals(HttpStatus.CONFLICT, r.getStatusCode());
        assertEquals("Conflict", r.getBody().erro());
    }
}
