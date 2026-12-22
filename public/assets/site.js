(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // Menü
  const burger = $('.burger'), nav = $('.nav');
  const menu = (o) => { nav.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); burger.setAttribute('aria-label', o ? 'Menüyü kapat' : 'Menüyü aç'); };
  burger.addEventListener('click', () => menu(!nav.classList.contains('open')));
  const drop = $('.drop'), db = $('button', drop);
  const dd = (o) => { drop.classList.toggle('open', o); db.setAttribute('aria-expanded', o); };
  db.addEventListener('click', () => dd(!drop.classList.contains('open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) { menu(false); dd(false); } });
  document.addEventListener('click', (e) => { if (!drop.contains(e.target)) dd(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { menu(false); dd(false); } });

  // Pencereler
  const quote = $('#teklif'), light = $('#buyut');
  $$('[data-teklif]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); quote.showModal(); }));
  $$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }));
  $('form', quote).addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target), v = (k) => String(f.get(k) || '').trim();
    const t = ['Merhaba, fiyat teklifi almak istiyorum.', '', `Ad: ${v('ad')}`, `Hizmet: ${v('hizmet')}`, v('yer') && `Yer: ${v('yer')}`, v('olcu') && `Ölçü: ${v('olcu')}`, v('not') && `Not: ${v('not')}`].filter((x, i) => i < 2 || x).join('\n');
    const u = `https://wa.me/${e.target.dataset.wa}?text=${encodeURIComponent(t)}`;
    const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.click();
    quote.close();
  });
  $$('[data-zoom]').forEach((b) => b.addEventListener('click', () => { const i = $('img', light); i.src = b.dataset.zoom; i.alt = $('img', b).alt; light.showModal(); }));

  // Kaydırmalı listeler
  $$('[data-slider]').forEach((list) => {
    const box = document.createElement('div'); box.className = 'sl'; list.before(box); box.append(list);
    const dots = document.createElement('div'); dots.className = 'dots'; box.after(dots);
    const step = () => { const [a, b] = list.children; return a && b ? b.offsetLeft - a.offsetLeft : list.clientWidth; };
    const smooth = matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';
    let per = 1, pages = 1, prev, next;
    const go = (d) => list.scrollBy({ left: d * per * step(), behavior: smooth });
    if (list.hasAttribute('data-arrows')) {
      const mk = (c, l, d) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'arr ' + c; b.setAttribute('aria-label', l); b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>'; b.addEventListener('click', () => go(d)); box.append(b); return b; };
      prev = mk('prev', 'Önceki projeler', -1); next = mk('next', 'Sonraki projeler', 1);
    }
    const mark = () => {
      const max = list.scrollWidth - list.clientWidth, i = max > 4 ? Math.round((list.scrollLeft / max) * (pages - 1)) : 0;
      [...dots.children].forEach((d, n) => (n === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
      if (prev) { prev.disabled = list.scrollLeft < 4; next.disabled = list.scrollLeft > max - 4; }
    };
    const size = () => {
      const over = list.scrollWidth - list.clientWidth > 4;
      per = Math.max(1, Math.floor((list.clientWidth + 20) / step())); pages = over ? Math.ceil(list.children.length / per) : 1;
      dots.hidden = !over; if (prev) prev.hidden = next.hidden = !over;
      dots.replaceChildren(...Array.from({ length: over ? pages : 0 }, (_, n) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `${n + 1}. sayfa`); b.addEventListener('click', () => list.scrollTo({ left: (list.scrollWidth - list.clientWidth) * (n / (pages - 1)), behavior: smooth })); return b; }));
      mark();
    };
    list.addEventListener('scroll', () => requestAnimationFrame(mark), { passive: true });
    new ResizeObserver(size).observe(list); size();
  });
})();
