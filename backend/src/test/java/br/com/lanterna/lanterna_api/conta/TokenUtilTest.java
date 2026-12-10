package br.com.lanterna.lanterna_api.conta;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class TokenUtilTest {

    @Test
    void tokenTemTamanhoEAlfabetoSeguroParaLinks() {
        String token = TokenUtil.gerar();
        assertEquals(43, token.length()); // 32 bytes em base64 sem preenchimento
        assertTrue(token.matches("[A-Za-z0-9_-]+"));
    }

    @Test
    void tokensNaoSeRepetem() {
        assertNotEquals(TokenUtil.gerar(), TokenUtil.gerar());
    }

    @Test
    void hashEEstavelTem64CaracteresENaoContemOToken() {
        String h = TokenUtil.hash("abc");
        assertEquals(h, TokenUtil.hash("abc"));
        assertEquals(64, h.length());
        assertEquals("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", h); // SHA-256 de "abc"
        assertNotEquals(TokenUtil.hash("abc"), TokenUtil.hash("abd"));
    }
}
