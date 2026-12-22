(() => {
  const D = window.DEMO, page = document.getElementById('page'), hovL = document.getElementById('hov'), hotL = document.getElementById('hot');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const px = (el, r) => Object.assign(el.style, { left: r[0] + 'px', top: r[1] + 'px', width: r[2] + 'px', height: r[3] + 'px' });
  const inR = (x, y, r) => x >= r[0] && x <= r[0] + r[2] && y >= r[1] && y <= r[1] + r[3];

  /* ---- fit 1440 design to the window ---- */
  let Z = 1, last = null;
  function fit() {
    Z = Math.min(1, innerWidth / 1440);
    page.style.zoom = Z === 1 ? '' : Z;
  }
  // floating actions stay pinned to the right edge
  const fab = document.getElementById('fab');
  function placeFab() {
    if (!fab) return; const b = page.getBoundingClientRect();
    fab.style.transform = `scale(${Z})`; fab.style.left = (b.left + 1221 * Z) + 'px';
    fab.style.top = Math.min(778 * Z, innerHeight - 190 * Z) + 'px';
  }
  fit(); placeFab(); addEventListener('resize', () => { fit(); placeFab(); });
  const toPage = (e) => { const b = page.getBoundingClientRect(); const k = 1440 / b.width; return [(e.clientX - b.left) * k, (e.clientY - b.top) * k]; };

  /* ---- hover overlays ---- */
  const hovs = [];
  const addHover = (h, st, v) => {
    const im = new Image(); im.className = 'hv' + (h.z ? ' z1' : ''); im.src = h.src; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
    px(im, h.r); hovL.appendChild(im);
    hovs.push({ el: im, hit: h.hit, st, v });
  };
  D.hovers.forEach((h) => addHover(h, -1, -1));

  /* ---- links ---- */
  const hot = [];
  D.links.forEach((l) => {
    const a = document.createElement('a'); a.href = l.href; px(a, l.r);
    if (/^https?:/.test(l.href)) { a.target = '_blank'; a.rel = 'noopener'; }
    hotL.appendChild(a); hot.push(l.r);
  });
  (D.anchors || []).forEach(([x, y, w, h, to]) => {
    const b = document.createElement('button'); b.type = 'button'; px(b, [x, y, w, h]); hotL.appendChild(b); hot.push([x, y, w, h]);
    b.addEventListener('click', () => scrollTo({ top: (to - 140) * Z + page.offsetTop, behavior: RM ? 'auto' : 'smooth' }));
  });

  /* ---- mega menu ---- */
  let mega = null;
  if (D.mega) {
    mega = new Image(); mega.id = 'mega'; mega.src = D.megaImg; mega.alt = ''; page.appendChild(mega);
  }
  const megaZone = D.mega ? [[D.mega[0], D.mega[1], D.mega[2], 62], [40, 152, 1360, 495]] : [];

  /* ---- state machines ---- */
  const S = D.states.map((s, si) => {
    const box = document.querySelector(`.st[data-st="${si}"]`);
    const imgs = s.vars.map((v, vi) => {
      const im = new Image(); im.className = 'v'; im.src = v.src; im.alt = ''; im.decoding = 'async';
      if (vi !== s.start) im.loading = 'lazy';
      box.appendChild(im); return im;
    });
    s.vars.forEach((v, vi) => v.hov.forEach((h) => addHover(h, si, vi)));
    if (/^Hero/.test(s.name || '')) { box.classList.add('hx'); const sk = document.createElement('i'); sk.className = 'hx-streak'; box.appendChild(sk); const nv = new Image(); nv.className = 'hx-nav'; nv.src = s.vars[s.start].src; nv.alt = ''; box.appendChild(nv); }
    // rich transition layers (photo settles + copy floats up)
    const fxw = s.vars.map((v) => {
      if (!v.fx) return null;
      box.classList.add('fx');
      const w = document.createElement('div'); w.className = 'fxw';
      w.innerHTML = `<img class="fbg" src="${v.fx.bg}" alt="" decoding="async"><img class="ftx" src="${v.fx.tx}" alt="" decoding="async" style="left:${v.fx.r[0]}px;top:${v.fx.r[1]}px;width:${v.fx.r[2]}px;height:${v.fx.r[3]}px">`;
      box.appendChild(w); return w;
    });
    const M = { s, si, box, imgs, fxw, cur: -1, timer: null };
    if (s.vars.some((v) => v.drag)) box.classList.add('drag');
    let sx = null;
    box.addEventListener('pointerdown', (e) => { if (s.vars[M.cur].drag) { sx = e.clientX; } });
    box.addEventListener('pointerup', (e) => {
      if (sx === null) return; const dx = e.clientX - sx; sx = null;
      const v = s.vars[M.cur];
      if (Math.abs(dx) > 40) { const to = dx < 0 ? v.next : v.prev; if (to != null) go(M, to, dx < 0 ? 1 : -1); M.dragged = true; }
    });
    go(M, s.start, 0, true);
    return M;
  });

  function go(M, n, dir, instant) {
    const { s, imgs, box } = M; const prev = M.cur;
    if (n === prev) return;
    clearTimeout(M.timer);
    const pv = prev >= 0 ? s.vars[prev] : null;
    const tr = pv && pv.timeout && pv.timeout.to === n ? pv.timeout.tr : 'SMART_ANIMATE';
    let dur = instant || RM ? 0 : (tr === 'DISSOLVE' ? .35 : (pv && pv.timeout && pv.timeout.d < .1 ? .7 : .5));
    // hero banner: diagonal light-sweep between slides, then copy sweeps in
    let hx = null;
    if (box.classList.contains('hx') && prev >= 0 && dur) {
      const tn = s.vars[n].name || '', pn = s.vars[prev].name || '';
      hx = /ก่อนเข้า/.test(tn) ? 'slide' : (/แสดง/.test(tn) && /ก่อนเข้า/.test(pn) ? 'text' : 'slide');
      dur = hx === 'slide' ? 1.05 : .95;
      imgs.forEach((x) => x.classList.remove('fx-slide', 'fx-text', 'fx-out', 'fx-l'));
      if (hx === 'slide') {
        imgs[prev].classList.add('fx-out'); if (dir < 0) imgs[n].classList.add('fx-l');
        const sk = box.querySelector('.hx-streak'); if (sk) { sk.classList.toggle('fx-l', dir < 0); sk.classList.remove('run'); void sk.offsetWidth; sk.classList.add('run'); }
      }
      imgs[n].classList.add('fx-' + hx); dir = 0;
    }
    const fw = M.fxw && M.fxw[n];
    if (fw && prev >= 0 && dur) {
      dur = 1.3;
      M.fxw.forEach((w) => w && w !== fw && w.classList.remove('play'));
      fw.classList.remove('play'); void fw.offsetWidth; fw.classList.add('play');
      clearTimeout(M.fxT); M.fxT = setTimeout(() => fw.classList.remove('play'), 1400);
    } else if (M.fxw) M.fxw.forEach((w) => w && w.classList.remove('play'));
    box.style.setProperty('--tr', dur + 's');
    imgs.forEach((im, i) => { im.classList.remove('stay', 'from-l', 'from-r', 'go'); if (i !== n && i !== prev) im.classList.remove('on'); });
    const im = imgs[n];
    if (prev >= 0) { imgs[prev].classList.remove('on'); imgs[prev].classList.add('stay'); }
    if (dir && !RM) { im.classList.add(dir > 0 ? 'from-r' : 'from-l'); void im.offsetWidth; }
    im.classList.add('on'); requestAnimationFrame(() => im.classList.add('go'));
    M.cur = n;
    setTimeout(() => { if (M.cur === n && prev >= 0) imgs[prev].classList.remove('stay'); }, dur * 1000 + 30);
    // hotspots
    box.querySelectorAll('.ck').forEach((b) => b.remove());
    const v = s.vars[n];
    v.clicks.forEach((c) => {
      const b = document.createElement(c.href ? 'a' : 'button'); b.className = 'ck'; px(b, c.r);
      if (c.href) { b.href = c.href; if (/^https?:/.test(c.href)) b.target = '_blank'; }
      else {
        b.type = 'button';
        const d = /prev|card 1|dot 1/i.test(c.n) && !/next/i.test(c.n) ? -1 : 1;
        b.addEventListener('click', (e) => { if (M.dragged) { M.dragged = false; return; } go(M, c.to, /arrow|prev|next/i.test(c.n) || s.vars[n].drag ? (c.to === v.prev ? -1 : 1) : 0); });
      }
      box.appendChild(b);
    });
    if (v.timeout) M.timer = setTimeout(() => go(M, v.timeout.to, 0), Math.max(v.timeout.d * 1000, dur * 1000 + 20));
    refresh();
  }

  /* ---- pointer engine: hovers, mega menu, cursor ---- */
  function refresh() { if (last) track(last); }
  function track(p) {
    last = p; const [x, y] = p; let hand = false;
    hovs.forEach((h) => {
      const act = (h.st < 0 || S[h.st].cur === h.v) && inR(x, y, h.hit);
      h.el.classList.toggle('on', act); if (act) hand = true;
    });
    if (mega) {
      const on = mega.classList.contains('on') ? megaZone.some((r) => inR(x, y, r)) : inR(x, y, megaZone[0]);
      mega.classList.toggle('on', on);
    }
    if (hot.some((r) => inR(x, y, r))) hand = true;
    page.classList.toggle('hand', hand);
  }
  page.addEventListener('pointermove', (e) => track(toPage(e)));
  page.addEventListener('pointerleave', () => { last = null; hovs.forEach((h) => h.el.classList.remove('on')); mega && mega.classList.remove('on'); });

  /* ---- scroll reveal ---- */
  const blks = [...document.querySelectorAll('.blk')];
  const onIn = (es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const b = e.target; b.classList.add('in'); io.unobserve(b);
    if (b.dataset.fin && !b.classList.contains('scrub')) b._fin = setTimeout(() => b.classList.add('fin'), +b.dataset.fin);
    setTimeout(() => b.classList.add('done'), 1600);
  });
  const io = new IntersectionObserver(onIn, { threshold: 0, rootMargin: '0px 0px -15% 0px' });
  // short bands start as soon as they enter the screen
  const io0 = new IntersectionObserver(onIn, { threshold: 0, rootMargin: '0px 0px -4% 0px' });
  function arm() { blks.forEach((b) => (b.classList.contains('cho-band') ? io0 : io).observe(b)); }
  if (RM) blks.forEach((b) => b.classList.add('in', 'done', 'fin')); else requestAnimationFrame(() => requestAnimationFrame(arm));

  addEventListener('scroll', () => {
    last = null;
    blks.forEach((b) => { if (!b.classList.contains('in') && b.getBoundingClientRect().bottom < 0) { io.unobserve(b); io0.unobserve(b); b.classList.add('in', 'done', 'fin'); } });
  }, { passive: true });
  /* ---- scroll-scrubbed gather: cards start stacked in the centre, spread to place as you scroll ---- */
  const ROT = [-7, 5, -3, 6, -5, 3];
  const scr = blks.filter((b) => b.classList.contains('scrub')).map((b) => {
    const cards = [...b.querySelectorAll('.a-gather')]; const tabs = [...b.querySelectorAll('.a-gtab')];
    const box = (el) => ({ x: parseFloat(el.style.left), y: parseFloat(el.style.top), w: parseFloat(el.style.width), h: parseFloat(el.style.height) });
    const bx = cards.map(box);
    const cy = +b.dataset.cy || 360; const hh = bx.reduce((a, r) => a + r.h, 0) / bx.length / 2; // deck sits just under the heading
    cards.forEach((el, i) => { const r = bx[i]; el._dx = 720 - (r.x + r.w / 2); el._dy = cy - (r.y + r.h / 2) + (i - (cards.length - 1) / 2) * 6; el._r = ROT[i % ROT.length]; el.style.zIndex = 3 + cards.length - i; });
    return { b, cards, tabs, cy, hh };
  });
  const ease = (t) => t * t * (3 - 2 * t);
  function scrub() {
    scr.forEach((o) => {
      if (o.b.classList.contains('fin')) return;
      const top = o.b.getBoundingClientRect().top; const vh = innerHeight;
      const t0 = vh - (o.cy - o.hh + 10) * Z, t1 = vh - o.b.offsetHeight * 0.5 * Z; const raw = Math.min(1, Math.max(0, (t0 - top) / Math.max(1, t0 - t1)));
      const p = ease(raw);
      o.cards.forEach((el, i) => {
        const k = Math.min(1, Math.max(0, p * 1.12 - i * 0.02));
        const q = 1 - k;
        el.style.transform = `translate(${el._dx * q}px, ${el._dy * q}px) rotate(${el._r * q}deg) scale(${1 - 0.16 * q})`;
        el.style.boxShadow = 'none';
      });
      o.tabs.forEach((el) => { el.style.opacity = Math.min(1, Math.max(0, (raw - 0.85) / 0.15)); });
      if (raw >= 1) { o.b.classList.add('in'); setTimeout(() => o.b.classList.add('done', 'fin'), 350); }
    });
  }
  if (!RM && scr.length) { addEventListener('scroll', () => requestAnimationFrame(scrub), { passive: true }); addEventListener('resize', scrub); scrub(); }
  else scr.forEach((o) => o.b.classList.add('in', 'done', 'fin'));
  const rp = document.getElementById('replay'); rp && rp.addEventListener('click', () => {
    blks.forEach((b) => { clearTimeout(b._fin); b.classList.remove('in', 'done', 'fin'); });
    scrollTo({ top: 0 });
    S.forEach((M) => go(M, M.s.start, 0, true));
    setTimeout(arm, 60);
  });
})();
