package br.com.lanterna.lanterna_api.conta;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

/**
 * Tokens de sessão e de redefinição de senha: 32 bytes aleatórios (256 bits) de um gerador seguro.
 * O token vai para o usuário; no banco só fica o hash SHA-256 dele.
 */
public final class TokenUtil {

    private static final SecureRandom ALEATORIO = new SecureRandom();

    private TokenUtil() {
    }

    /** Texto aleatório seguro para usar em links e cabeçalhos (base64 "url safe", sem '=' no fim). */
    public static String gerar() {
        byte[] bytes = new byte[32];
        ALEATORIO.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    /** SHA-256 em hexadecimal (64 caracteres). Mesmo texto sempre dá o mesmo hash. */
    public static String hash(String token) {
        try {
            byte[] resumo = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(resumo);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 indisponível", e);
        }
    }
}
