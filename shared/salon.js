/* Shared engine for hair-salon demo sites: language switch, scroll reveal, master + time booking.
   Each site defines window.SALON (config) and window.I18N (texts, en/tr/ru) before loading this file.
   SALON = { slug, phone:'905...', step:30, hours:{0:[open,close]|null ... 6}, // 0 = Sunday, "HH:MM"
             masters:[{id,name,role:{en,tr,ru},init, photo?}], services:[{id}] }
   Booking never talks to a server: it builds a WhatsApp message to the salon (Turkish text). */
(function () {
  const S = window.SALON, TXT = window.I18N;
  const BK = {
    en: { 'bk.m': 'Choose your master', 'bk.any': 'Any master', 'bk.anyr': 'First free chair', 'bk.d': 'Pick a day', 'bk.t': 'Pick a time', 'bk.s': 'What are we doing?',
      'bk.free': 'Next free', 'bk.today': 'Today', 'bk.tom': 'Tomorrow', 'bk.closed': 'Closed', 'bk.none': 'No free slots this day',
      'bk.name': 'Your name', 'bk.go': 'Send request on WhatsApp', 'bk.pick': 'Choose master, day, time and service', 'bk.sum': 'Your visit',
      'bk.demo': 'Demo concept: free/busy slots are an example. On a live site they come from the salon’s own calendar.' },
    tr: { 'bk.m': 'Ustanı seç', 'bk.any': 'Fark etmez', 'bk.anyr': 'İlk boş koltuk', 'bk.d': 'Gün seç', 'bk.t': 'Saat seç', 'bk.s': 'Ne yaptıralım?',
      'bk.free': 'En yakın boşluk', 'bk.today': 'Bugün', 'bk.tom': 'Yarın', 'bk.closed': 'Kapalı', 'bk.none': 'Bu gün boş saat yok',
      'bk.name': 'Adın', 'bk.go': 'WhatsApp’tan randevu iste', 'bk.pick': 'Usta, gün, saat ve hizmet seç', 'bk.sum': 'Randevun',
      'bk.demo': 'Demo: boş/dolu saatler örnektir. Canlı sitede salonun kendi takviminden gelir.' },
    ru: { 'bk.m': 'Выберите мастера', 'bk.any': 'Любой мастер', 'bk.anyr': 'Первое свободное кресло', 'bk.d': 'Выберите день', 'bk.t': 'Выберите время', 'bk.s': 'Что делаем?',
      'bk.free': 'Ближайшее окно', 'bk.today': 'Сегодня', 'bk.tom': 'Завтра', 'bk.closed': 'Выходной', 'bk.none': 'В этот день свободных окон нет',
      'bk.name': 'Ваше имя', 'bk.go': 'Отправить запись в WhatsApp', 'bk.pick': 'Выберите мастера, день, время и услугу', 'bk.sum': 'Ваш визит',
      'bk.demo': 'Демо-концепт: свободные и занятые окна показаны для примера. На рабочем сайте они берутся из календаря салона.' }
  };
  let lang = (new URLSearchParams(location.search).get('lang') || localStorage.getItem('lang_' + S.slug) || (navigator.language || 'en').slice(0, 2));
  if (!BK[lang]) lang = 'en';
  const t = k => (TXT[lang] && TXT[lang][k]) || (BK[lang] && BK[lang][k]) || (TXT.en && TXT.en[k]) || BK.en[k] || k;
  const loc = { en: 'en-GB', tr: 'tr-TR', ru: 'ru-RU' };
  const st = { master: null, date: null, time: null, service: null };

  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % 100; };
  const mins = x => { const [h, m] = x.split(':').map(Number); return h * 60 + m; };
  const hm = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);

  function slotsFor(date) {
    const h = S.hours[date.getDay()]; if (!h) return null;
    const out = []; for (let m = mins(h[0]); m + S.step <= mins(h[1]); m += S.step) out.push(m);
    return out;
  }
  function busy(mid, date, m) {
    const now = new Date();
    if (iso(date) === iso(now) && m <= now.getHours() * 60 + now.getMinutes() + 30) return true;
    return hash(S.slug + mid + iso(date) + m) < 38;
  }
  function free(mid, date, m) {
    return mid === 'any' ? S.masters.some(x => !busy(x.id, date, m)) : !busy(mid, date, m);
  }
  function nextFree(mid) {
    for (let i = 0; i < 14; i++) {
      const d = new Date(); d.setDate(d.getDate() + i); const sl = slotsFor(d); if (!sl) continue;
      const m = sl.find(x => free(mid, d, x)); if (m != null) return { d, m, i };
    }
    return null;
  }
  const dayLabel = (d, i) => i === 0 ? t('bk.today') : i === 1 ? t('bk.tom') : d.toLocaleDateString(loc[lang], { weekday: 'short' });

  function render() {
    const root = document.getElementById('book-ui'); if (!root) return;
    const days = [...Array(14)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; });
    const L = o => o[lang] || o.en;
    const mcards = [{ id: 'any', name: t('bk.any'), role: { en: t('bk.anyr'), tr: t('bk.anyr'), ru: t('bk.anyr') }, init: '✦' }, ...S.masters].map(m => {
      const nf = nextFree(m.id);
      const when = nf ? (dayLabel(nf.d, nf.i) + ' ' + hm(nf.m)) : t('bk.closed');
      const av = m.photo ? `<span class="bk-av" style="background-image:url('${m.photo}')"></span>` : `<span class="bk-av">${m.init}</span>`;
      return `<button type="button" class="bk-m${st.master === m.id ? ' on' : ''}" data-m="${m.id}">${av}<b>${m.name}</b><i>${L(m.role)}</i><em>${t('bk.free')}: ${when}</em></button>`;
    }).join('');
    const dcards = days.map((d, i) => {
      const closed = !S.hours[d.getDay()], key = iso(d);
      return `<button type="button" class="bk-d${st.date === key ? ' on' : ''}" data-d="${key}" ${closed ? 'disabled' : ''}><small>${dayLabel(d, i)}</small><b>${d.getDate()}</b><i>${closed ? t('bk.closed') : d.toLocaleDateString(loc[lang], { month: 'short' })}</i></button>`;
    }).join('');
    let tcards = '';
    if (st.date && st.master) {
      const d = new Date(st.date + 'T12:00'); const sl = slotsFor(d);
      tcards = !sl ? `<p class="bk-empty">${t('bk.closed')}</p>` : sl.map(m => {
        const f = free(st.master, d, m);
        return `<button type="button" class="bk-t${st.time === m ? ' on' : ''}" data-t="${m}" ${f ? '' : 'disabled'}>${hm(m)}</button>`;
      }).join('');
      if (sl && !sl.some(m => free(st.master, d, m))) tcards = `<p class="bk-empty">${t('bk.none')}</p>`;
    } else tcards = `<p class="bk-empty">↑ ${t('bk.m')} + ${t('bk.d')}</p>`;
    const scards = S.services.map(s => `<button type="button" class="bk-s${st.service === s.id ? ' on' : ''}" data-s="${s.id}">${t('sv.' + s.id)}</button>`).join('');
    const ready = st.master && st.date && st.time != null && st.service;
    const mObj = st.master === 'any' ? null : S.masters.find(x => x.id === st.master);
    const dTxt = st.date ? new Date(st.date + 'T12:00').toLocaleDateString(loc[lang], { weekday: 'long', day: 'numeric', month: 'long' }) : '';
    const sum = ready ? `${t('sv.' + st.service)} · ${mObj ? mObj.name : t('bk.any')} · ${dTxt}, ${hm(st.time)}` : t('bk.pick');
    const keep = root.querySelector('.bk-name') ? root.querySelector('.bk-name').value : '';
    root.innerHTML = `
      <div class="bk-step"><h3><span>1</span>${t('bk.m')}</h3><div class="bk-masters">${mcards}</div></div>
      <div class="bk-step"><h3><span>2</span>${t('bk.d')}</h3><div class="bk-days">${dcards}</div></div>
      <div class="bk-step"><h3><span>3</span>${t('bk.t')}</h3><div class="bk-times">${tcards}</div></div>
      <div class="bk-step"><h3><span>4</span>${t('bk.s')}</h3><div class="bk-services">${scards}</div></div>
      <div class="bk-sum"><div><small>${t('bk.sum')}</small><strong>${sum}</strong></div>
        <input class="bk-name" type="text" autocomplete="given-name" placeholder="${t('bk.name')}" aria-label="${t('bk.name')}" value="${keep.replace(/"/g, '&quot;')}">
        <a class="bk-go${ready ? '' : ' off'}" href="#" rel="noopener" target="_blank" aria-disabled="${!ready}">${t('bk.go')}</a></div>
      <p class="bk-demo">${t('bk.demo')}</p>`;
  }

  function waLink() {
    const mObj = st.master === 'any' ? null : S.masters.find(x => x.id === st.master);
    const d = new Date(st.date + 'T12:00');
    const name = (document.querySelector('.bk-name') || {}).value || '';
    const svc = (TXT.tr && TXT.tr['sv.' + st.service]) || st.service;
    const msg = `Merhaba${name ? ', ben ' + name : ''}! Randevu almak istiyorum: ${svc}, ${mObj ? mObj.name + ' ile' : 'fark etmez'}, ` +
      `${d.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })} saat ${hm(st.time)}. Uygun mu?`;
    return 'https://wa.me/' + S.phone + '?text=' + encodeURIComponent(msg);
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('#book-ui button, #book-ui a.bk-go'); if (!b) return;
    if (b.classList.contains('bk-go')) { if (b.classList.contains('off')) { e.preventDefault(); return; } b.href = waLink(); return; }
    if (b.dataset.m) { st.master = b.dataset.m; st.time = null; }
    if (b.dataset.d) { st.date = b.dataset.d; st.time = null; }
    if (b.dataset.t) st.time = +b.dataset.t;
    if (b.dataset.s) st.service = b.dataset.s;
    render();
  });

  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(e => { const v = t(e.dataset.i18n); if (v !== e.dataset.i18n) e.innerHTML = v; });
    document.querySelectorAll('[data-lang]').forEach(b => b.classList.toggle('on', b.dataset.lang === lang));
    openNow(); render();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-lang]'); if (!b) return;
    lang = b.dataset.lang; localStorage.setItem('lang_' + S.slug, lang); applyLang();
  });

  function openNow() {
    const el = document.querySelectorAll('[data-open]'); if (!el.length) return;
    const n = new Date(), h = S.hours[n.getDay()], cur = n.getHours() * 60 + n.getMinutes();
    const on = h && cur >= mins(h[0]) && cur < mins(h[1]);
    el.forEach(x => { x.dataset.open = on ? '1' : '0'; x.innerHTML = t(on ? 'open.now' : 'open.closed'); });
  }

  function reveal() {
    const items = document.querySelectorAll('.rv');
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches || /static=1/.test(location.search)) { items.forEach(i => i.classList.add('in')); return; }
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { threshold: .12 });
    items.forEach(i => io.observe(i));
  }
  window.addEventListener('DOMContentLoaded', () => { applyLang(); reveal(); });
})();
