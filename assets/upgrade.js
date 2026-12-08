/* ═══════════════════════════════════════════════════════════════
   Camada de upgrade — Yago Assis
   Roda depois do bundle original; não altera dados nem conteúdo.
   ═══════════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, scope = doc) => scope.querySelector(sel);
  const $$ = (sel, scope = doc) => Array.from(scope.querySelectorAll(sel));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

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

  const ICON = {
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5L16 12l-6.5 6.5"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/></svg>',
  };

  /* ── 0. intro cinematográfica ────────────────────────────────── */
  const INTRO_NAMES = { 'YAGO ASSIS': 1, Judô: 1, Judo: 1 };

  const intro = () => {
    const rootEl = doc.documentElement;
    const box = $('#intro');
    if (!box || !rootEl.classList.contains('intro-on')) {
      if (box) box.remove();
      rootEl.classList.add('intro-off');
      return;
    }

    const nameEl = $('#introName');
    const kanjiEl = $('#introKanji');
    const subEl = $('#introSub');
    const glowEl = $('.intro-glow', box);
    const skipEl = $('#introSkip');
    if (!nameEl || !kanjiEl || !subEl) {
      box.remove();
      rootEl.classList.remove('intro-on');
      rootEl.classList.add('intro-off');
      return;
    }

    const text = (nameEl.textContent || '').trim() || 'YAGO ASSIS';
    nameEl.textContent = '';
    [...text].forEach((ch) => {
      const s = el('span', { class: 'ich' });
      s.textContent = ch === ' ' ? '\u00A0' : ch;
      nameEl.append(s);
    });
    const letters = $$('.ich', nameEl);
    const n = letters.length;

    const setCh = (s, o) => {
      s.style.opacity = o.opacity ?? 0;
      s.style.transform =
        `translate3d(${o.x ?? 0}px, ${o.y ?? 0}px, ${o.z ?? 0}px)` +
        ` rotateX(${o.rx ?? 0}deg) rotateY(${o.ry ?? 0}deg) rotateZ(${o.rz ?? 0}deg)` +
        ` scale(${o.s ?? 1})`;
      const b = o.blur ?? 0;
      const br = o.bright ?? 1;
      s.style.filter =
        b > 0.1 ? `blur(${b.toFixed(1)}px) brightness(${br.toFixed(2)})` : `brightness(${br.toFixed(2)})`;
    };
    const setBox = (o) => {
      box.style.transform =
        `translate3d(${o.x ?? 0}px, ${o.y ?? 0}px, ${o.z ?? 0}px)` +
        ` rotateX(${o.rx ?? 0}deg) rotateY(${o.ry ?? 0}deg)` +
        ` scale(${o.s ?? 1})`;
      box.style.opacity = o.opacity ?? 1;
      if (glowEl) glowEl.style.opacity = o.glow ?? 0;
    };
    const setEl = (node, o, base = '') => {
      node.style.transform =
        `${base} translate3d(${o.x ?? 0}px, ${o.y ?? 0}px, ${o.z ?? 0}px)` +
        ` rotateX(${o.rx ?? 0}deg) rotateY(${o.ry ?? 0}deg) rotateZ(${o.rz ?? 0}deg)` +
        ` scale(${o.s ?? 1})`;
      node.style.opacity = o.opacity ?? 0;
      const b = o.blur ?? 0;
      node.style.filter = b > 0.1 ? `blur(${b.toFixed(1)}px)` : 'none';
    };

    const lerp = (a, b, t) => a + (b - a) * t;
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);
    const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const easeIn = (t) => t * t * t;
    const easeOutBack = (t) => {
      const c = 1.70158;
      const u = t - 1;
      return 1 + u * u * ((c + 1) * u + c);
    };
    const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

    /* estado inicial */
    letters.forEach((s) => setCh(s, { opacity: 0, y: 110, z: -420, rx: -72, ry: 28, blur: 14, bright: 0.4 }));
    setEl(kanjiEl, { opacity: 0, s: 0.45, z: -700, blur: 26 }, 'translate(-50%, -50%)');
    setEl(subEl, { opacity: 0, y: 26, blur: 8 }, 'translate(-50%, 0)');
    setBox({ opacity: 1, glow: 0 });

    /* ── áudio (sintetizado; só após gesto) ── */
    let actx = null;
    let master = null;
    const ensureAudio = () => {
      if (actx) {
        if (actx.state === 'suspended') actx.resume().catch(() => {});
        return actx;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        actx = new AC();
        master = actx.createGain();
        master.gain.value = 0.5;
        const comp = actx.createDynamicsCompressor();
        comp.threshold.value = -18;
        comp.ratio.value = 8;
        master.connect(comp);
        comp.connect(actx.destination);
        return actx;
      } catch (e) {
        actx = null;
        return null;
      }
    };
    const noiseBuf = () => {
      const len = Math.floor(actx.sampleRate * 1.2);
      const buf = actx.createBuffer(1, len, actx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return buf;
    };
    const env = (g, t0, a, peak, dec) => {
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + dec);
    };
    const playTick = (i) => {
      if (!actx || !master) return;
      const t0 = actx.currentTime;
      const o = actx.createOscillator();
      o.type = 'sine';
      o.frequency.value = 820 + i * 46;
      const g = actx.createGain();
      env(g, t0, 0.004, 0.22, 0.12);
      o.connect(g);
      g.connect(master);
      o.start(t0);
      o.stop(t0 + 0.2);
    };
    const playBoom = (deep = false) => {
      if (!actx || !master) return;
      const t0 = actx.currentTime;
      const o = actx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(deep ? 96 : 118, t0);
      o.frequency.exponentialRampToValueAtTime(36, t0 + 0.65);
      const og = actx.createGain();
      env(og, t0, 0.006, deep ? 0.85 : 0.7, 0.75);
      o.connect(og);
      og.connect(master);
      o.start(t0);
      o.stop(t0 + 0.9);
      const src = actx.createBufferSource();
      src.buffer = noiseBuf();
      const f = actx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(520, t0);
      f.frequency.exponentialRampToValueAtTime(90, t0 + 0.5);
      const ng = actx.createGain();
      env(ng, t0, 0.004, 0.4, 0.4);
      src.connect(f);
      f.connect(ng);
      ng.connect(master);
      src.start(t0);
      src.stop(t0 + 0.5);
    };
    const playWhoosh = () => {
      if (!actx || !master) return;
      const t0 = actx.currentTime;
      const src = actx.createBufferSource();
      src.buffer = noiseBuf();
      const f = actx.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 1.4;
      f.frequency.setValueAtTime(340, t0);
      f.frequency.exponentialRampToValueAtTime(2400, t0 + 0.55);
      f.frequency.exponentialRampToValueAtTime(500, t0 + 1.05);
      const g = actx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.5, t0 + 0.5);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.05);
      src.connect(f);
      f.connect(g);
      g.connect(master);
      src.start(t0);
      src.stop(t0 + 1.15);
    };
    const playShimmer = () => {
      if (!actx || !master) return;
      const t0 = actx.currentTime;
      [523.25, 783.99, 1046.5].forEach((fr, i) => {
        const o = actx.createOscillator();
        o.type = 'sine';
        o.frequency.value = fr;
        const g = actx.createGain();
        const s0 = t0 + i * 0.07;
        g.gain.setValueAtTime(0.0001, s0);
        g.gain.exponentialRampToValueAtTime(0.14, s0 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, s0 + 1.1);
        o.connect(g);
        g.connect(master);
        o.start(s0);
        o.stop(s0 + 1.2);
      });
    };

    /* ── coreografia ── */
    const T = { nameIn: 350, letters: 110, nameHold: 500, nameOut: 650, kanji: 850, sub: 500, zoom: 1400, hold: 650 };
    const nameStart = T.nameIn;
    const nameEnd = nameStart + (n - 1) * T.letters + 700;
    const nameOutStart = nameEnd + T.nameHold;
    const kanjiStart = nameOutStart + T.nameOut - 150;
    const subStart = kanjiStart + 620;
    const zoomStart = subStart + T.sub + T.hold;
    const total = zoomStart + T.zoom + 350;

    const played = new Set();
    const fire = (key, fn) => {
      if (played.has(key)) return;
      played.add(key);
      fn();
    };

    let finished = false;
    let rafId = 0;
    let startTs = 0;

    const finish = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(rafId);
      try {
        sessionStorage.setItem('intro-played', '1');
      } catch (e) {}
      box.classList.add('is-done');
      rootEl.classList.remove('intro-on');
      rootEl.classList.add('intro-off');
      letters.forEach((s) => {
        s.style.opacity = 1;
        s.style.transform = 'none';
        s.style.filter = 'none';
      });
      setTimeout(() => box.remove(), 900);
    };

    const frame = (ts) => {
      if (finished) return;
      if (!startTs) startTs = ts;
      const t = ts - startTs;

      /* nome: entra letra por letra */
      letters.forEach((s, i) => {
        const st = nameStart + i * T.letters;
        const p = easeOut(seg(t, st, st + 700));
        const outP = easeInOut(seg(t, nameOutStart + i * 35, nameOutStart + i * 35 + 420));
        const enter = {
          opacity: p,
          y: lerp(110, 0, p),
          z: lerp(-420, 0, p),
          rx: lerp(-72, 0, p),
          ry: lerp(28, 0, p),
          blur: lerp(14, 0, p),
          bright: lerp(0.4, 1, p),
        };
        if (outP > 0) {
          setCh(s, {
            opacity: lerp(enter.opacity, 0, outP),
            y: lerp(enter.y, -90, outP),
            z: lerp(enter.z, 260, outP),
            rx: lerp(enter.rx, 40, outP),
            ry: lerp(enter.ry, -18, outP),
            blur: lerp(enter.blur, 12, outP),
            bright: lerp(enter.bright, 0.5, outP),
          });
        } else {
          setCh(s, enter);
        }
        if (actx && t >= st && t < st + 60) fire('tick' + i, () => playTick(i));
      });

      const nameInP = easeOut(seg(t, nameStart, nameStart + 500));
      const nameOutP = easeInOut(seg(t, nameOutStart, nameOutStart + T.nameOut));
      const glowName = Math.max(0, Math.min(nameInP, 1 - nameOutP));

      /* kanji: impacto */
      const kIn = easeOutBack(seg(t, kanjiStart, kanjiStart + T.kanji));
      const kOut = easeIn(seg(t, zoomStart, zoomStart + T.zoom));
      setEl(
        kanjiEl,
        {
          opacity: Math.min(kIn, 1) * (1 - kOut * 0.35),
          s: lerp(0.45, 1, Math.min(Math.max(kIn, 0), 1)) * lerp(1, 7, kOut),
          z: lerp(-700, 0, Math.min(Math.max(kIn, 0), 1)) + kOut * 900,
          blur: lerp(26, 0, Math.min(Math.max(kIn, 0), 1)) + kOut * 14,
          rz: lerp(-4, 0, Math.min(Math.max(kIn, 0), 1)),
        },
        'translate(-50%, -50%)'
      );
      if (actx && t >= kanjiStart && t < kanjiStart + 80) fire('boom1', () => playBoom(false));
      if (actx && t >= zoomStart && t < zoomStart + 80) {
        fire('whoosh', playWhoosh);
        fire('shimmer', playShimmer);
        fire('boom2', () => playBoom(true));
      }

      /* legenda */
      const sIn = easeOut(seg(t, subStart, subStart + T.sub));
      setEl(
        subEl,
        {
          opacity: Math.min(sIn, 1) * (1 - kOut),
          y: lerp(26, 0, sIn) - kOut * 40,
          blur: lerp(8, 0, sIn) + kOut * 10,
        },
        'translate(-50%, 0)'
      );

      /* câmera do conjunto + fade final */
      const zoomP = easeIn(seg(t, zoomStart, zoomStart + T.zoom));
      const glow = Math.max(glowName * 0.55, (t >= kanjiStart ? Math.min(kIn, 1) : 0) * 0.85);
      const fade = t > total - 350 ? clamp(1 - (t - (total - 350)) / 350, 0, 1) : 1;
      setBox({
        opacity: fade,
        glow: glow * fade,
        s: lerp(1, 1.12, zoomP),
        z: zoomP * 320,
        rx: zoomP * -4,
      });

      if (t >= total) {
        finish();
        return;
      }
      rafId = requestAnimationFrame(frame);
    };

    /* pular: clique, toque, tecla ou gesto */
    const onGesture = () => {
      ensureAudio();
      if (skipEl) skipEl.classList.add('is-on');
    };
    const skip = () => {
      if (finished) return;
      setBox({ opacity: 0 });
      finish();
    };
    box.addEventListener('click', skip);
    box.addEventListener('touchstart', skip, { passive: true });
    doc.addEventListener('keydown', (e) => {
      if (finished) return;
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        if (e.key === ' ') e.preventDefault();
        skip();
      }
    });
    if (skipEl) {
      skipEl.addEventListener('click', (e) => {
        e.stopPropagation();
        skip();
      });
      skipEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          skip();
        }
      });
    }
    doc.addEventListener('pointerdown', onGesture, { once: true });
    doc.addEventListener('keydown', onGesture, { once: true });
    doc.addEventListener('touchstart', onGesture, { once: true, passive: true });

    rafId = requestAnimationFrame(frame);
    setTimeout(finish, total + 1500); /* trava de segurança */
  };

  const splitLetters = (node) => {
    const text = node.textContent || '';
    if (!text.trim() || node.querySelector('.ch')) return;
    node.textContent = '';
    [...text].forEach((ch, i) => {
      const span = el('span', { class: 'ch', style: `--c:${i}` });
      span.textContent = ch === ' ' ? '\u00A0' : ch;
      node.append(span);
    });
    node.classList.add('kinetic');
  };

  const kinetic = () => {
    const parts = $$('[data-athlete="nome-part1"], [data-athlete="nome-part2"]');
    if (!parts.length) return;
    if (!reduce) parts.forEach(splitLetters);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => parts.forEach((p) => p.classList.add('in')))
    );
  };

  /* ── 2. cartões de números: kanji + filete ───────────────────── */
  const stats = () => {
    const kanji = ['技', '夢', '汗'];
    $$('.stat-card').forEach((card, i) => {
      if ($('.stat-kanji', card)) return;
      card.append(el('span', { class: 'stat-kanji', 'aria-hidden': 'true', text: kanji[i % kanji.length] }));
      const label = $('.stat-label', card);
      const rule = el('span', { class: 'stat-rule', 'aria-hidden': 'true' });
      if (label) label.after(rule);
      else card.append(rule);
    });
  };

  /* ── 3. caminho: trilho que preenche e etapas acesas ─────────── */
  const pathProgress = () => {
    const path = $('.path');
    if (!path || $('.path-fill', path)) return;
    const fill = el('span', { class: 'path-fill', 'aria-hidden': 'true' });
    path.append(fill);
    const steps = $$('.step', path);
    let ticking = false;

    const update = () => {
      ticking = false;
      const r = path.getBoundingClientRect();
      const line = window.innerHeight * 0.66;
      const p = clamp((line - r.top) / Math.max(1, r.height), 0, 1);
      fill.style.transform = `scaleY(${p.toFixed(4)})`;
      steps.forEach((s) => {
        const sr = s.getBoundingClientRect();
        s.classList.toggle('is-on', sr.top + sr.height * 0.2 < line);
      });
    };

    window.addEventListener(
      'scroll',
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(update);
      },
      { passive: true }
    );
    update();
  };

  /* ── 4. navegação: seção ativa ───────────────────────────────── */
  const scrollSpy = () => {
    const links = $$('.top-nav a[href^="#"], .foot-links a[href^="#"], .sec-rail a[href^="#"]');
    if (!links.length) return;
    const targets = new Map();
    links.forEach((a) => {
      const id = a.getAttribute('href').slice(1);
      const sec = doc.getElementById(id);
      if (sec) {
        if (!targets.has(sec)) targets.set(sec, []);
        targets.get(sec).push(a);
      }
    });
    if (!targets.size) return;

    const order = $$('.section[id]').filter((s) => targets.has(s));
    let current = null;

    const setActive = (sec) => {
      if (sec === current) return;
      current = sec;
      links.forEach((a) => {
        a.classList.remove('is-active');
        a.removeAttribute('aria-current');
      });
      if (!sec) return;
      (targets.get(sec) || []).forEach((a) => {
        a.classList.add('is-active');
        a.setAttribute('aria-current', 'true');
      });
    };

    let ticking = false;
    const update = () => {
      ticking = false;
      const line = window.innerHeight * 0.42;
      let found = null;
      for (const sec of order) {
        const r = sec.getBoundingClientRect();
        if (r.top <= line && r.bottom > line) {
          found = sec;
          break;
        }
      }
      setActive(found);
    };
    const queue = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };

    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue, { passive: true });
    update();
  };

  /* ── 4b. abertura de capítulo + trilho lateral ───────────────── */
  const RAIL_NAMES = {
    numeros: 'Números',
    manifesto: 'Movimento',
    caminho: 'Caminho',
    modalidades: 'Modalidades',
    galeria: 'Momentos',
    medalhas: 'Conquistas',
  };

  const chapters = () => {
    const secs = $$('.section[data-mark]');
    if (!secs.length) return;
    const total = String(secs.length).padStart(2, '0');
    secs.forEach((sec) => {
      const head = $('.section-head', sec);
      if (!head || $('.sec-head-top', head)) return;
      const row = el('div', { class: 'sec-head-top', 'aria-hidden': 'true' });
      row.append(
        el('span', {
          class: 'sec-idx',
          html: `<b>${sec.dataset.mark}</b><i>/ ${total}</i>`,
        }),
        el('span', { class: 'sec-line' })
      );
      head.prepend(row);
    });
  };

  const rail = () => {
    if ($('.sec-rail')) return;
    const secs = $$('.section[data-mark]').filter((s) => s.id);
    if (secs.length < 3) return;
    const nav = el('nav', { class: 'sec-rail', 'aria-label': 'Atalhos das seções' });
    secs.forEach((sec) => {
      const eyebrow = $('.eyebrow', sec);
      const name =
        RAIL_NAMES[sec.id] ||
        (eyebrow ? eyebrow.textContent.trim() : '') ||
        `Seção ${sec.dataset.mark}`;
      const a = el('a', {
        class: 'rail-item',
        href: `#${sec.id}`,
        'aria-label': `${sec.dataset.mark} — ${name}`,
        title: name,
      });
      a.append(
        el('span', { class: 'rail-tick', 'aria-hidden': 'true' }),
        el('span', { class: 'rail-num', text: sec.dataset.mark })
      );
      nav.append(a);
    });
    doc.body.append(nav);
  };

  /* ── 4c. acabamento do hero ──────────────────────────────────── */
  const heroChrome = () => {
    const hero = $('.hero');
    if (!hero || $('.hero-side', hero)) return;
    const src = $('[data-athlete="modalidades"]');
    const label = (src ? src.textContent : 'Judô · Jiu-Jitsu').trim();
    if (label) hero.prepend(el('span', { class: 'hero-side', 'aria-hidden': 'true', text: label }));
  };

  /* ── 5. lightbox (galeria + medalhas) ────────────────────────── */
  const lightbox = () => {
    const cards = $$('#galeria-grid .media');
    const medal = $('.medals-img');
    if (!cards.length && !medal) return;

    const media = el('div', { class: 'lb-media' });
    const tag = el('span', { class: 'tag' });
    const text = el('span', { class: 'lb-text' });
    const count = el('span', { class: 'lb-count' });
    const cap = el('figcaption', { class: 'lb-cap' }, tag, text, count);
    const figure = el('figure', { class: 'lb-figure' }, media, cap);
    const closeBtn = el('button', { class: 'lb-close', type: 'button', 'aria-label': 'Fechar', html: ICON.close });
    const prevBtn = el('button', { class: 'lb-nav prev', type: 'button', 'aria-label': 'Mídia anterior', html: ICON.prev });
    const nextBtn = el('button', { class: 'lb-nav next', type: 'button', 'aria-label': 'Próxima mídia', html: ICON.next });
    const frame = el('div', { class: 'lb-frame' }, closeBtn, prevBtn, nextBtn, figure);
    const dlg = el('dialog', { class: 'lb', id: 'lb', 'aria-label': 'Mídia ampliada' }, frame);
    doc.body.append(dlg);

    let items = [];
    let index = 0;
    let opener = null;

    const pad = (n) => String(n).padStart(2, '0');

    const render = (i) => {
      const it = items[i];
      if (!it) return;
      const old = $('video', media);
      if (old) old.pause();
      media.textContent = '';
      if (it.type === 'video') {
        const v = el('video', {
          src: it.src,
          poster: it.poster || '',
          controls: '',
          playsinline: '',
          autoplay: '',
          muted: '',
        });
        v.muted = true;
        media.append(v);
        const p = v.play && v.play();
        if (p && p.catch) p.catch(() => {});
      } else {
        media.append(el('img', { src: it.src, alt: it.alt || it.caption || '' }));
      }
      tag.textContent = it.tag || '';
      tag.hidden = !it.tag;
      text.textContent = it.caption || '';
      count.textContent = `${pad(i + 1)} / ${pad(items.length)}`;
      dlg.dataset.single = items.length === 1 ? 'true' : 'false';
    };

    const lock = () => {
      const sbw = window.innerWidth - root.clientWidth;
      if (sbw > 0) doc.body.style.paddingRight = `${sbw}px`;
      root.classList.add('lb-open');
    };
    const unlock = () => {
      doc.body.style.paddingRight = '';
      root.classList.remove('lb-open');
    };

    const openAt = (list, i, node) => {
      items = list;
      index = i;
      opener = node || doc.activeElement;
      render(index);
      lock();
      if (typeof dlg.showModal === 'function') {
        if (!dlg.open) dlg.showModal();
      } else {
        dlg.setAttribute('open', '');
      }
      closeBtn.focus({ preventScroll: true });
    };

    const cleanup = () => {
      const v = $('video', media);
      if (v) v.pause();
      unlock();
      if (opener && opener.focus) opener.focus({ preventScroll: true });
      opener = null;
    };

    const close = () => {
      if (typeof dlg.close === 'function' && dlg.open) dlg.close();
      else {
        dlg.removeAttribute('open');
        cleanup();
      }
    };

    const step = (dir) => {
      if (items.length < 2) return;
      index = (index + dir + items.length) % items.length;
      render(index);
    };

    dlg.addEventListener('close', cleanup);
    closeBtn.addEventListener('click', close);
    prevBtn.addEventListener('click', () => step(-1));
    nextBtn.addEventListener('click', () => step(1));
    dlg.addEventListener('click', (e) => {
      if (e.target.closest('.lb-media, .lb-cap, .lb-nav, .lb-close')) return;
      close();
    });
    dlg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        step(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        step(-1);
      }
    });

    const activate = (node, list, i) => {
      node.addEventListener('click', () => openAt(list, i, node));
      node.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openAt(list, i, node);
        }
      });
    };

    const list = cards
      .map((card) => {
        const v = $('video', card);
        const img = $('img', card);
        const capP = $('.media-cap p', card);
        const tagEl = $('.media-cap .tag', card);
        const caption = capP ? capP.textContent.trim() : '';
        const tagText = tagEl ? tagEl.textContent.trim() : '';
        if (v) {
          return {
            type: 'video',
            src: v.getAttribute('src'),
            poster: v.getAttribute('poster'),
            caption,
            tag: tagText || 'Vídeo',
            node: card,
          };
        }
        if (img) {
          return {
            type: 'image',
            src: img.currentSrc || img.getAttribute('src'),
            alt: img.getAttribute('alt') || caption,
            caption,
            tag: tagText || 'Foto',
            node: card,
          };
        }
        return null;
      })
      .filter(Boolean);

    list.forEach((it, i) => {
      const card = it.node;
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `Ampliar ${it.tag.toLowerCase()}: ${it.caption}`);
      activate(card, list, i);
    });

    if (medal) {
      const capEl = $('.medals-cap');
      const caption = capEl ? capEl.textContent.trim() : '';
      const one = [
        {
          type: 'image',
          src: medal.currentSrc || medal.getAttribute('src'),
          alt: medal.getAttribute('alt') || '',
          caption,
          tag: 'Conquistas',
          node: medal,
        },
      ];
      medal.tabIndex = 0;
      medal.setAttribute('role', 'button');
      medal.setAttribute('aria-label', 'Ampliar imagem das medalhas');
      activate(medal, one, 0);
      if (capEl && !$('.zoom-hint', capEl)) {
        capEl.append(el('span', { class: 'zoom-hint', text: 'toque para ampliar' }));
      }
    }
  };

  /* ── 6. voltar ao topo ───────────────────────────────────────── */
  const toTop = () => {
    if ($('.to-top')) return;
    const btn = el('a', { class: 'to-top', href: '#topo', 'aria-label': 'Voltar ao topo', html: ICON.up });
    doc.body.append(btn);
    let ticking = false;
    const update = () => {
      ticking = false;
      btn.classList.toggle('is-on', window.scrollY > window.innerHeight * 0.9);
    };
    window.addEventListener(
      'scroll',
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(update);
      },
      { passive: true }
    );
    update();
  };

  /* ── boot ────────────────────────────────────────────────────── */
  const boot = () => {
    intro();
    kinetic();
    stats();
    heroChrome();
    chapters();
    rail();
    pathProgress();
    scrollSpy();
    lightbox();
    toTop();
  };

  if (window.__site) {
    boot();
    return;
  }
  let tries = 0;
  const timer = setInterval(() => {
    tries += 1;
    if (window.__site || tries > 60) {
      clearInterval(timer);
      boot();
    }
  }, 25);
})();
