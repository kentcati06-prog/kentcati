import { loadContent, fallbackContent, withDb } from './db.js';
import { adminApi } from './admin-api.js';
import { homePage, servicePage, privacyPage, notFoundPage, adminPage, sitemap, robots } from './render.js';

const SECURITY = {
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; manifest-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  'strict-transport-security': 'max-age=31536000',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
};
const page = (html, status = 200, extra = {}) => new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', ...SECURITY, ...extra } });
const text = (t, type) => new Response(t, { headers: { 'content-type': type + '; charset=utf-8', 'cache-control': 'public, max-age=3600', 'x-content-type-options': 'nosniff' } });

async function media(req, env, ctx, id) {
  const key = new Request(new URL(req.url).origin + '/medya/' + id);
  const hit = await caches.default.match(key);
  if (hit) return hit;
  const row = await withDb(env, (db) => db.prepare('SELECT type,data FROM media WHERE id=?').bind(id).first());
  if (!row) return new Response('Bulunamadı', { status: 404 });
  const res = new Response(new Uint8Array(row.data), { headers: { 'content-type': row.type, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'" } });
  ctx.waitUntil(caches.default.put(key, res.clone()));
  return res;
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const local = ['localhost', '127.0.0.1'].includes(url.hostname);
    if (!local && (url.protocol === 'http:' || url.hostname.startsWith('www.'))) {
      url.protocol = 'https:'; url.hostname = url.hostname.replace(/^www\./, '');
      return Response.redirect(url.href, 301);
    }
    const p = url.pathname;
    if (p.startsWith('/api/')) return adminApi(req, env, p.slice(5));
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Yöntem desteklenmiyor', { status: 405, headers: { allow: 'GET, HEAD' } });
    if (p === '/admin') return page(adminPage(), 200, { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' });
    if (p === '/admin/' || p === '/yonetim') return Response.redirect(url.origin + '/admin', 302);
    const med = p.match(/^\/medya\/([0-9a-f]{32})$/);
    if (med) return media(req, env, ctx, med[1]);
    if (p !== '/' && p.endsWith('/')) return Response.redirect(url.origin + p.replace(/\/+$/, '').replace(/^\/+/, '/') + url.search, 301);

    let c;
    try { c = await loadContent(env); } catch (e) { console.error('Veritabanı okunamadı', e); c = fallbackContent(); }
    // Geçici workers.dev adresi Google'da görünmesin; yalnızca asıl alan adı listelensin.
    const extra = url.hostname.endsWith('.workers.dev') ? { 'x-robots-tag': 'noindex' } : {};
    if (p === '/') return page(homePage(c), 200, extra);
    if (p === '/gizlilik') return page(privacyPage(c), 200, extra);
    if (p === '/sitemap.xml') return text(sitemap(c), 'application/xml');
    if (p === '/robots.txt') return text(robots(c), 'text/plain');
    const s = p.match(/^\/hizmetler\/([a-z0-9-]+)$/);
    const service = s && c.services.find((x) => x.slug === s[1]);
    if (service) return page(servicePage(c, service), 200, extra);
    return page(notFoundPage(c), 404);
  },
};
