import { withDb } from './db.js';

const COOKIE = '__Host-oturum';
const SESSION_DAYS = 7;
const WINDOW = 15 * 60; // saniye
const MAX_FAILS = 5;
export const MIN_PASSWORD = 12;

const now = () => Math.floor(Date.now() / 1000);
const enc = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const hmac = async (key, msg) => {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return crypto.subtle.sign('HMAC', k, enc.encode(msg));
};
// Oturum anahtarı veritabanında düz saklanmaz; şifre değişince eski oturumlar da geçersiz olur.
const tokenHash = async (env, token) => hex(await hmac(env.ADMIN_PASSWORD, 'oturum:' + token));

function readCookie(req) {
  for (const p of (req.headers.get('cookie') || '').split(/;\s*/)) if (p.startsWith(COOKIE + '=')) return p.slice(COOKIE.length + 1);
  return '';
}
const cookie = (v, age) => `${COOKIE}=${v}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`;

export const passwordReady = (env) => typeof env.ADMIN_PASSWORD === 'string' && env.ADMIN_PASSWORD.length >= MIN_PASSWORD;

export async function isLoggedIn(req, env) {
  const t = readCookie(req);
  if (!t || !passwordReady(env)) return false;
  const h = await tokenHash(env, t);
  return withDb(env, async (db) => !!(await db.prepare('SELECT 1 FROM sessions WHERE token=? AND expires>?').bind(h, now()).first()));
}

export async function login(req, env, password) {
  if (!passwordReady(env)) return { status: 503, error: `Yönetici şifresi henüz tanımlanmamış. Cloudflare'da ADMIN_PASSWORD adlı gizli değişkeni ekleyin (en az ${MIN_PASSWORD} karakter).` };
  const ip = req.headers.get('cf-connecting-ip') || 'yerel';
  return withDb(env, async (db) => {
    // Denemeyi önce yaz, sonra say: aynı anda gelen istekler sınırı aşamaz.
    const [, , c] = await db.batch([
      db.prepare('DELETE FROM login_attempts WHERE at<?').bind(now() - WINDOW),
      db.prepare('INSERT INTO login_attempts (ip,at) VALUES (?,?)').bind(ip, now()),
      db.prepare('SELECT COUNT(*) n FROM login_attempts WHERE ip=?').bind(ip),
    ]);
    if (c.results[0].n > MAX_FAILS) return { status: 429, error: 'Çok fazla deneme yapıldı. 15 dakika sonra tekrar deneyin.' };
    const [a, b] = await Promise.all([hmac('karsilastir', String(password)), hmac('karsilastir', env.ADMIN_PASSWORD)]);
    if (!crypto.subtle.timingSafeEqual(a, b)) return { status: 401, error: 'Şifre yanlış.' };
    const token = hex(crypto.getRandomValues(new Uint8Array(32)));
    await db.batch([
      db.prepare('DELETE FROM login_attempts WHERE ip=?').bind(ip),
      db.prepare('DELETE FROM sessions WHERE expires<?').bind(now()),
      db.prepare('INSERT INTO sessions (token,expires) VALUES (?,?)').bind(await tokenHash(env, token), now() + SESSION_DAYS * 86400),
    ]);
    return { status: 200, cookie: cookie(token, SESSION_DAYS * 86400) };
  });
}

export async function logout(req, env) {
  const t = readCookie(req);
  if (t && passwordReady(env)) await withDb(env, async (db) => db.prepare('DELETE FROM sessions WHERE token=?').bind(await tokenHash(env, t)).run());
  return cookie('', 0);
}
