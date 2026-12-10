import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { buscarConteudo, buscarLivro } from '../api.js';
import { matizDoSlug, nomesDosAutores } from '../utils.js';
import { analisarTexto } from './analise.js';
import { ESPACAMENTOS, PREFIXO, TAMANHOS_FONTE, lerJson, lerPreferencias, salvarJson } from './armazenamento.js';
import MarcadoresPainel from './MarcadoresPainel.jsx';
import Sumario, { ListaSumario } from './Sumario.jsx';
import TextoCapitulo from './TextoCapitulo.jsx';
import { useAuth } from '../auth/AuthContext.jsx';

const ALTURA_BARRA = 110; // px ocupados pela barra superior: parágrafos acima disso já "saíram" da tela

/* ---------- 1) Carrega o livro e o texto na API ---------- */
export default function Leitor({ slug }) {
  const { usuario, carregando: authCarregando } = useAuth();

  // Se auth ainda está resolvendo, mostra loading
  if (authCarregando) {
    return <p className="estado" role="status">Verificando acesso…</p>;
  }

  // Se não está logado, redireciona para login no app principal (index.html)
  // IMPORTANTE: usa window.location.href (navegação dura) porque:
  // - leitor.html é entry point SEPARADO com seu próprio BrowserRouter
  // - não conhece a rota /entrar (só existe no App.jsx do index.html)
  // - navigate() do React Router só funciona dentro do mesmo router
  useEffect(() => {
    if (!usuario) {
      const next = encodeURIComponent(window.location.href);
      window.location.href = `/entrar?next=${next}`;
    }
  }, [usuario]);

  // Renderiza nada enquanto o redirect acontece (evita flash do LeitorPronto)
  if (!usuario) {
    return <p className="estado" role="status">Redirecionando para login…</p>;
  }

  const [estado, setEstado] = useState({ carregando: true, erro: '', livro: null, conteudo: null });
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!slug) {
      setEstado({ carregando: false, erro: 'Nenhum livro foi indicado.', livro: null, conteudo: null });
      return undefined;
    }
    const cancelar = new AbortController();
    setEstado({ carregando: true, erro: '', livro: null, conteudo: null });
    Promise.all([buscarLivro(slug, cancelar.signal), buscarConteudo(slug, cancelar.signal)])
      .then(([livro, conteudo]) => setEstado({ carregando: false, erro: '', livro, conteudo }))
      .catch((erro) => {
        if (erro.name !== 'AbortError') setEstado({ carregando: false, erro: erro.message, livro: null, conteudo: null });
      });
    return () => cancelar.abort();
  }, [slug, tentativa]);

  if (estado.carregando) return <p className="estado" role="status">Preparando seu livro…</p>;
  if (estado.erro) {
    return (
      <main className="layout-leitor">
        <section className="erro-leitura">
          <h2>Não conseguimos carregar o texto</h2>
          <p>{estado.erro}</p>
          <div className="acoes-erro">
            <button type="button" onClick={() => setTentativa((n) => n + 1)}>Tentar novamente</button>
            <a href="/#acervo">Voltar ao acervo</a>
          </div>
        </section>
      </main>
    );
  }
  return <LeitorPronto livro={estado.livro} conteudo={estado.conteudo} />;
}

