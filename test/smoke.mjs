// Çalışan siteyi uçtan uca dener.
// Kullanım: npm run dev  (başka pencerede)  →  ADMIN_PASSWORD="..." npm test
const B = process.env.URL || 'http://localhost:8787', P = process.env.ADMIN_PASSWORD;
if (!/localhost|127\.0\.0\.1/.test(B)) { console.error('Bu test veri yazar, yalnızca yerel kopyada çalıştırın.'); process.exit(1); }
let bad = 0; const ok = (n, c, x = '') => { console.log(c ? '  ✓' : '  ✗', n, c ? '' : x); if (!c) bad++; };
let ck = ''; const call = async (p, m = 'GET', d, h = {}) => { const r = await fetch(B + '/api/' + p, { method: m, headers: { origin: B, cookie: ck, ...(d && !(d instanceof Uint8Array) ? { 'content-type': 'application/json' } : {}), ...h }, body: d instanceof Uint8Array ? d : d && JSON.stringify(d) }); return { s: r.status, j: await r.json(), c: r.headers.get('set-cookie') }; };
const get = async (p) => { const r = await fetch(B + p, { redirect: 'manual' }); return { s: r.status, t: await r.text(), h: r.headers }; };

const home = await get('/'); ok('Ana sayfa açılıyor', home.s === 200);
const seen = new Set(['/']); const queue = ['/']; const ids = {};
while (queue.length) {
  const p = queue.shift(), r = await get(p); ok(p, r.s === 200, r.s); if (!(r.h.get('content-type') || '').includes('html')) continue;
  ids[p] = new Set([...r.t.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  for (const m of r.t.matchAll(/(?:href|src|data-zoom)="([^"]*)"/g)) {
    const u = m[1].replace(/&amp;/g, '&'); if (/^(https?:|tel:|data:)/.test(u)) { if (/^http/.test(u)) new URL(u); continue; }
    const [path, hash] = u.split('#'); if (hash && !(path && path !== p) && !ids[p].has(hash)) ok(`${p} → #${hash}`, false);
    if (path && !seen.has(path)) { seen.add(path); queue.push(path); }
  }
  for (const m of r.t.matchAll(/srcset="([^"]+)"/g)) for (const s of m[1].split(', ')) { const u = s.split(' ')[0]; if (!seen.has(u)) { seen.add(u); queue.push(u); } }
}
ok('.net kalmadı', !/kentcati\.net/i.test(home.t));
ok('Olmayan sayfa 404', (await get('/yok')).s === 404);
const sm = await get('/sitemap.xml'); ok('Sitemap', sm.s === 200 && sm.t.includes('/hizmetler/eksiz-mono-oluk'));
ok('robots.txt', (await get('/robots.txt')).t.includes('Sitemap:'));
for (const m of home.t.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) JSON.parse(m[1]);

ok('Girişsiz okuma engelli', (await call('icerik')).s === 401);
ok('Girişsiz yazma engelli', (await call('ayarlar', 'PUT', { phone: '0500 000 00 00' })).s === 401);
ok('Yanlış şifre reddi', (await call('giris', 'POST', { password: 'yanlis' })).s === 401);
ok('Başka siteden istek reddi', (await call('giris', 'POST', { password: P }, { origin: 'https://kotu.example' })).s === 403);
const l = await call('giris', 'POST', { password: P }); ok('Doğru şifreyle giriş', l.s === 200, JSON.stringify(l.j)); ck = (l.c || '').split(';')[0];
ok('Çerez güvenli', /HttpOnly/.test(l.c) && /Secure/.test(l.c) && /SameSite=Strict/.test(l.c));
const c0 = (await call('icerik')).j; ok('İçerik okunuyor', c0.services?.length > 0);
ok('Telefon kaydı', (await call('ayarlar', 'PUT', { phone: '0312 000 11 22', instagram: '@deneme', seo_title: 'Deneme <b>"x"' })).s === 200);
let h = (await get('/')).t; ok('Telefon sitede değişti', h.includes('tel:+903120001122') && h.includes('instagram.com/deneme')); ok('HTML kaçışı', h.includes('<title>Deneme &lt;b&gt;'));
ok('Geçersiz bağlantı reddi', (await call('ayarlar', 'PUT', { instagram: 'javascript:alert(1)' })).s === 400);
await call('ayarlar', 'PUT', { phone: c0.settings.phone, instagram: c0.settings.instagram, seo_title: c0.settings.seo_title });
const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), (x) => x.charCodeAt(0));
const up = await call('fotograf', 'POST', png); ok('Fotoğraf yükleme', up.s === 200); const im = await get(up.j.url); ok('Fotoğraf açılıyor', im.s === 200 && im.h.get('content-type') === 'image/png');
ok('Sahte fotoğraf reddi', (await call('fotograf', 'POST', new TextEncoder().encode('<svg onload=alert(1)>'))).s === 400);
const sv = await call('hizmetler', 'POST', { title: 'Çatı İzolasyonu Şöyle', summary: 'x', body: 'a\n\n- b', image: up.j.url }); ok('Hizmet ekleme', sv.s === 200 && sv.j.slug === 'cati-izolasyonu-soyle', JSON.stringify(sv.j)); ok('Yeni hizmet sayfası', (await get('/hizmetler/' + sv.j.slug)).s === 200);
ok('Hizmet düzenleme', (await call('hizmetler/' + sv.j.id, 'PUT', { ...sv.j, title: 'Yeni ad' })).j.title === 'Yeni ad');
ok('Sıralama', (await call('hizmetler/sirala', 'PUT', { ids: [sv.j.id, ...c0.services.map((x) => x.id)] })).s === 200 && (await call('icerik')).j.services[0].id === sv.j.id);
ok('Hizmet silme', (await call('hizmetler/' + sv.j.id, 'DELETE')).s === 200 && (await get('/hizmetler/' + sv.j.slug)).s === 404); await call('hizmetler/sirala', 'PUT', { ids: c0.services.map((x) => x.id) });
const pr = await call('projeler', 'POST', { title: 'Deneme', after_image: up.j.url }); ok('Proje ekleme', pr.s === 200); ok('Proje silme', (await call('projeler/' + pr.j.id, 'DELETE')).s === 200);
ok('Yanlış eski şifreyle değişmiyor', (await call('sifre', 'PUT', { eski: 'yanlis', yeni: 'Deneme-4821' })).s === 400);
ok('Zayıf şifre reddi', (await call('sifre', 'PUT', { eski: P, yeni: '12345678' })).s === 400);
ok('Şifre değişiyor', (await call('sifre', 'PUT', { eski: P, yeni: 'Deneme-4821' })).s === 200 && (await call('icerik')).s === 200);
ok('Eski şifre artık geçersiz', (await call('giris', 'POST', { password: P })).s === 401);
ok('Yeni şifreyle giriş', (await call('giris', 'POST', { password: 'Deneme-4821' })).s === 200);
ok('Şifre özeti dışarı sızmıyor', !JSON.stringify((await call('icerik')).j).includes('__sifre'));
ok('Şifre geri alınıyor', (await call('sifre', 'PUT', { eski: 'Deneme-4821', yeni: P })).s === 200);
ok('Çıkış', (await call('cikis', 'POST')).s === 200 && (await call('icerik')).s === 401); ck = '';
let last; for (let i = 0; i < 6; i++) last = await call('giris', 'POST', { password: 'yanlis' }); ok('Deneme sınırı', last.s === 429);
console.log(bad ? `\n${bad} sorun var` : '\nTüm testler geçti'); process.exit(bad ? 1 : 0);
