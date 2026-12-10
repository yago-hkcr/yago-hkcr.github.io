/* ═══════════════════════════════════════════════════════════════
   v2 — Yago Assis
   Duas seções novas (vídeo e apoio), controle de som e cursor.
   Não altera o conteúdo existente.
   ═══════════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, sc = doc) => sc.querySelector(s);
  const $$ = (s, sc = doc) => Array.from(sc.querySelectorAll(s));

  const WA = '5519992440358';
  const IG = 'https://www.instagram.com/yagoassis.ofc/';
  const wa = (msg) => `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;

  const el = (tag, attrs = {}, ...kids) => {
    const node = doc.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === '') continue;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k === 'html') node.innerHTML = v;
      else node.setAttribute(k, v);
    }
    for (const kid of kids.flat()) if (kid) node.append(kid);
    return node;
  };

  const ICONS = {
    expand:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5M15 4h5v5M15 20h5v-5M9 20H4v-5"/></svg>',
    on: '<svg class="ico-on" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h3.5L13 19V5L7.5 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
    off: '<svg class="ico-off" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h3.5L13 19V5L7.5 9H4z"/><path d="M17 9.5l4 5M21 9.5l-4 5"/></svg>',
  };

  /* ── som: passa todo áudio do site por um ganho controlável ── */
  const MUTE_KEY = 'ya:v2:mute';
  let muted = false;
  try {
    muted = localStorage.getItem(MUTE_KEY) === '1';
  } catch (e) {}

  const gate = (() => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || typeof AudioNode === 'undefined') return { set() {}, nodes: [] };
    const nodes = [];
    const map = new WeakMap();
    const origConnect = AudioNode.prototype.connect;

    const gainFor = (ctx) => {
      let g = map.get(ctx);
      if (g) return g;
      if (typeof ctx.createGain !== 'function') return null;
      g = ctx.createGain();
      g.gain.value = muted ? 0 : 1;
      origConnect.call(g, ctx.destination);
      map.set(ctx, g);
      nodes.push(g);
      return g;
    };

    AudioNode.prototype.connect = function (dest, ...rest) {
      try {
        if (dest && typeof AudioDestinationNode !== 'undefined' && dest instanceof AudioDestinationNode) {
          const g = gainFor(dest.context);
          if (g) return origConnect.call(this, g, ...rest);
        }
      } catch (e) {}
      return origConnect.call(this, dest, ...rest);
    };

    return {
      nodes,
      set(v) {
        for (const g of nodes) {
          try {
            g.gain.setTargetAtTime(v, g.context.currentTime, 0.02);
          } catch (e) {
            g.gain.value = v;
          }
        }
      },
    };
  })();

  window.__v2sound = {
    get muted() {
      return muted;
    },
    gains: () => gate.nodes.map((g) => g.gain.value),
  };

  const soundButton = () => {
    if ($('.v2-sound')) return;
    const btn = el('button', {
      class: 'v2-sound',
      type: 'button',
      'aria-label': muted ? 'Ligar sons do site' : 'Desligar sons do site',
      'aria-pressed': muted ? 'true' : 'false',
      html: ICONS.on + ICONS.off,
    });
    btn.addEventListener('click', () => {
      muted = !muted;
      try {
        localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
      } catch (e) {}
      gate.set(muted ? 0 : 1);
      btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
      btn.setAttribute('aria-label', muted ? 'Ligar sons do site' : 'Desligar sons do site');
    });
    doc.body.append(btn);
    setTimeout(() => btn.classList.add('is-on'), 1200);
  };

  /* ── seção vídeo ─────────────────────────────────────────── */
  const REEL = [
    { src: '/media/video-01.mp4', poster: '/media/poster-01.jpg', tag: 'Treino', alt: 'Yago Assis treinando no tatame' },
    { src: '/media/video-02.mp4', poster: '/media/poster-02.jpg', tag: 'Luta', alt: 'Yago Assis em luta no tatame' },
  ];

  const reel = () => {
    const fr = el('div', { class: 'reel-frames' });
    const vids = [];

    REEL.forEach((m) => {
      const card = el('figure', {
        class: 'reel-card',
        tabindex: '0',
        role: 'button',
        'aria-label': `Ver vídeo de ${m.tag.toLowerCase()} em tela cheia`,
      });
      const v = el('video', {
        src: m.src,
        poster: m.poster,
        muted: '',
        loop: '',
        playsinline: '',
        preload: 'metadata',
        'aria-label': m.alt,
      });
      v.muted = true;
      card.append(
        v,
        el(
          'figcaption',
          {},
          el('span', { class: 'tag', text: m.tag }),
          el('span', { class: 'reel-expand', 'aria-hidden': 'true', html: ICONS.expand })
        )
      );

      const openFull = () => {
        const p = v.play();
        if (p && p.catch) p.catch(() => {});
        if (v.requestFullscreen) v.requestFullscreen().catch(() => {});
        else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();
      };
      card.addEventListener('click', openFull);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openFull();
        }
      });

      vids.push(v);
      fr.append(card);
    });

    const copy = el('div', { class: 'reel-copy' });
    copy.append(
      el('p', { class: 'eyebrow', text: 'Vídeo · direto do tatame' }),
      el('h2', { class: 'h2 reel-title', id: 'reel-title', html: 'O tatame<br><em>não mente</em>' }),
      el('p', {
        class: 'section-note',
        text: 'Sem corte, sem dublê: treino e luta como eles acontecem. Do aquecimento ao fim da luta, o que fica é o que foi feito de verdade.',
      }),
      el(
        'ul',
        { class: 'reel-legend' },
        el('li', { html: '<b>01</b> Treino' }),
        el('li', { html: '<b>02</b> Luta' })
      ),
      el('p', { class: 'reel-hint', text: 'Clique no vídeo para ver em tela cheia' })
    );

    const sec = el('section', { class: 'section v2-reel', id: 'reel', 'aria-labelledby': 'reel-title' });
    sec.append(el('div', { class: 'wrap' }, el('div', { class: 'reel-grid' }, copy, fr)));

    /* toca só quando aparece na tela */
    if (reduce) {
      vids.forEach((v) => v.removeAttribute('autoplay'));
    } else if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (list) => {
          for (const en of list) {
            const v = en.target;
            if (en.isIntersecting) {
              const p = v.play();
              if (p && p.catch) p.catch(() => {});
            } else {
              v.pause();
            }
          }
        },
        { rootMargin: '180px 0px', threshold: 0.12 }
      );
      vids.forEach((v) => io.observe(v));
    } else {
      vids.forEach((v) => {
        const p = v.play();
        if (p && p.catch) p.catch(() => {});
      });
    }

    const exitFull = () => {
      vids.forEach((v) => {
        if (!doc.fullscreenElement && doc.webkitFullscreenElement !== v) {
          v.pause();
          v.muted = true;
        }
      });
    };
    doc.addEventListener('fullscreenchange', exitFull);

    return sec;
  };

  /* ── seção apoio ─────────────────────────────────────────── */
  const APOIO = [
    {
      title: 'Patrocínio',
      text: 'Sua marca no kimono, nos treinos e nos posts do dia a dia.',
    },
    {
      title: 'Material',
      text: 'Kimono, faixa, inscrição e a viagem para cada competição.',
    },
    {
      title: 'Divulgação',
      text: 'Compartilhar o perfil e levar o esporte para quem também acredita.',
    },
  ];

  const apoio = () => {
    const list = el('ul', { class: 'apoio-list' });
    APOIO.forEach((item, i) => {
      list.append(
        el(
          'li',
          { class: 'apoio-item' },
          el('span', { class: 'apoio-num', text: String(i + 1).padStart(2, '0') }),
          el('b', { text: item.title }),
          el('span', { text: item.text })
        )
      );
    });

    const head = el(
      'div',
      { class: 'apoio-head' },
      el('p', { class: 'eyebrow', text: 'Apoio' }),
      el('h2', { class: 'h2', id: 'apoio-title', html: 'Quem apoia,<br><em>sobe junto</em>' }),
      el('p', {
        class: 'section-note',
        text: 'Atleta de base não treina sozinho. Se a sua marca ou a sua família quiser fazer parte do caminho, tem espaço no kimono — e na história.',
      })
    );

    const cta = el(
      'div',
      { class: 'apoio-cta' },
      el('a', {
        class: 'btn primary big',
        href: wa('Olá, Yago! Vi seu site e quero apoiar você no tatame. Podemos conversar?'),
        target: '_blank',
        rel: 'noopener',
        text: 'Falar sobre apoio',
      }),
      el('a', {
        class: 'btn ghost',
        href: IG,
        target: '_blank',
        rel: 'noopener',
        text: 'Ver a rotina no Instagram',
      })
    );

    const panel = el(
      'div',
      { class: 'apoio-panel' },
      el('span', { class: 'apoio-kanji', 'aria-hidden': 'true', text: '援' }),
      head,
      list,
      cta,
      el('p', { class: 'apoio-foot', text: 'Resposta direta no WhatsApp — sem formulário, sem intermediário.' })
    );

    const sec = el('section', { class: 'section v2-apoio', id: 'apoio', 'aria-labelledby': 'apoio-title' });
    sec.append(el('div', { class: 'wrap' }, panel));
    return sec;
  };

  /* ── links de menu para a seção nova ─────────────────────── */
  const navLinks = () => {
    const nav = $('.top-nav');
    if (nav && !$('a[href="#apoio"]', nav)) {
      nav.append(el('a', { class: 'v2-nav', href: '#apoio', text: 'Apoio' }));
    }
    const foot = $('.foot-links');
    if (foot && !$('a[href="#apoio"]', foot)) {
      foot.append(el('a', { href: '#apoio', text: 'Apoio' }));
    }
  };

  /* ── cursor dourado ──────────────────────────────────────── */
  const cursor = () => {
    if (!fine || reduce) return;
    const ring = el('div', { class: 'v2-cursor', 'aria-hidden': 'true' });
    doc.body.append(ring);
    let x = innerWidth / 2;
    let y = innerHeight / 2;
    let cx = x;
    let cy = y;
    let raf = 0;

    const step = () => {
      cx += (x - cx) * 0.22;
      cy += (y - cy) * 0.22;
      ring.style.transform = `translate3d(${cx.toFixed(2)}px,${cy.toFixed(2)}px,0)`;
      raf = Math.abs(x - cx) > 0.1 || Math.abs(y - cy) > 0.1 ? requestAnimationFrame(step) : 0;
    };

    addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'touch') return;
        x = e.clientX;
        y = e.clientY;
        ring.classList.add('is-live');
        if (!raf) raf = requestAnimationFrame(step);
        ring.classList.toggle('is-hit', !!e.target.closest('a, button, .reel-card'));
      },
      { passive: true }
    );
    addEventListener('pointerleave', () => ring.classList.remove('is-live'));
  };

  /* ── boot ────────────────────────────────────────────────── */
  const build = () => {
    if ($('#reel') || $('#apoio')) return true;
    const cta = $('.section.cta');
    if (!cta || !cta.parentNode) return false;

    const reelSec = reel();
    const apoioSec = apoio();
    cta.parentNode.insertBefore(reelSec, cta);
    cta.parentNode.insertBefore(apoioSec, cta);

    navLinks();
    soundButton();
    return true;
  };

  let tries = 0;
  const timer = setInterval(() => {
    tries += 1;
    if (build() || tries > 240) clearInterval(timer);
  }, 25);
  build();
  cursor();

  /* o bundle pode montar o menu depois: garante os links uma vez */
  setTimeout(navLinks, 1500);
  setTimeout(() => {
    if (!$('.v2-sound')) soundButton();
  }, 1500);
})();
