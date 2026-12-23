(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, page = $('#page'), menu = $('#menu');
  let Z = 1, moved = -1e9;

  /* fit the 390 design to the phone; on a computer show it at true size in the middle */
  const fit = () => {
    const w = document.documentElement.clientWidth;
    Z = w <= 600 ? w / 390 : 1;
    page.style.zoom = menu.style.zoom = Z;
    document.documentElement.style.setProperty('--vh', innerHeight / Z + 'px');
  };
  fit(); addEventListener('resize', fit);

  /* pieces that sit on the same line follow each other */
  $$('.sec').forEach((s) => {
    let y = -99, n = 0;
    $$(':scope > svg.a', s).forEach((e) => { const v = +e.dataset.y; n = Math.abs(v - y) < 40 ? n + 1 : 0; y = v; e.style.setProperty('--d', n * 110 + 'ms'); });
    $$('.car', s).forEach((c) => $$('.card', c).forEach((e, i) => e.style.setProperty('--d', Math.min(i, 3) * (c.matches('.tabs') ? 70 : 110) + 'ms')));
  });

  /* reveal: each piece starts when it reaches the screen */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    (e.target.matches('.car') ? $$('.a', e.target) : [e.target]).forEach((x) => x.classList.add('in'));
  }), { rootMargin: '0px 0px -10% 0px' });
  $$('.a').filter((x) => !x.closest('.car')).concat($$('.car')).forEach((x) => io.observe(x));

  function swipe(el, fn) {
    let s = null;
    el.addEventListener('pointerdown', (e) => { s = [e.clientX, e.clientY]; });
    el.addEventListener('pointerup', (e) => {
      if (!s) return;
      const dx = e.clientX - s[0], dy = e.clientY - s[1]; s = null;
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) { moved = performance.now(); fn(dx < 0 ? 1 : -1); }
    });
    el.addEventListener('pointercancel', () => { s = null; });
  }

  /* hero slides (only where the design has more than one) */
  const hero = $('.hero'), sl = $$('.slide');
  sl[0].classList.add('first');
  if (sl.length > 1) {
    const streak = $('.streak');
    let cur = 0, timer, busy = false, paused = RM;
    hero.classList.toggle('paused', paused);
    const wait = () => { clearTimeout(timer); if (!paused) timer = setTimeout(() => go(1), 5500); };
    const go = (dir) => {
      if (busy) return;
      busy = true; clearTimeout(timer);
      const a = sl[cur]; cur = (cur + dir + sl.length) % sl.length; const b = sl[cur];
      sl.forEach((s) => s.classList.remove('first', 'go', 'l', 'out'));
      a.classList.remove('on'); a.classList.add('out');
      b.classList.toggle('l', dir < 0); b.classList.add('on', 'go');
      streak.classList.remove('run', 'l'); void streak.offsetWidth;
      streak.classList.toggle('l', dir < 0); streak.classList.add('run');
      setTimeout(() => { a.classList.remove('out'); busy = false; wait(); }, RM ? 0 : 1080);
    };
    $('.prev').onclick = () => go(-1);
    $('.next').onclick = () => go(1);
    $('.pause').onclick = () => { paused = !paused; hero.classList.toggle('paused', paused); wait(); };
    swipe($('.slides'), go);
    wait();
  }

  /* audience switcher */
  const biz = $('.biz');
  if (biz) {
    const set = (i) => biz.classList.toggle('s1', !!i);
    $$('.sb', biz).forEach((b) => { b.onclick = () => set(+b.dataset.i); });
    swipe(biz, (d) => set(d > 0 ? 1 : 0));
  }

  /* swipe rows: dots follow the finger, a mouse can drag too */
  $$('.car:not(.tabs)').forEach((car) => {
    const all = $$('.card', car), nx = car.nextElementSibling, dots = nx && nx.matches('.dots') ? $$('button', nx) : [], sheen = $('.sheen', car);
    const live = () => all.filter((c) => !c.classList.contains('gone'));
    const gap = parseFloat(getComputedStyle(all[0].parentNode).columnGap) || 0;
    const step = () => ((live()[0] || all[0]).offsetWidth || 300) + gap;
    const to = (i) => car.scrollTo({ left: i * step(), behavior: RM ? 'auto' : 'smooth' });
    const mark = () => {
      const n = live().length, max = car.scrollWidth - car.clientWidth;
      const i = n > 1 && car.scrollLeft >= max - 4 ? n - 1 : Math.round(car.scrollLeft / step());
      dots.forEach((d, k) => { d.classList.toggle('on', k === i); d.style.display = k < n ? '' : 'none'; });
      if (sheen && i === n - 1) sheen.classList.add('run');
    };
    car.mark = mark;
    car.addEventListener('scroll', mark, { passive: true });
    dots.forEach((d, i) => { d.onclick = () => { if (!car.classList.contains('lock')) to(i); }; });
    let m = null;
    car.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && !car.classList.contains('lock')) m = [e.clientX, car.scrollLeft]; });
    addEventListener('pointermove', (e) => { if (m && Math.abs(e.clientX - m[0]) > 4) { car.classList.add('drag'); car.scrollLeft = m[1] - (e.clientX - m[0]) / Z; } });
    addEventListener('pointerup', (e) => {
      if (!m) return;
      const dx = (e.clientX - m[0]) / Z, from = Math.round(m[1] / step()); m = null;
      if (Math.abs(dx) < 5) { car.classList.remove('drag'); return; }
      moved = performance.now();
      const by = Math.abs(dx) > 30 ? -Math.sign(dx) * Math.max(1, Math.round(Math.abs(dx) / step())) : 0;
      to(Math.max(0, Math.min(live().length - 1, from + by)));
      setTimeout(() => car.classList.remove('drag'), 450);
    });
  });

  /* service cards: a stacked deck that fans out into the row as you scroll */
  const dir = $('.deck'), deck = dir ? $$('.card', dir) : [], ddots = dir && dir.nextElementSibling, ROT = [-6, 5, -3, 6, -5, 3];
  let open = RM || !dir;
  function openDeck() {
    if (open) return;
    open = true; dir.classList.remove('lock'); ddots.style.opacity = '';
    deck.forEach((c) => { c.style.transform = c.style.zIndex = ''; });
  }
  function fan() {
    if (open) return;
    const top = dir.getBoundingClientRect().top, vh = innerHeight, mid = dir.clientWidth / 2;
    const raw = Math.min(1, Math.max(0, (vh * .74 - top) / (vh * .46))), p = raw * raw * (3 - 2 * raw);
    deck.forEach((c, i) => {
      const q = 1 - Math.min(1, Math.max(0, p * 1.15 - i * .03)), dx = mid - (c.offsetLeft + c.offsetWidth / 2);
      c.style.transform = `translate(${dx * q}px, ${(i - 2.5) * 5 * q}px) rotate(${ROT[i % 6] * q}deg) scale(${1 - .14 * q})`;
      c.style.zIndex = 10 - i;
    });
    ddots.style.opacity = Math.max(0, (raw - .8) / .2);
    if (raw >= 1) openDeck();
  }
  if (!open) { dir.classList.add('lock'); deck.forEach((c) => c.classList.remove('a', 'rise')); fan(); }

  /* topic list: one row open at a time, the section grows with it */
  const rows = $$('.row > button'), host = rows[0] && rows[0].closest('.sec'), H = host && host.offsetHeight;
  const grow = () => {
    const o = rows.find((b) => b.getAttribute('aria-expanded') === 'true');
    host.style.height = H + (o ? $('.fold > div > div', o.parentNode).offsetHeight : 0) + 'px';
  };
  rows.forEach((b) => { b.onclick = () => {
    const on = b.getAttribute('aria-expanded') !== 'true';
    rows.forEach((r) => r.setAttribute('aria-expanded', on && r === b)); grow();
  }; });

  /* directory: switch between all cards and one topic at a time */
  const ds = $('.tg') && $('.tg').parentNode;
  if (ds) {
    const tt = $$('.tt', ds), tp = $$('.tp', ds), strip = $('.tstrip', ds), vb = $$('.vb', ds), all = $('.vw.all', ds), one = $('.vw.one', ds);
    let at = 0;
    const size = () => { if (ds.classList.contains('tv')) ds.style.height = tp[at].dataset.h + 'px'; else grow(); };
    const topic = (i, dir) => {
      at = (i + tp.length) % tp.length;
      one.style.setProperty('--dir', dir);
      tt.forEach((t, k) => { t.classList.toggle('on', k === at); t.setAttribute('aria-selected', k === at); });
      tp.forEach((t, k) => { t.classList.toggle('on', k === at); t.inert = k !== at; });
      strip.scrollTo({ left: tt[at].offsetLeft + tt[at].offsetWidth / 2 - 195, behavior: RM ? 'auto' : 'smooth' });
      size();
    };
    const view = (v) => {
      openDeck(); ds.classList.toggle('tv', v); all.inert = v; one.inert = !v;
      vb.forEach((b) => b.setAttribute('aria-pressed', (b.dataset.v === '1') === v)); size();
    };
    vb.forEach((b) => { b.onclick = () => view(b.dataset.v === '1'); });
    tt.forEach((t, i) => { t.onclick = () => { if (i !== at) topic(i, i > at ? 1 : -1); }; });
    $$('.ta', ds).forEach((b) => { b.onclick = () => topic(at + +b.dataset.d, +b.dataset.d); });
    swipe($('.tps', ds), (d) => topic(at + d, d));
    topic(0, 1); one.inert = true;
  }

  /* category tabs filter the row below them */
  $$('.tabs').forEach((bar) => {
    const sec = bar.parentNode, row = $('.car:not(.tabs)', sec), chips = $$('.ft', bar);
    const tabs = chips.length ? chips : $$('.tab', bar), cards = $$('.card', row);
    const none = document.createElement('p');
    none.className = 'none'; none.setAttribute('role', 'status'); none.style.top = row.offsetTop + 150 + 'px'; sec.append(none);
    const skin = chips.length ? tabs.map((t) => ({ r: $('rect', t), p: $$('path', t) })) : null;
    const attr = (el, d) => (el && el.getAttribute('fill')) || d;
    const on = skin && [attr(skin[0].r, '#0057b8'), attr(skin[0].p[0], '#fff')], off = skin && attr(skin[1].p[0], '#374057');
    const pick = (i, first) => {
      tabs.forEach((t, k) => {
        t.setAttribute('aria-pressed', k === i);
        if (!skin) { t.classList.toggle('on', k === i); t.classList.toggle('off', k !== i); return; }
        if (skin[k].r) skin[k].r.setAttribute('fill', k === i ? on[0] : 'transparent');
        skin[k].p.forEach((p) => p.setAttribute('fill', k === i ? on[1] : off));
      });
      if (first) return;
      const key = tabs[i].dataset.t; let n = 0;
      cards.forEach((c) => {
        const hit = i === 0 || c.dataset.cat === key || (chips.length > 0 && key.startsWith(c.dataset.cat));
        c.classList.toggle('gone', !hit); c.classList.remove('swap'); void c.offsetWidth;
        if (hit) { c.style.setProperty('--d', n++ * 90 + 'ms'); c.classList.add('in', 'swap'); }
      });
      none.textContent = n ? '' : 'ยังไม่มีรายการในหมวดนี้'; none.classList.toggle('on', !n);
      row.scrollLeft = 0; row.mark();
      const t = tabs[i].getBoundingClientRect(), b = bar.getBoundingClientRect();
      bar.scrollBy({ left: (t.left + t.width / 2 - b.left - b.width / 2) / Z, behavior: RM ? 'auto' : 'smooth' });
    };
    tabs.forEach((t, i) => {
      const act = () => { if (row === dir) openDeck(); pick(i); };
      t.addEventListener('click', act);
      if (chips.length) t.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
    });
    pick(0, true);
  });

  /* anchor bar on the home loan page */
  const bar = $('.abar'), ats = $$('.at'), act = $('.act');
  let cur = 0, hold = 0;
  const secs = ats.map((b) => $('#' + b.dataset.to)), mid = (b) => b.offsetLeft + b.offsetWidth / 2;
  const labels = $$('.al'), x0 = act && +act.getAttribute('x');
  const paint = (i) => {
    act.style.x = x0 + ats[i].offsetLeft - ats[0].offsetLeft + 'px'; act.style.width = ats[i].offsetWidth + 'px';
    labels.forEach((l, k) => l.classList.toggle('on', k === i));
  };
  if (ats.length) paint(0);
  const light = (i) => {
    if (i === cur) return;
    cur = i;
    paint(i);
    ats.forEach((b, k) => b.setAttribute('aria-current', k === i));
    bar.scrollTo({ left: mid(ats[i]) - 195, behavior: RM ? 'auto' : 'smooth' });
  };
  ats.forEach((b, i) => { b.onclick = () => {
    openDeck(); light(i); hold = performance.now() + 1100;
    scrollTo({ top: scrollY + secs[i].getBoundingClientRect().top - 128 * Z, behavior: RM ? 'auto' : 'smooth' });
  }; });
  const spy = () => {
    if (!ats.length || performance.now() < hold) return;
    let k = 0, best = -1e9;
    secs.forEach((s, i) => { const t = s.getBoundingClientRect().top - 180 * Z; if (t <= 0 && t > best) { best = t; k = i; } });
    light(k);
  };

  const nav = $('.nav');
  let tick = false;
  addEventListener('scroll', () => {
    if (tick) return;
    tick = true;
    requestAnimationFrame(() => { tick = false; fan(); spy(); nav.classList.toggle('up', scrollY > 60 * Z); });
  }, { passive: true });

  /* links inside the artwork; a swipe is not a tap */
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]');
    if (g && performance.now() - moved > 300) location.href = g.dataset.go;
  });

  /* full-screen menu */
  const show = (on) => {
    menu.classList.toggle('on', on); menu.setAttribute('aria-hidden', !on); menu.inert = !on;
    document.documentElement.style.overflow = on ? 'hidden' : '';
    if (on) { fold(false); $('.mscroll').scrollTop = 0; $('.mclose').focus({ preventScroll: true }); } else $('#open').focus({ preventScroll: true });
  };
  menu.inert = true;
  const dep = $('.dep'), fold = (on) => dep.setAttribute('aria-expanded', on);
  dep.onclick = () => fold(dep.getAttribute('aria-expanded') !== 'true');
  $('#open').onclick = () => show(true);
  $('.mclose').onclick = () => show(false);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('on')) show(false); });
})();
