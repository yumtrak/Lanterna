import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { entrarConta, obterPerfil, registrarConta, sairDaConta } from '../api.js';
import { lerToken, limparToken, salvarToken } from './sessao.js';

// Valor padrão (sem Provider): "ninguém logado". Assim componentes e testes simples funcionam sem envolver tudo.
const SEM_SESSAO = { carregando: false, usuario: null, entrar: async () => {}, registrar: async () => {}, sair: async () => {}, atualizarUsuario: () => {}, sessaoExpirou: () => {} };
const Contexto = createContext(SEM_SESSAO);

export const useAuth = () => useContext(Contexto);

/** Guarda "quem está logado" para o site inteiro. Ao abrir, se há token salvo, pergunta ao backend quem é. */
export function AuthProvider({ children }) {
  const [estado, setEstado] = useState(() => ({ carregando: Boolean(lerToken()), usuario: null }));

  useEffect(() => {
    if (!lerToken()) return undefined;
    const cancelar = new AbortController();
    obterPerfil(cancelar.signal)
      .then((usuario) => setEstado({ carregando: false, usuario }))
      .catch((erro) => {
        if (erro.name === 'AbortError') return;
        if (erro.status === 401) limparToken();
        setEstado({ carregando: false, usuario: null });
      });
    return () => cancelar.abort();
  }, []);

  const valor = useMemo(() => {
    const iniciar = (sessao) => {
      salvarToken(sessao.token);
      setEstado({ carregando: false, usuario: sessao.user });
      return sessao.user;
    };
    return {
      ...estado,
      entrar: async (email, senha) => iniciar(await entrarConta(email, senha)),
      registrar: async (dados) => iniciar(await registrarConta(dados)),
      sair: async () => {
        try {
          await sairDaConta();
        } catch {
          /* mesmo que o servidor não responda, esta máquina esquece a sessão */
        }
        limparToken();
        setEstado({ carregando: false, usuario: null });
      },
      atualizarUsuario: (usuario) => setEstado((e) => ({ ...e, usuario })),
      sessaoExpirou: () => {
        limparToken();
        setEstado({ carregando: false, usuario: null });
      },
    };
  }, [estado]);

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
