package br.com.lanterna.lanterna_api.conta;

import java.nio.charset.StandardCharsets;
import java.util.regex.Pattern;

import br.com.lanterna.lanterna_api.erro.RequisicaoInvalidaException;

/** Regras de validação de nome, e-mail e senha. Cada método devolve o valor limpo ou lança erro 400. */
public final class Validacao {

    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$");

    private Validacao() {
    }

    public static String nome(String valor) {
        String nome = valor == null ? "" : valor.trim();
        if (nome.length() < 2 || nome.length() > 80) {
            throw new RequisicaoInvalidaException("Informe seu nome (de 2 a 80 caracteres).");
        }
        return nome;
    }

    /** Tira espaços e passa para minúsculas, para "Ana@x.com" e "ana@x.com" serem a mesma conta. */
    public static String email(String valor) {
        String email = valor == null ? "" : valor.trim().toLowerCase();
        if (email.length() > 254 || !EMAIL.matcher(email).matches()) {
            throw new RequisicaoInvalidaException("Informe um e-mail válido.");
        }
        return email;
    }

    /**
     * Mínimo 8 caracteres, com letra e número. O BCrypt só lê os primeiros 72 BYTES da senha;
     * por isso senhas maiores são recusadas em vez de serem cortadas em silêncio.
     */
    public static void senha(String senha, String email) {
        if (senha == null || senha.length() < 8) {
            throw new RequisicaoInvalidaException("A senha precisa ter pelo menos 8 caracteres.");
        }
        if (senha.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new RequisicaoInvalidaException("A senha é longa demais (máximo de 72 bytes, cerca de 72 caracteres).");
        }
        boolean temLetra = senha.chars().anyMatch(Character::isLetter);
        boolean temNumero = senha.chars().anyMatch(Character::isDigit);
        if (!temLetra || !temNumero) {
            throw new RequisicaoInvalidaException("Use letras e números na senha.");
        }
        if (email != null && senha.equalsIgnoreCase(email)) {
            throw new RequisicaoInvalidaException("A senha não pode ser igual ao e-mail.");
        }
    }
}
