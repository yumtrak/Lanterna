package br.com.lanterna.lanterna_api.conta;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

import br.com.lanterna.lanterna_api.erro.RequisicaoInvalidaException;

class ValidacaoTest {

    @Test
    void emailELimpoEPassaParaMinusculas() {
        assertEquals("ana@exemplo.com", Validacao.email("  Ana@Exemplo.COM "));
    }

    @Test
    void emailInvalidoELancaErro() {
        for (String ruim : new String[] {null, "", "ana", "ana@", "@x.com", "ana@x", "a na@x.com"}) {
            assertThrows(RequisicaoInvalidaException.class, () -> Validacao.email(ruim), "deveria recusar: " + ruim);
        }
    }

    @Test
    void nomeTemDe2a80Caracteres() {
        assertEquals("Ana", Validacao.nome("  Ana "));
        assertThrows(RequisicaoInvalidaException.class, () -> Validacao.nome("A"));
        assertThrows(RequisicaoInvalidaException.class, () -> Validacao.nome(null));
        assertThrows(RequisicaoInvalidaException.class, () -> Validacao.nome("x".repeat(81)));
    }

    @Test
    void senhaPrecisaDe8CaracteresLetraENumero() {
        Validacao.senha("senha1234", "ana@x.com"); // não lança
        assertThrows(RequisicaoInvalidaException.class, () -> Validacao.senha("curta1", null));
        assertThrows(RequisicaoInvalidaException.class, () -> Validacao.senha("somenteletras", null));
        assertThrows(RequisicaoInvalidaException.class, () -> Validacao.senha("123456789", null));
        assertThrows(RequisicaoInvalidaException.class, () -> Validacao.senha(null, null));
    }

    @Test
    void senhaNaoPodePassarDe72BytesNemSerOEmail() {
        assertThrows(RequisicaoInvalidaException.class, () -> Validacao.senha("a1" + "x".repeat(71), null)); // 73 bytes
        assertThrows(RequisicaoInvalidaException.class, () -> Validacao.senha("é1".repeat(30), null)); // 90 bytes (acento = 2)
        Validacao.senha("a1" + "x".repeat(70), null); // 72 bytes: ok
        assertThrows(RequisicaoInvalidaException.class, () -> Validacao.senha("ana1@x.com", "ANA1@x.com"));
    }
}
