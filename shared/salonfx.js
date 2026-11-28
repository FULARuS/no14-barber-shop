/* Extra animations for salon demo sites. Each site opts in with <body data-fx="split tilt magnet spot count parallax progress clip">.
   Everything is disabled for prefers-reduced-motion and ?static=1. */
(function () {
  const body = document.body, fx = (body.dataset.fx || '').split(/\s+/);
  const off = matchMedia('(prefers-reduced-motion: reduce)').matches || /static=1/.test(location.search);
  const on = k => fx.includes(k);
  if (off) { document.querySelectorAll('[data-count]').forEach(e => e.textContent = e.dataset.count); document.documentElement.classList.add('fx-off'); return; }

  /* split: letters of [data-split] fly in one after another */
  if (on('split')) {
    document.querySelectorAll('[data-split]').forEach(el => {
      let i = 0;
      const walk = n => [...n.childNodes].forEach(c => {
        if (c.nodeType === 3) {
          const f = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { f.appendChild(document.createTextNode(' ')); return; }
            const wd = document.createElement('span'); wd.style.cssText = 'display:inline-block;white-space:nowrap';
            [...part].forEach(ch => { const s = document.createElement('span'); s.className = 'sp'; s.textContent = ch; s.style.setProperty('--i', i++); wd.appendChild(s); });
            f.appendChild(wd);
          });
          c.replaceWith(f);
        } else if (c.nodeType === 1) walk(c);
      });
      walk(el); el.classList.add('split-on');
    });
  }

  /* tilt: 3D tilt following the pointer on [data-tilt] */
  if (on('tilt')) document.querySelectorAll('[data-tilt]').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-6px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });

  /* magnet: buttons lean toward the pointer */
  if (on('magnet')) document.querySelectorAll('.btn').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px,${(e.clientY - r.top - r.height / 2) * .28}px)`; });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });

  /* spot: pointer spotlight on [data-spot] */
  if (on('spot')) document.querySelectorAll('[data-spot]').forEach(el => {
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
  });

  /* count: numbers count up when visible */
  if (on('count')) {
    const io = new IntersectionObserver(es => es.forEach(x => {
      if (!x.isIntersecting) return; io.unobserve(x.target);
      const el = x.target, end = parseFloat(el.dataset.count), dec = (el.dataset.count.split('.')[1] || '').length, t0 = performance.now();
      const tick = t => { const p = Math.min(1, (t - t0) / 1400), v = end * (1 - Math.pow(1 - p, 3)); el.textContent = v.toFixed(dec); if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }), { threshold: .4 });
    document.querySelectorAll('[data-count]').forEach(e => io.observe(e));
  } else document.querySelectorAll('[data-count]').forEach(e => e.textContent = e.dataset.count);

  /* parallax: [data-parallax="0.15"] moves slower/faster than the scroll */
  if (on('parallax')) {
    const els = [...document.querySelectorAll('[data-parallax]')];
    const upd = () => { const y = scrollY; els.forEach(e => { e.style.transform = `translate3d(0,${(y * parseFloat(e.dataset.parallax)).toFixed(1)}px,0)`; }); };
    addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true }); upd();
  }

  /* progress: thin scroll progress bar */
  if (on('progress')) {
    const bar = document.createElement('div'); bar.className = 'fx-progress'; document.body.appendChild(bar);
    addEventListener('scroll', () => { const h = document.documentElement; bar.style.transform = `scaleX(${scrollY / Math.max(1, h.scrollHeight - innerHeight)})`; }, { passive: true });
  }

  /* clip: images reveal with a clip-path wipe */
  if (on('clip')) {
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('clip-in'); io.unobserve(x.target); } }), { threshold: .2 });
    document.querySelectorAll('[data-clip]').forEach(e => io.observe(e));
  }
})();