/* ---------- 2) O leitor em si (só existe depois que o texto chegou) ---------- */
function LeitorPronto({ livro, conteudo }) {
  const texto = conteudo.content;
  const total = texto.length;
  const analise = useMemo(() => analisarTexto(texto), [texto]);
  const { capitulos } = analise;
  const ultimo = capitulos.length - 1;
  const chavePosicao = `${PREFIXO}posicao:${livro.slug}`;

  // Posição salva da última leitura (capítulo + deslocamento dentro do texto).
  const inicial = useMemo(() => {
    const parametros = new URLSearchParams(window.location.search);
    const pedido = Number(parametros.get('posicao'));
    if (parametros.has('posicao') && Number.isFinite(pedido) && pedido >= 0) {
      const indice = capitulos.findIndex((c) => pedido >= c.inicioChar && pedido < c.fimChar);
      return { capitulo: Math.max(0, indice), deslocamento: pedido };
    }
    const salvo = lerJson(chavePosicao, null);
    const capitulo = salvo && Number.isInteger(salvo.capitulo) ? Math.min(Math.max(0, salvo.capitulo), ultimo) : 0;
    return { capitulo, deslocamento: salvo && Number.isFinite(salvo.deslocamento) ? salvo.deslocamento : null };
  }, [chavePosicao, ultimo, capitulos]);

  const [prefs, setPrefs] = useState(lerPreferencias);
  const [capituloAtual, setCapituloAtual] = useState(inicial.capitulo);
  const [progresso, setProgresso] = useState(() => (inicial.deslocamento ? Math.min(100, Math.round((inicial.deslocamento / total) * 100)) : 0));
  const [sumarioAberto, setSumarioAberto] = useState(() => window.innerWidth >= 1440);
  const [gaveta, setGaveta] = useState(null); // 'texto' | 'marcadores' | 'sobre' | null
  const [mensagem, setMensagem] = useState('');
  const esperaMensagem = useRef(0);
  const destino = useRef(inicial.deslocamento); // para onde rolar depois de trocar de capítulo (null = topo)

  const capitulo = capitulos[capituloAtual];
  const nomeVisivel = (c) => (capitulos.length < 2 ? livro.title : c.nomeCompleto);
  const autores = nomesDosAutores(livro.authors);
  const blocos = useMemo(
    () => analise.blocos.filter((b) => b.inicioChar >= capitulo.inicioChar && b.inicioChar < capitulo.fimChar),
    [analise, capitulo]
  );

  /* Tema, tamanho e espaçamento: ficam no <body> (classe e variáveis CSS), sem redesenhar parágrafos. */
  useEffect(() => {
    document.body.classList.toggle('tema-noite', prefs.tema === 'noite');
    document.body.style.setProperty('--tamanho-leitura', `${TAMANHOS_FONTE[prefs.fonte]}px`);
    document.body.style.setProperty('--entrelinha', String(ESPACAMENTOS[prefs.entrelinha]));
    salvarJson(`${PREFIXO}preferencias`, prefs);
  }, [prefs]);
  useEffect(() => {
    document.body.classList.toggle('sumario-fechado', !sumarioAberto);
  }, [sumarioAberto]);
  useEffect(() => {
    document.title = `${livro.title} | Lanterna`;
    return () => {
      document.body.classList.remove('tema-noite', 'sumario-fechado');
      document.body.style.removeProperty('--tamanho-leitura');
      document.body.style.removeProperty('--entrelinha');
    };
  }, [livro.title]);

  /* Ao trocar de capítulo: rola até a posição salva (ou até o topo). */
  useLayoutEffect(() => {
    const alvo = destino.current;
    destino.current = null;
    if (alvo !== null && alvo > capitulo.inicioChar) {
      const elementos = document.querySelectorAll('#textoCapitulo [data-inicio]');
      const el = [...elementos].find((e) => Number(e.dataset.inicio) >= alvo);
      if (el) {
        window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - ALTURA_BARRA);
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [capituloAtual]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Descobre qual parágrafo está no topo da tela: é a "posição de leitura" (em caracteres do texto). */
  function deslocamentoVisivel() {
    for (const el of document.querySelectorAll('#textoCapitulo [data-inicio]')) {
      if (el.getBoundingClientRect().bottom > ALTURA_BARRA) return Number(el.dataset.inicio);
    }
    return capitulo.inicioChar;
  }

  /* Salva posição e atualiza o progresso 250 ms depois que a rolagem para. */
  useEffect(() => {
    let espera = 0;
    function registrar() {
      const deslocamento = deslocamentoVisivel();
      const noFim = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const absoluto = noFim && capituloAtual === ultimo ? total : deslocamento;
      setProgresso(Math.min(100, Math.round((absoluto / total) * 100)));
      salvarJson(chavePosicao, { capitulo: capituloAtual, deslocamento, atualizadoEm: new Date().toISOString() });
    }
    const aoRolar = () => {
      clearTimeout(espera);
      espera = setTimeout(registrar, 250);
    };
    window.addEventListener('scroll', aoRolar, { passive: true });
    registrar();
    return () => {
      clearTimeout(espera);
      window.removeEventListener('scroll', aoRolar);
    };
  }, [capituloAtual]); // eslint-disable-line react-hooks/exhaustive-deps

  function irPara(indice, deslocamento = null) {
    const novo = Math.min(Math.max(0, indice), ultimo);
    destino.current = deslocamento;
    setCapituloAtual(novo);
    setGaveta(null);
    if (window.innerWidth < 1440) setSumarioAberto(false);
  }

  /* Celular (até 767 px): o painel lateral não existe, então o sumário abre na gaveta. Nas outras telas, liga/desliga o painel. */
  function abrirSumario() {
    if (window.innerWidth <= 767) setGaveta('sumario');
    else setSumarioAberto((aberto) => !aberto);
  }

  function avisar(texto) {
    setMensagem(texto);
    clearTimeout(esperaMensagem.current);
    esperaMensagem.current = setTimeout(() => setMensagem(''), 3200);
  }

  /* Capítulo que contém uma posição (em caracteres). Mais confiável que o número do capítulo guardado. */
  function capituloDoDeslocamento(deslocamento) {
    return Math.max(0, capitulos.findIndex((c) => deslocamento >= c.inicioChar && deslocamento < c.fimChar));
  }

  /* Atalhos: ← e → trocam de capítulo; Esc fecha o painel. Não atrapalham quem está digitando. */
  useEffect(() => {
    function aoTeclar(e) {
      if (e.key === 'Escape') setGaveta(null);
      if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || gaveta) return;
      if (e.key === 'ArrowLeft') irPara(capituloAtual - 1);
      if (e.key === 'ArrowRight') irPara(capituloAtual + 1);
    }
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }); // sem lista de dependências de propósito: sempre usa o capítulo atual

  const alterar = (campo, valor) => setPrefs((p) => ({ ...p, [campo]: valor }));
  const capa = (classe) => (
    <div className={classe} style={{ '--matiz': matizDoSlug(livro.slug) }}>
      <strong>{livro.title}</strong>
      <span>{autores}</span>
    </div>
  );
  const categorias = livro.categories.map((c) => c.name).join(', ');

  function Ficha({ completa }) {
    return (
      <>
        {capa('capa-miniatura')}
        {completa ? <h3>{livro.title}</h3> : <h1>{livro.title}</h1>}
        <p className="autor-livro">{autores}</p>
        <dl className="metadados-livro">
          {categorias && <div><dt aria-hidden="true">▤</dt><dd>Gênero: {categorias}</dd></div>}
          <div><dt aria-hidden="true">♙</dt><dd>Autor: {autores}</dd></div>
          {livro.publicationYear && <div><dt aria-hidden="true">▦</dt><dd>Ano: {livro.publicationYear}</dd></div>}
        </dl>
      </>
    );
  }

  const titulosGaveta = { sumario: 'Sumário', texto: 'Ajustar texto', marcadores: 'Marcadores', sobre: 'Sobre o livro' };

  return (
    <>
      <div className="ambiente" aria-hidden="true">
        <div className="ambiente-cena" />
        <div className="neblina neblina-alta" />
        <div className="neblina neblina-baixa" />
      </div>

      <header className="barra-superior">
        <div className="marca-grupo">
          <a className="marca" href="/" aria-label="Lanterna, voltar à biblioteca">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 2h6v2H9z" /><path d="M7 6h10l1.5 11a2 2 0 0 1-2 2.3h-9a2 2 0 0 1-2-2.3z" /><path d="M12 9v6" className="chama" /></svg>
            <span>Lanterna</span>
          </a>
          <span className="marca-divisor" aria-hidden="true" />
          <span className="marca-frase">Livros que iluminam.</span>
        </div>
        <nav className="atalhos-superiores" aria-label="Controles de leitura">
          <a className="botao-icone voltar-mobile" href="/#acervo" aria-label="Voltar ao acervo" title="Voltar ao acervo">←</a>
          <span className="titulo-mobile">{livro.title}</span>
          <button type="button" className="botao-icone sumario-mobile-botao" aria-label="Abrir sumário" title="Sumário" onClick={abrirSumario}>☰</button>
          <button type="button" className="botao-icone" aria-label={`Tema atual: ${prefs.tema === 'papel' ? 'Papel' : 'Noite'}. Alternar tema`} title="Tema Papel ou Noite"
            onClick={() => alterar('tema', prefs.tema === 'papel' ? 'noite' : 'papel')}>{prefs.tema === 'papel' ? '☾' : '☼'}</button>
          <button type="button" className="botao-icone" aria-label="Ajustar texto" title="Tamanho e espaçamento" onClick={() => setGaveta('texto')}>aA</button>
          <button type="button" className="botao-icone" aria-label="Abrir marcadores" title="Marcadores" onClick={() => setGaveta('marcadores')}>♧</button>
        </nav>
      </header>

      <div className="barra-progresso-mobile" aria-hidden="true"><span style={{ width: `${progresso}%` }} /></div>

      <main className="layout-leitor">
        <aside className="painel-livro" aria-label="Sobre o livro">
          <a className="voltar-acervo" href="/#acervo">← Voltar ao acervo</a>
          <div className="ficha-livro"><Ficha /></div>
          <div className="progresso-livro">
            <div className="progresso-titulo"><span>Progresso da leitura</span><span id="progressoPercentual">{progresso}%</span></div>
            <div className="progresso-trilho"><span style={{ width: `${progresso}%` }} /></div>
          </div>
          <div className="arte-lanterna" aria-hidden="true">
            <span className="halo-lanterna" />
            <svg viewBox="0 0 100 140">
              <path className="chama-lanterna" d="M50 42c-17-17 5-27 4-39 19 18 20 34 6 43 3-12-3-17-6-21-1 8-11 12-4 17Z" />
              <path className="vidro-lanterna" d="M35 49h30l7 48H28z" />
              <path className="metal-lanterna" d="M39 42h22v8H39zM27 96h46v10H27zM23 106h54l-6 15H29zM37 40c0-18 26-18 26 0" />
              <path className="mesa-lanterna" d="M5 126h90v5H5z" />
            </svg>
          </div>
        </aside>

        <section className="leitura-principal" aria-label="Leitor do livro">
          <nav className="navegacao-capitulo" aria-label="Navegação por capítulos">
            <button type="button" className="botao-pilula" disabled={capituloAtual === 0} onClick={() => irPara(capituloAtual - 1)}>‹ <span>Capítulo anterior</span></button>
            <label className="seletor-wrap">
              <span className="so-leitor">Escolher capítulo</span>
              <select aria-label="Escolher capítulo" value={capituloAtual} onChange={(e) => irPara(Number(e.target.value))}>
                {capitulos.map((c) => <option key={c.indice} value={c.indice}>{nomeVisivel(c)}</option>)}
              </select>
            </label>
            <button type="button" className="botao-pilula" disabled={capituloAtual === ultimo} onClick={() => irPara(capituloAtual + 1)}><span>Próximo capítulo</span> ›</button>
          </nav>

          <div className="holofote" aria-hidden="true" />
          <div className="leitura-palco">
            <div className="janela-pagina">
              <div className="trilho-paginas">
                <TextoCapitulo capitulo={capitulo} blocos={blocos} numero={capituloAtual} />
              </div>
            </div>
          </div>

          <nav className="fim-capitulo" aria-label="Fim do capítulo">
            <button type="button" className="botao-pilula" disabled={capituloAtual === 0} onClick={() => irPara(capituloAtual - 1)}>‹ Anterior</button>
            {capituloAtual < ultimo && <button type="button" className="botao-pilula" onClick={() => irPara(capituloAtual + 1)}>Próximo capítulo ›</button>}
          </nav>

          <button type="button" className="capitulo-mobile" aria-label="Escolher capítulo" onClick={abrirSumario}>{nomeVisivel(capitulo)}</button>
          <div className="controles-capitulo-mobile">
            <button type="button" className="botao-pilula" onClick={abrirSumario}>☰ Sumário</button>
            <span>{progresso}%</span>
          </div>
          {mensagem && <div className="mensagem-leitura" role="status">{mensagem}</div>}

          <section className="fim-livro" hidden={capituloAtual !== ultimo}>
            <p className="sobretitulo">FIM DO LIVRO</p>
            <h2>Fim</h2>
            <p>Que a história continue iluminando seus caminhos.</p>
            <a href="/#acervo" className="botao-pilula">Voltar ao acervo</a>
          </section>

          <details className="aviso-licenca">
            <summary>Origem do texto e aviso de licença</summary>
            <p>
              {livro.rightsNotes} Fonte: <a href={livro.sourceUrl} target="_blank" rel="noopener noreferrer">{livro.source}</a>.
            </p>
            <pre>{conteudo.licenca || 'O texto de licença completo não está guardado para este livro. Consulte a página original da obra, no link acima.'}</pre>
          </details>
        </section>

        <Sumario capitulos={capitulos} atual={capituloAtual} aberto={sumarioAberto} total={total} nomeVisivel={nomeVisivel}
          aoEscolher={(i) => irPara(i)} aoFechar={() => setSumarioAberto(false)} aoAbrirSobre={() => setGaveta('sobre')} />
      </main>

      {gaveta && (
        <div className="fundo-gaveta" onClick={(e) => e.target === e.currentTarget && setGaveta(null)}>
          <section className="gaveta" role="dialog" aria-modal="true" aria-labelledby="tituloGaveta">
            <div className="puxador-gaveta" aria-hidden="true" />
            <div className="topo-gaveta">
              <h2 id="tituloGaveta">{titulosGaveta[gaveta]}</h2>
              <button type="button" className="fechar-painel" aria-label="Fechar painel" onClick={() => setGaveta(null)}>×</button>
            </div>
            <div className="conteudo-gaveta">
              {gaveta === 'sumario' && (
                <>
                  <ListaSumario capitulos={capitulos} atual={capituloAtual} total={total} nomeVisivel={nomeVisivel} aoEscolher={(i) => irPara(i)} />
                  <button type="button" className="sobre-livro-link" onClick={() => setGaveta('sobre')}>ⓘ Sobre o livro ›</button>
                </>
              )}

              {gaveta === 'texto' && (
                <div className="controles-texto">
                  <div className="controle-grupo">
                    <span className="controle-titulo">Tamanho do texto</span>
                    <div className="opcoes-controle">
                      {TAMANHOS_FONTE.map((px, i) => (
                        <button key={px} type="button" aria-pressed={prefs.fonte === i} aria-label={`Tamanho ${i + 1} de ${TAMANHOS_FONTE.length}`} onClick={() => alterar('fonte', i)}>
                          <span style={{ fontSize: 12 + i * 2 }}>A</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="controle-grupo">
                    <span className="controle-titulo">Espaçamento entre linhas</span>
                    <div className="opcoes-controle">
                      {['Compacto', 'Normal', 'Amplo'].map((nome, i) => (
                        <button key={nome} type="button" aria-pressed={prefs.entrelinha === i} onClick={() => alterar('entrelinha', i)}>{nome}</button>
                      ))}
                    </div>
                  </div>
                  <div className="controle-grupo">
                    <span className="controle-titulo">Tema</span>
                    <div className="opcoes-controle">
                      <button type="button" aria-pressed={prefs.tema === 'papel'} onClick={() => alterar('tema', 'papel')}>Papel</button>
                      <button type="button" aria-pressed={prefs.tema === 'noite'} onClick={() => alterar('tema', 'noite')}>Noite</button>
                    </div>
                  </div>
                  <p className="atalhos-ajuda">Atalhos: ←/→ mudam de capítulo; Esc fecha este painel.</p>
                </div>
              )}

              {gaveta === 'marcadores' && (
                <MarcadoresPainel
                  livro={livro}
                  posicaoAtual={() => ({ capitulo: capituloAtual, deslocamento: deslocamentoVisivel() })}
                  capituloDoDeslocamento={capituloDoDeslocamento}
                  nomeDoCapitulo={(deslocamento) => nomeVisivel(capitulos[capituloDoDeslocamento(deslocamento)])}
                  aoIr={(deslocamento) => irPara(capituloDoDeslocamento(deslocamento), deslocamento)}
                  avisar={avisar}
                />
              )}

              {gaveta === 'sobre' && (
                <div className="ficha-gaveta">
                  <Ficha completa />
                  {livro.authors.map((a) => (
                    <div key={a.slug}>
                      <h3>{a.name}</h3>
                      <p>
                        {[a.birthYear && `nasceu em ${a.birthYear}`, a.birthplace, a.deathYear && `morreu em ${a.deathYear}`].filter(Boolean).join(' · ')}
                      </p>
                      {a.bio && <p>{a.bio}</p>}
                      {a.wikipediaUrl && <p><a href={a.wikipediaUrl} target="_blank" rel="noopener noreferrer">Saiba mais na Wikipédia</a></p>}
                    </div>
                  ))}
                  <h3>Sobre o texto</h3>
                  <p>
                    O texto vem do {livro.source} e mantém a ortografia da edição original; por isso algumas palavras aparecem escritas como antigamente.
                    Edições antigas também trazem folha de rosto, prefácios e notas antes da história.
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
