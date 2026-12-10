/* ═══════════════════════════════════════════════════════════════
   smooth — Yago Assis
   Deixa a página mais leve sem mudar nada do visual nem do conteúdo.

   O fundo animado é um shader WebGL que desenha a tela inteira em cada
   quadro. O site pedia até 3x de resolução (3x no computador, 2x no
   celular), o que custa muito em telas de alta densidade. Aqui a
   resolução do fundo é limitada a um teto que não se vê a olho nu,
   porque ele é um gradiente suave.

   Se o aparelho ainda assim engasgar, o teto cai mais um pouco.
   ═══════════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  const CAP = 1.4; // teto normal de resolução do fundo
  const CAP_LOW = 1; // teto quando o aparelho não dá conta
  const SLOW_MS = 20; // quadro acima disso conta como lento

  let cap = CAP;
  let renderer = null;

  const clampRatio = (v) => Math.min(Math.max(1, Number(v) || 1), cap);

  const apply = () => {
    if (!renderer) return;
    const cur = renderer.getPixelRatio ? renderer.getPixelRatio() : window.devicePixelRatio || 1;
    const set = renderer.__smoothSet;
    if (set) set(clampRatio(cur));
  };

  const hook = (r) => {
    if (!r || r.__smoothHooked) return true;
    r.__smoothHooked = true;
    const set = r.setPixelRatio.bind(r);
    r.__smoothSet = set;
    r.setPixelRatio = (v) => set(clampRatio(v));
    renderer = r;
    set(clampRatio(r.getPixelRatio ? r.getPixelRatio() : window.devicePixelRatio || 1));
    return true;
  };

  /* o bundle monta o site depois: espera o renderer aparecer */
  const find = () => {
    const r = window.__site && window.__site.renderer;
    if (r) return hook(r);
    return false;
  };
  if (!find()) {
    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      if (find() || tries > 400) clearInterval(timer);
    }, 25);
  }

  /* ── medição: se os quadros demorarem, baixa mais o teto ────── */
  const sample = () => {
    const gaps = [];
    let last = performance.now();
    let n = 0;
    const step = () => {
      const t = performance.now();
      gaps.push(t - last);
      last = t;
      n += 1;
      if (n < 120) {
        requestAnimationFrame(step);
        return;
      }
      gaps.sort((a, b) => a - b);
      const median = gaps[Math.floor(gaps.length / 2)];
      if (median > SLOW_MS && cap > CAP_LOW) {
        cap = CAP_LOW;
        apply();
      }
    };
    requestAnimationFrame(step);
  };

  /* mede depois do primeiro carregamento e da intro, com a página parada */
  const start = () => setTimeout(sample, 600);
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
})();
