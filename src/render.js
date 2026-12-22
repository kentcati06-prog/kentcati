import { I } from './icons.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const V = '2'; // stil/betik dosyaları değişince artırın

const digits = (p) => { let d = p.replace(/\D/g, '').replace(/^00/, ''); if (d.startsWith('0')) d = '90' + d.slice(1); else if (d.length === 10) d = '90' + d; return d; };
const links = (s) => ({
  tel: 'tel:+' + digits(s.phone),
  wa: `https://wa.me/${digits(s.whatsapp)}?text=${encodeURIComponent(s.whatsapp_message)}`,
  map: s.map_url || `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${s.address_1}, ${s.address_2}`)}`,
});
const domain = (s) => { try { return new URL(s.site_url).hostname; } catch { return s.brand; } };
// Son noktadan sonrası (.online) sarı yazılır.
const brand = (s) => { const i = s.brand.lastIndexOf('.'); return i > 0 ? `${esc(s.brand.slice(0, i))}<b>${esc(s.brand.slice(i))}</b>` : esc(s.brand); };
const abs = (s, p) => (/^https?:/.test(p) ? p : s.site_url + p);
const lines = (t) => esc(t).replace(/\n/g, '<br>');

const logo = (s) => s.logo
  ? `<img class="logo-img" src="${esc(s.logo)}" alt="${esc(s.brand)}">`
  : `<span class="logo"><svg viewBox="0 0 120 58" aria-hidden="true"><path d="M2 54 58 6l22 17v-8h9v15l13 11" fill="none" stroke="#ffc40c" stroke-width="6.500" stroke-linejoin="miter"/><path d="M50 32h7v7h-7zM60 32h7v7h-7zM50 42h7v7h-7zM60 42h7v7h-7z" fill="#fff"/></svg><span>${brand(s)}</span></span>`;

// Hazır görsellerin küçük sürümleri vardır; yüklenen fotoğraflar tek boydur.
function img(src, alt, { sizes = '100vw', eager = false, w = 1200, h = 800, cls = '' } = {}) {
  if (!src) return '';
  const small = src.startsWith('/img/') ? ` srcset="${src.replace('.webp', '-640.webp')} 640w, ${src} ${src.includes('hero') ? 2000 : 1200}w" sizes="${sizes}"` : '';
  return `<img${cls ? ` class="${cls}"` : ''} src="${esc(src)}"${small} alt="${esc(alt)}" width="${w}" height="${h}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}

