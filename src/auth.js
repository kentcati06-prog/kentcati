import { withDb } from './db.js';

const COOKIE = '__Host-oturum';
const SESSION_DAYS = 7;
const WINDOW = 15 * 60; // saniye
const MAX_FAILS = 5;
export const MIN_PASSWORD = 12; // Cloudflare'daki ilk şifre
const MIN_NEW = 8; // panelden belirlenen şifre
const PW_KEY = '__sifre'; // settings tablosunda durur, panele ve siteye hiç gönderilmez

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

const same = (a, b) => a.byteLength === b.byteLength && crypto.subtle.timingSafeEqual(a, b);
// Panel şifresi, yalnızca Cloudflare'da duran gizli değerle karıştırılıp tuzlanarak saklanır.
async function hashPassword(env, pw, salt) {
  const key = await crypto.subtle.importKey('raw', await hmac(env.ADMIN_PASSWORD, 'sifre:' + pw), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 20000 }, key, 256);
}
// Cloudflare'daki ADMIN_PASSWORD değişirse panel şifresi geçersiz olur: unutulan şifre böyle sıfırlanır.
const envMark = async (env) => hex(await hmac(env.ADMIN_PASSWORD, 'isaret'));
async function checkPassword(env, db, pw) {
  const row = await db.prepare('SELECT value FROM settings WHERE key=?').bind(PW_KEY).first();
  const [salt, hash, mark] = (row?.value || '').split('$');
  if (hash && mark === (await envMark(env))) return same(enc.encode(hex(await hashPassword(env, pw, salt))), enc.encode(hash));
  const [a, b] = await Promise.all([hmac('karsilastir', pw), hmac('karsilastir', env.ADMIN_PASSWORD)]);
  return same(a, b);
}
const ipOf = (req) => req.headers.get('cf-connecting-ip') || 'yerel';
// Denemeyi önce yazar, sonra sayar: aynı anda gelen istekler sınırı aşamaz.
async function tooMany(db, ip) {
  const [, , c] = await db.batch([
    db.prepare('DELETE FROM login_attempts WHERE at<?').bind(now() - WINDOW),
    db.prepare('INSERT INTO login_attempts (ip,at) VALUES (?,?)').bind(ip, now()),
    db.prepare('SELECT COUNT(*) n FROM login_attempts WHERE ip=?').bind(ip),
  ]);
  return c.results[0].n > MAX_FAILS;
}
const LOCKED = { status: 429, error: 'Çok fazla deneme yapıldı. 15 dakika sonra tekrar deneyin.' };

export async function isLoggedIn(req, env) {
  const t = readCookie(req);
  if (!t || !passwordReady(env)) return false;
  const h = await tokenHash(env, t);
  return withDb(env, async (db) => !!(await db.prepare('SELECT 1 FROM sessions WHERE token=? AND expires>?').bind(h, now()).first()));
}

export async function login(req, env, password) {
  if (!passwordReady(env)) return { status: 503, error: `Yönetici şifresi henüz tanımlanmamış. Cloudflare'da ADMIN_PASSWORD adlı gizli değişkeni ekleyin (en az ${MIN_PASSWORD} karakter).` };
  const ip = ipOf(req);
  return withDb(env, async (db) => {
    if (await tooMany(db, ip)) return LOCKED;
    if (!(await checkPassword(env, db, String(password)))) return { status: 401, error: 'Şifre yanlış.' };
    const token = hex(crypto.getRandomValues(new Uint8Array(32)));
    await db.batch([
      db.prepare('DELETE FROM login_attempts WHERE ip=?').bind(ip),
      db.prepare('DELETE FROM sessions WHERE expires<?').bind(now()),
      db.prepare('INSERT INTO sessions (token,expires) VALUES (?,?)').bind(await tokenHash(env, token), now() + SESSION_DAYS * 86400),
    ]);
    return { status: 200, cookie: cookie(token, SESSION_DAYS * 86400) };
  });
}

export async function changePassword(req, env, oldPw, newPw) {
  oldPw = String(oldPw ?? ''); newPw = String(newPw ?? '');
  return withDb(env, async (db) => {
    if (await tooMany(db, ipOf(req))) return LOCKED;
    if (!(await checkPassword(env, db, oldPw))) return { status: 400, error: 'Şu anki şifre yanlış.' };
    if (newPw.length < MIN_NEW || newPw.length > 200) return { status: 400, error: `Yeni şifre en az ${MIN_NEW} karakter olmalı.` };
    if (/^\d+$/.test(newPw) || /kentcati/i.test(newPw) || new Set(newPw).size < 4) return { status: 400, error: 'Bu şifre kolay tahmin edilir. Harf ve rakam karıştırın, firma adını kullanmayın.' };
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    const value = [salt, hex(await hashPassword(env, newPw, salt)), await envMark(env)].join('$');
    // Diğer cihazlardaki oturumları kapatır, bu cihaz açık kalır.
    await db.batch([
      db.prepare('INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind(PW_KEY, value),
      db.prepare('DELETE FROM sessions WHERE token<>?').bind(await tokenHash(env, readCookie(req))),
      db.prepare('DELETE FROM login_attempts WHERE ip=?').bind(ipOf(req)),
    ]);
    return { status: 200 };
  });
}

export async function logout(req, env) {
  const t = readCookie(req);
  if (t && passwordReady(env)) await withDb(env, async (db) => db.prepare('DELETE FROM sessions WHERE token=?').bind(await tokenHash(env, t)).run());
  return cookie('', 0);
}
