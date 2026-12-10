import { useEffect, useRef } from 'react';

// Constantes do legado (script.js): onde o homem está na imagem e onde ele deve ficar na tela ao fim da página.
const PESSOA_NA_IMAGEM = 0.74;
const PESSOA_NA_TELA_CELULAR = 0.72;
const PESSOA_NA_TELA_COMPUTADOR = 0.82;
const SUAVIDADE = 0.07; // 0 a 1: menor = o fundo "persegue" a rolagem mais devagar

// Fundo fixo: a imagem é mais alta que a tela e desliza conforme a rolagem (lua no topo, lanterna no fim).
// Versão da Fase 4a: sem as pétalas de vento (canvas), que entram na Fase 4b.
export default function Cenario() {
  const imagem = useRef(null);
  const brilho = useRef(null);

  useEffect(() => {
    const reduzMovimento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let alvo = 0; // progresso da rolagem (0 = topo, 1 = fim)
    let atual = 0; // onde a imagem está de fato
    let percurso = 0;
    let quadro = 0;

    function medir() {
      const altura = Math.max(window.innerWidth * 2, window.innerHeight * 1.7);
      const naTela = window.innerWidth < 700 ? PESSOA_NA_TELA_CELULAR : PESSOA_NA_TELA_COMPUTADOR;
      percurso = Math.max(0, altura * PESSOA_NA_IMAGEM - window.innerHeight * naTela);
      ler();
    }
    function ler() {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      alvo = total > 0 ? Math.min(1, Math.max(0, window.scrollY / total)) : 0;
      if (reduzMovimento) atual = alvo;
      iniciar();
    }
    function aplicar() {
      if (imagem.current) imagem.current.style.transform = `translate3d(0, ${-atual * percurso}px, 0)`;
      if (brilho.current) brilho.current.style.opacity = String(0.3 + 0.5 * atual); // a luz da lanterna cresce ao descer
    }
    function passo() {
      quadro = 0;
      atual += (alvo - atual) * SUAVIDADE;
      if (Math.abs(alvo - atual) < 0.0005) atual = alvo;
      aplicar();
      if (atual !== alvo) iniciar(); // continua até alcançar o alvo
    }
    function iniciar() {
      if (!quadro && typeof requestAnimationFrame === 'function') quadro = requestAnimationFrame(passo);
      else if (typeof requestAnimationFrame !== 'function') { atual = alvo; aplicar(); }
    }

    medir();
    window.addEventListener('scroll', ler, { passive: true });
    window.addEventListener('resize', medir);
    return () => { // limpeza: remove os ouvintes quando o componente sai da tela
      window.removeEventListener('scroll', ler);
      window.removeEventListener('resize', medir);
      if (quadro) cancelAnimationFrame(quadro);
    };
  }, []);

  return (
    <div className="cenario" aria-hidden="true">
      <div className="cenario-imagem" ref={imagem}>
        <img src="/assets/fundo.jpg" alt="" width="736" height="1472" decoding="async" />
        <span className="brilho-lua" />
        <span className="brilho-lanterna" ref={brilho} />
      </div>
      <div className="neblina neblina-alta" />
      <div className="neblina neblina-baixa" />
    </div>
  );
}
