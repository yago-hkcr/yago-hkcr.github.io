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

  /* ── 1. entrada cinética do nome ─────────────────────────────── */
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
