import { loadContent, withDb } from './db.js';
import { SETTINGS } from './defaults.js';
import { isLoggedIn, login, logout, changePassword } from './auth.js';

const MAX_IMAGE = 1_500_000; // D1 satır sınırı 2 MB
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
class Bad extends Error { constructor(m, s = 400) { super(m); this.status = s; } }

const IMAGE_KEYS = ['logo', 'hero_image', 'about_image'];
const IMG = /^(\/img\/[a-z0-9-]+\.webp|\/medya\/[0-9a-f]{32})$/;
const str = (v, max, label, required) => {
  v = String(v ?? '').replace(/\r\n?/g, '\n').trim();
  if (required && !v) throw new Bad(`${label} boş bırakılamaz.`);
  if (v.length > max) throw new Bad(`${label} çok uzun (en fazla ${max} karakter).`);
  return v;
};
const image = (v) => { v = String(v ?? ''); if (v && !IMG.test(v)) throw new Bad('Geçersiz fotoğraf.'); return v; };
const httpsUrl = (v, label, hosts) => {
  if (!v) return '';
  let u; try { u = new URL(/^https?:\/\//i.test(v) ? v : 'https://' + v); } catch { throw new Bad(`${label} geçerli bir bağlantı değil.`); }
  u.protocol = 'https:';
  if (hosts && !hosts.some((h) => u.hostname === h || u.hostname.endsWith('.' + h))) throw new Bad(`${label} geçerli değil.`);
  return u.href;
};
export const slugify = (s) => s.toLocaleLowerCase('tr').replace(/[çğıöşüâîû]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' })[c]).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'hizmet';

function cleanSetting(k, v) {
  if (IMAGE_KEYS.includes(k)) return image(v);
  v = str(v, k === 'about_text' ? 3000 : 400, 'Alan', ['brand', 'phone', 'whatsapp', 'site_url'].includes(k));
  if (k === 'phone' || k === 'whatsapp') { if (!/^[0-9+() -]{10,20}$/.test(v) || v.replace(/\D/g, '').length < 10) throw new Bad('Telefon numarasını 0545 431 37 92 biçiminde yazın.'); }
  if (k === 'instagram' && v) return /^@?[\w.]+$/.test(v) && !/\.com$/i.test(v) ? `https://www.instagram.com/${v.replace(/^@/, '')}/` : httpsUrl(v, 'Instagram bağlantısı', ['instagram.com']);
  if (k === 'map_url') return httpsUrl(v, 'Harita bağlantısı', ['google.com', 'google.com.tr', 'goo.gl']);
  if (k === 'site_url') return new URL(httpsUrl(v, 'Site adresi')).origin;
  if (k === 'google_verification') { const m = v.match(/content=["']([^"']+)["']/i); v = (m ? m[1] : v).replace(/^google-site-verification=/, ''); if (v && !/^[\w-]{10,100}$/.test(v)) throw new Bad('Google doğrulama kodu geçerli değil.'); }
  return v;
}

async function uniqueSlug(db, base, id) {
  for (let i = 1; ; i++) {
    const s = i === 1 ? base : `${base}-${i}`;
    if (!(await db.prepare('SELECT 1 FROM services WHERE slug=? AND id<>?').bind(s, id).first())) return s;
  }
}
// Hiçbir yerde kullanılmayan, bir günden eski yüklemeleri temizler.
const cleanup = (db) => db.prepare(`DELETE FROM media WHERE created<? AND '/medya/'||id NOT IN (SELECT value FROM settings UNION SELECT image FROM services UNION SELECT before_image FROM projects UNION SELECT after_image FROM projects)`).bind(Math.floor(Date.now() / 1000) - 86400);

function imageType(b) {
  const h = [...b.slice(0, 12)], a = String.fromCharCode(...h);
  if (h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff) return 'image/jpeg';
  if (a.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png';
  if (a.startsWith('RIFF') && a.slice(8) === 'WEBP') return 'image/webp';
  return null;
}
const body = async (req) => {
  if (!(req.headers.get('content-type') || '').startsWith('application/json')) throw new Bad('Geçersiz istek.', 415);
  try { const b = await req.json(); if (b && typeof b === 'object') return b; } catch {}
  throw new Bad('Geçersiz istek.');
};

export async function adminApi(req, env, path) {
  try {
    const m = req.method;
    // Başka sitelerden gönderilen istekleri reddet (CSRF).
    if (m !== 'GET' && req.headers.get('origin') !== new URL(req.url).origin) throw new Bad('İstek reddedildi.', 403);

    if (path === 'giris' && m === 'POST') {
      const r = await login(req, env, (await body(req)).password ?? '');
      return r.cookie ? json({ ok: true }, 200, { 'set-cookie': r.cookie }) : json({ error: r.error }, r.status);
    }
    if (!(await isLoggedIn(req, env))) throw new Bad('Oturum açmanız gerekiyor.', 401);
    if (path === 'cikis' && m === 'POST') return json({ ok: true }, 200, { 'set-cookie': await logout(req, env) });
    if (path === 'sifre' && m === 'PUT') {
      const b = await body(req), r = await changePassword(req, env, b.eski, b.yeni);
      return r.error ? json({ error: r.error }, r.status) : json({ ok: true });
    }
    if (path === 'icerik' && m === 'GET') return json(await loadContent(env));

    if (path === 'ayarlar' && m === 'PUT') {
      const b = await body(req), out = {};
      for (const [k, v] of Object.entries(b)) if (Object.hasOwn(SETTINGS, k)) out[k] = cleanSetting(k, v);
      if (!Object.keys(out).length) throw new Bad('Kaydedilecek alan yok.');
      await withDb(env, (db) => db.batch([...Object.entries(out).map(([k, v]) => db.prepare('INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind(k, v)), cleanup(db)]));
      return json({ ok: true, settings: out });
    }

    if (path === 'fotograf' && m === 'POST') {
      if (+req.headers.get('content-length') > MAX_IMAGE) throw new Bad('Fotoğraf çok büyük.', 413);
      const buf = await req.arrayBuffer();
      if (buf.byteLength > MAX_IMAGE) throw new Bad('Fotoğraf çok büyük.', 413);
      const type = imageType(new Uint8Array(buf));
      if (!type) throw new Bad('Yalnızca JPG, PNG veya WebP fotoğraf yüklenebilir.');
      const id = crypto.randomUUID().replaceAll('-', '');
      await withDb(env, (db) => db.prepare('INSERT INTO media (id,type,data,created) VALUES (?,?,?,?)').bind(id, type, buf, Math.floor(Date.now() / 1000)).run());
      return json({ url: '/medya/' + id });
    }

    const r = path.match(/^(hizmetler|projeler)(?:\/(\d+|sirala))?$/);
    if (r) {
      const table = r[1] === 'hizmetler' ? 'services' : 'projects', id = r[2];
      return await withDb(env, async (db) => {
        if (id === 'sirala' && m === 'PUT') {
          const ids = (await body(req)).ids;
          if (!Array.isArray(ids) || !ids.length || ids.length > 200 || !ids.every(Number.isInteger)) throw new Bad('Geçersiz sıralama.');
          await db.batch(ids.map((x, i) => db.prepare(`UPDATE ${table} SET sort=? WHERE id=?`).bind(i + 1, x)));
          return json({ ok: true });
        }
        if (id && m === 'DELETE') {
          await db.batch([db.prepare(`DELETE FROM ${table} WHERE id=?`).bind(+id), cleanup(db)]);
          return json({ ok: true });
        }
        if ((id && m === 'PUT') || (!id && m === 'POST')) {
          const b = await body(req);
          let row;
          if (table === 'services') {
            row = { title: str(b.title, 80, 'Hizmet adı', true), summary: str(b.summary, 300, 'Kısa açıklama'), body: str(b.body, 8000, 'Açıklama'), image: image(b.image) };
            // Adres ilk eklemede belirlenir, sonra değişmez: Google'daki bağlantılar kırılmaz.
            if (!id) row.slug = await uniqueSlug(db, slugify(row.title), 0);
          } else {
            row = { title: str(b.title, 120, 'Proje adı', true), note: str(b.note, 300, 'Not'), before_image: image(b.before_image), after_image: image(b.after_image) };
            if (!row.before_image && !row.after_image) throw new Bad('En az bir fotoğraf ekleyin.');
          }
          const keys = Object.keys(row), vals = Object.values(row);
          const saved = id
            ? await db.prepare(`UPDATE ${table} SET ${keys.map((k) => k + '=?').join(',')} WHERE id=? RETURNING *`).bind(...vals, +id).first()
            : await db.prepare(`INSERT INTO ${table} (${keys.join(',')},sort) VALUES (${keys.map(() => '?').join(',')},(SELECT COALESCE(MAX(sort),0)+1 FROM ${table})) RETURNING *`).bind(...vals).first();
          if (!saved) throw new Bad('Kayıt bulunamadı.', 404);
          await cleanup(db).run();
          return json(saved);
        }
        throw new Bad('Bulunamadı.', 404);
      });
    }
    throw new Bad('Bulunamadı.', 404);
  } catch (e) {
    if (e instanceof Bad) return json({ error: e.message }, e.status);
    console.error(e);
    return json({ error: 'Beklenmeyen bir hata oluştu. Tekrar deneyin.' }, 500);
  }
}