const GUN = { pzt: 'Monday', pazartesi: 'Monday', sal: 'Tuesday', salı: 'Tuesday', çar: 'Wednesday', çarşamba: 'Wednesday', per: 'Thursday', perşembe: 'Thursday', cum: 'Friday', cuma: 'Friday', cmt: 'Saturday', cumartesi: 'Saturday', paz: 'Sunday', pazar: 'Sunday' };
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
function openingHours(s) {
  if (/7\s*\/\s*24|24 saat/i.test(s.hours_1)) return [{ '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS, opens: '00:00', closes: '23:59' }];
  return [s.hours_1, s.hours_2].flatMap((t) => {
    const m = t.toLocaleLowerCase('tr').match(/^([a-zçğıöşü]+)\.?(?:\s*[-–]\s*([a-zçğıöşü]+)\.?)?\s*:\s*(\d{1,2}[:.]\d{2})\s*[-–]\s*(\d{1,2}[:.]\d{2})$/);
    if (!m || !GUN[m[1]] || (m[2] && !GUN[m[2]])) return [];
    const a = DAYS.indexOf(GUN[m[1]]), b = m[2] ? DAYS.indexOf(GUN[m[2]]) : a, z = (x) => x.replace('.', ':').padStart(5, '0');
    return b < a ? [] : [{ '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS.slice(a, b + 1), opens: z(m[3]), closes: z(m[4]) }];
  });
}
const business = (s) => ({
  '@type': 'RoofingContractor', '@id': s.site_url + '/#isletme', name: s.brand, slogan: s.slogan, url: s.site_url + '/',
  telephone: '+' + digits(s.phone), image: abs(s, s.hero_image || '/img/og.jpg'), logo: abs(s, s.logo || '/img/icon-512.png'), description: s.seo_description,
  address: { '@type': 'PostalAddress', streetAddress: s.address_1, addressLocality: s.address_2.replace(/\s*\/.*$/, ''), addressRegion: s.address_2.includes('/') ? s.address_2.split('/').pop().trim() : undefined, addressCountry: 'TR' },
  areaServed: { '@type': 'City', name: 'Ankara' }, openingHoursSpecification: openingHours(s), hasMap: links(s).map, sameAs: s.instagram ? [s.instagram] : undefined,
});
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

function layout(c, { title, desc, path, body, schema = [], image, noindex }) {
  const s = c.settings, L = links(s), url = s.site_url + path, home = path === '/';
  const h = (x) => (home ? x : '/' + x);
  const ig = (cls, t = '') => s.instagram ? `<a class="${cls}" href="${esc(s.instagram)}" target="_blank" rel="noopener" aria-label="Instagram">${I.instagram}${t}</a>` : '';
  const nav = [['#hizmetler', 'Hizmetlerimiz'], ['#projeler', 'Projelerimiz'], ['#hakkimizda', 'Hakkımızda'], ['#iletisim', 'İletişim']];
  return `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(url)}">`}
${s.google_verification ? `<meta name="google-site-verification" content="${esc(s.google_verification)}">` : ''}
<meta name="theme-color" content="#08090b">
<meta property="og:type" content="website"><meta property="og:locale" content="tr_TR"><meta property="og:site_name" content="${esc(s.brand)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(abs(s, image || '/img/og.jpg'))}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/img/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/img/icon-192.png"><link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/fonts/noto-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css?v=${V}">
<script src="/assets/site.js?v=${V}" defer></script>
${schema.length ? ld({ '@context': 'https://schema.org', '@graph': schema }) : ''}
</head>
<body>
<a class="skip" href="#icerik">İçeriğe geç</a>
<header class="top">
  <div class="wrap bar">
    <a class="brand" href="/" aria-label="${esc(s.brand)} ana sayfa">${logo(s)}</a>
    <a class="t-addr" href="${esc(L.map)}" target="_blank" rel="noopener">${I.pin}<span>${esc(s.address_1)}<br>${esc(s.address_2)}</span></a>
    <a class="t-tel" href="${L.tel}">${I.phone}<span>${esc(s.phone)}</span></a>
    <div class="t-soc"><a class="rnd wa" href="${esc(L.wa)}" target="_blank" rel="noopener" aria-label="WhatsApp">${I.whatsapp}</a>${ig('rnd ig')}</div>
    <button class="burger" type="button" aria-expanded="false" aria-controls="menu" aria-label="Menüyü aç">${I.menu}${I.close}</button>
  </div>
  <nav class="nav" id="menu" aria-label="Ana menü"><div class="wrap">
    <a class="pill${home ? ' on' : ''}" href="/"${home ? ' aria-current="page"' : ''}>${I.home}Ana Sayfa</a>
    <div class="drop"><a href="${h('#hizmetler')}">Hizmetlerimiz</a><button type="button" aria-expanded="false" aria-label="Hizmet listesini aç">${I.down}</button>
      <ul>${c.services.map((x) => `<li><a href="/hizmetler/${x.slug}">${esc(x.title)}</a></li>`).join('')}</ul></div>
    ${nav.slice(1).map(([a, t]) => `<a href="${h(a)}">${t}</a>`).join('')}
    <a class="pill on cta" href="${esc(L.wa)}" data-teklif>${I.doc}Teklif Al</a>
  </div></nav>
</header>
<main id="icerik">
${body}
</main>
<section class="contact wrap" id="iletisim" aria-label="İletişim">
  <div class="cbox">
    <div class="ci">${I.pin}<div><h2>Adresimiz</h2><p>${esc(s.address_1)}<br>${esc(s.address_2)}</p><a class="lnk" href="${esc(L.map)}" target="_blank" rel="noopener">${I.route}Yol tarifi al</a></div></div>
    <div class="ci">${I.phone}<div><h2>Telefon</h2><p><a class="big" href="${L.tel}">${esc(s.phone)}</a>${s.contact_person ? `<br>${esc(s.contact_person)}` : ''}</p><a class="lnk" href="${L.tel}">${I.phone}Hemen ara</a></div></div>
    <div class="ci">${I.clock}<div><h2>Çalışma Saatleri</h2><p>${esc(s.hours_1)}${s.hours_2 ? `<br>${esc(s.hours_2)}` : ''}</p></div></div>
    <div class="ci soc"><div><h2>${s.instagram ? 'Bizi Takip Edin' : 'Bize Yazın'}</h2><div class="sbtn">${ig('sb ig', "Instagram'da Takip Et")}<a class="sb wa" href="${esc(L.wa)}" target="_blank" rel="noopener">${I.whatsapp}WhatsApp ile İletişim</a></div></div></div>
  </div>
  <div class="mcontact">
    <a class="maddr" href="${esc(L.map)}" target="_blank" rel="noopener" aria-label="Yol tarifi al">${I.pin}<span>${esc(s.address_1)}<br>${esc(s.address_2)}</span>${I.chevron}</a>
    <p class="mhours">${I.clock}<span>${esc(s.hours_1)}${s.hours_2 ? `<br>${esc(s.hours_2)}` : ''}</span></p>
    <div class="mrnd"><a class="rnd wa" href="${esc(L.wa)}" target="_blank" rel="noopener" aria-label="WhatsApp">${I.whatsapp}</a>${ig('rnd ig')}<a class="rnd tel" href="${L.tel}" aria-label="Telefonla ara">${I.phone}</a></div>
  </div>
</section>
<footer class="foot"><div class="wrap">
  <a class="brand" href="/" aria-label="${esc(s.brand)} ana sayfa">${logo(s)}</a>
  <nav aria-label="Alt menü"><a href="/">Ana Sayfa</a>${nav.map(([a, t]) => `<a href="${h(a)}">${t}</a>`).join('')}<a href="/gizlilik">Gizlilik</a></nav>
  <a class="dom" href="/">${I.globe}${esc(domain(s))}</a>
</div></footer>
<dialog class="quote" id="teklif" aria-labelledby="tq">
  <form method="dialog" data-wa="${digits(s.whatsapp)}">
    <button class="x" type="button" data-close aria-label="Kapat">${I.close}</button>
    <h2 id="tq">Fiyat teklifi alın</h2>
    <p>Bilgileri yazın, WhatsApp mesajınız hazır açılsın.</p>
    <label>Adınız<input name="ad" autocomplete="name" maxlength="60" required></label>
    <label>Hizmet<select name="hizmet">${c.services.map((x) => `<option>${esc(x.title)}</option>`).join('')}<option>Emin değilim, bakılsın</option></select></label>
    <div class="two"><label>İlçe / mahalle<input name="yer" maxlength="80" placeholder="Mamak, Kutlu Mah."></label><label>Yaklaşık ölçü<input name="olcu" maxlength="40" placeholder="120 m² veya 30 metre"></label></div>
    <label>Notunuz<textarea name="not" rows="3" maxlength="500" placeholder="Örneğin: Baca dibinden su geliyor"></textarea></label>
    <button class="btn y" type="submit">${I.whatsapp}WhatsApp'ta aç</button>
    <a class="btn o" href="${L.tel}">${I.phone}${esc(s.phone)}</a>
  </form>
</dialog>
<dialog class="light" id="buyut" aria-label="Fotoğraf"><button class="x" type="button" data-close aria-label="Kapat">${I.close}</button><img src="data:," alt=""></dialog>
</body>
</html>`;
}

const card = (x) => `<a class="card" href="/hizmetler/${x.slug}">${img(x.image, x.title, { sizes: '(max-width:760px) 45vw, 200px' })}<h3>${esc(x.title)}</h3></a>`;
const heroBtns = (L) => `<div class="btns"><a class="btn y" href="${esc(L.wa)}" target="_blank" rel="noopener">${I.whatsapp}WhatsApp ile Teklif Al</a><a class="btn o" href="${L.tel}" data-teklif>${I.calc}Hemen Fiyat Al</a></div>`;

export function homePage(c) {
  const s = c.settings, L = links(s);
  const shots = c.projects.flatMap((p) => {
    const f = (src, cls, t) => src ? `<li class="shot"><button type="button" data-zoom="${esc(src)}" aria-label="${esc(p.title)} ${t.toLocaleLowerCase('tr')} fotoğrafını büyüt">${img(src, `${p.title}, ${t.toLocaleLowerCase('tr')}`, { sizes: '(max-width:760px) 75vw, 320px' })}<span class="tag ${cls}">${t}</span></button><p>${esc(p.title)}${p.note ? `<small>${esc(p.note)}</small>` : ''}</p></li>` : '';
    return [f(p.before_image, 'b', 'Öncesi'), f(p.after_image, 'a', 'Sonrası')];
  }).join('');
  const feats = [[I.shield, s.feature_1], [I.gear, s.feature_2], [I.layers, s.feature_3], [I.truck, s.feature_4]].filter((f) => f[1]);
  return layout(c, {
    title: s.seo_title, desc: s.seo_description, path: '/', image: '/img/og.jpg',
    schema: [business(s), { '@type': 'WebSite', '@id': s.site_url + '/#site', url: s.site_url + '/', name: s.brand, inLanguage: 'tr-TR', publisher: { '@id': s.site_url + '/#isletme' } }],
    body: `<section class="hero">
  ${img(s.hero_image, 'Kiremit çatı ve antrasit yağmur oluğu', { eager: true, w: 2000, h: 1000, cls: 'hbg' })}
  <div class="wrap">
    ${s.hero_kicker ? `<p class="kick">${esc(s.hero_kicker)}</p>` : ''}
    <h1>${brand(s)}<span class="vh"> ${esc(s.slogan)}, Ankara</span></h1>
    <p class="lead">${lines(s.hero_text)}</p>
    <ul class="feats">${feats.map(([i, t]) => `<li>${i}<span>${esc(t)}</span></li>`).join('')}</ul>
    ${heroBtns(L)}
  </div>
</section>
<section class="services wrap" id="hizmetler">
  <h2 class="ctr">Hizmetlerimiz</h2>
  <div class="cards" data-slider>${c.services.map(card).join('')}</div>
</section>
<div class="split wrap">
  <section class="about" id="hakkimizda">
    <div class="apic">${img(s.about_image, 'Kentcati çatı ve oluk uygulaması', { sizes: '(max-width:760px) 100vw, 260px', h: 900 })}</div>
    <div><h2 class="lft">${esc(s.about_title)}</h2><p>${lines(s.about_text)}</p>
    <ul class="badges">${[[I.team, s.about_badge_1], [I.shield, s.about_badge_2], [I.hands, s.about_badge_3]].filter((b) => b[1]).map(([i, t]) => `<li>${i}${esc(t)}</li>`).join('')}</ul></div>
  </section>
  <section class="projects" id="projeler">
    <h2 class="lft">Projelerimiz</h2>
    ${shots ? `<ul class="shots" data-slider data-arrows>${shots}</ul>` : '<p>Yeni projelerimiz yakında burada olacak.</p>'}
  </section>
</div>`,
  });
}

function bodyHtml(t) {
  return t.split(/\n{2,}/).map((b) => {
    const l = b.split('\n').filter(Boolean);
    return l.length && l.every((x) => /^[-•]\s/.test(x)) ? `<ul class="ticks">${l.map((x) => `<li>${I.check}<span>${esc(x.slice(2))}</span></li>`).join('')}</ul>` : `<p>${lines(b)}</p>`;
  }).join('');
}
export function servicePage(c, x) {
  const s = c.settings, L = links(s), path = '/hizmetler/' + x.slug, url = s.site_url + path;
  const wa = `https://wa.me/${digits(s.whatsapp)}?text=${encodeURIComponent(`Merhaba, ${x.title} hizmeti için fiyat teklifi almak istiyorum.`)}`;
  return layout(c, {
    title: `Ankara ${x.title} | ${s.brand}`, desc: `${x.summary} Ankara Mamak. ${s.phone}`.trim(), path, image: x.image && !x.image.endsWith('.webp') ? x.image : undefined,
    schema: [business(s), { '@type': 'Service', name: x.title, description: x.summary, url, image: x.image ? abs(s, x.image) : undefined, areaServed: { '@type': 'City', name: 'Ankara' }, provider: { '@id': s.site_url + '/#isletme' } },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: s.site_url + '/' }, { '@type': 'ListItem', position: 2, name: x.title, item: url }] }],
    body: `<article class="service wrap">
  <nav class="crumb" aria-label="Sayfa yolu"><a href="/">Ana Sayfa</a><span>/</span><a href="/#hizmetler">Hizmetlerimiz</a><span>/</span><span aria-current="page">${esc(x.title)}</span></nav>
  <div class="sgrid"><div><h1>Ankara ${esc(x.title)}</h1><p class="sum">${esc(x.summary)}</p>
  <div class="btns"><a class="btn y" href="${esc(wa)}" target="_blank" rel="noopener">${I.whatsapp}WhatsApp ile Teklif Al</a><a class="btn o" href="${L.tel}">${I.phone}Hemen Ara</a></div></div>
  <div class="spic">${img(x.image, `${x.title}, Ankara`, { eager: true, sizes: '(max-width:760px) 100vw, 560px' })}</div></div>
  <div class="prose">${bodyHtml(x.body)}</div>
</article>
<section class="services wrap"><h2 class="ctr">Diğer hizmetlerimiz</h2><div class="cards" data-slider>${c.services.filter((y) => y.id !== x.id).map(card).join('')}</div></section>`,
  });
}
export const privacyPage = (c) => layout(c, {
  title: `Gizlilik | ${c.settings.brand}`, desc: `${c.settings.brand} gizlilik bilgilendirmesi.`, path: '/gizlilik',
  body: `<article class="service wrap"><h1>Gizlilik</h1><div class="prose">
<p>Bu site ziyaretçilerden kişisel bilgi toplamaz, üyelik istemez, reklam veya takip çerezi kullanmaz.</p>
<p>Fiyat teklifi formuna yazdıklarınız sitemize kaydedilmez. Form, yazdıklarınızı kendi WhatsApp uygulamanızda bir mesaja dönüştürür. Mesaj yalnızca siz gönderirseniz bize ulaşır ve WhatsApp'ın kendi koşullarına tabidir.</p>
<p>Site Cloudflare altyapısında çalışır. Güvenlik için IP adresi gibi teknik kayıtlar Cloudflare tarafından kısa süreli işlenebilir.</p>
<p>Bize ilettiğiniz bilgiler yalnızca keşif, teklif ve iş takibi için kullanılır. Silinmesini istemek için ${esc(c.settings.phone)} numarasından bize ulaşabilirsiniz.</p></div></article>`,
});
export const notFoundPage = (c) => layout(c, {
  title: `Sayfa bulunamadı | ${c.settings.brand}`, desc: '', path: '/404', noindex: true,
  body: `<article class="service wrap nf"><h1>Bu sayfa bulunamadı</h1><p>Bağlantı değişmiş olabilir. Ana sayfadan devam edebilir veya bizi arayabilirsiniz.</p><div class="btns"><a class="btn y" href="/">${I.home}Ana sayfaya dön</a><a class="btn o" href="${links(c.settings).tel}">${I.phone}Hemen Ara</a></div></article>`,
});
export const adminPage = () => `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Yönetim Paneli</title><link rel="icon" href="/img/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/assets/admin.css?v=${V}"><script src="/assets/admin.js?v=${V}" defer></script></head><body><div id="app"><p class="load">Yükleniyor…</p></div><noscript>Yönetim paneli için JavaScript gereklidir.</noscript></body></html>`;

export const sitemap = (c) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', ...c.services.map((x) => '/hizmetler/' + x.slug), '/gizlilik'].map((p) => `<url><loc>${esc(c.settings.site_url + p)}</loc></url>`).join('\n')}
</urlset>`;
export const robots = (c) => `User-agent: *\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${c.settings.site_url}/sitemap.xml\n`;
