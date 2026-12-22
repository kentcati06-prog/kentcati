import { SETTINGS, SERVICES, PROJECTS } from './defaults.js';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS services (id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, summary TEXT NOT NULL DEFAULT '', body TEXT NOT NULL DEFAULT '', image TEXT NOT NULL DEFAULT '', sort INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS projects (id INTEGER PRIMARY KEY, title TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', before_image TEXT NOT NULL DEFAULT '', after_image TEXT NOT NULL DEFAULT '', sort INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS media (id TEXT PRIMARY KEY, type TEXT NOT NULL, data BLOB NOT NULL, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS login_attempts (ip TEXT NOT NULL, at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS login_attempts_ip ON login_attempts (ip, at)`,
];

async function setup(db) {
  // Tek işlem (batch) içinde çalışır: ya hepsi yazılır ya hiçbiri.
  await db.batch([
    ...SCHEMA.map((q) => db.prepare(q)),
    ...SERVICES.map((s, i) => db.prepare('INSERT OR IGNORE INTO services (id,slug,title,summary,body,image,sort) VALUES (?,?,?,?,?,?,?)').bind(i + 1, s.slug, s.title, s.summary, s.body, s.image, i + 1)),
    ...PROJECTS.map((p, i) => db.prepare('INSERT OR IGNORE INTO projects (id,title,note,before_image,after_image,sort) VALUES (?,?,?,?,?,?)').bind(i + 1, p.title, p.note, p.before_image, p.after_image, i + 1)),
  ]);
}

/** Tablolar yoksa kurar ve işlemi bir kez daha dener. */
export async function withDb(env, fn) {
  try {
    return await fn(env.DB);
  } catch (e) {
    if (!/no such table/i.test(String(e?.message) + String(e?.cause?.message ?? ''))) throw e;
    await setup(env.DB);
    return fn(env.DB);
  }
}

export async function loadContent(env) {
  return withDb(env, async (db) => {
    const [s, sv, pr] = await db.batch([
      db.prepare('SELECT key,value FROM settings'),
      db.prepare('SELECT * FROM services ORDER BY sort,id'),
      db.prepare('SELECT * FROM projects ORDER BY sort,id'),
    ]);
    const settings = { ...SETTINGS };
    for (const r of s.results) if (r.key in settings) settings[r.key] = r.value;
    return { settings, services: sv.results, projects: pr.results };
  });
}

/** Veritabanına ulaşılamazsa site boş kalmasın. */
export const fallbackContent = () => ({
  settings: { ...SETTINGS },
  services: SERVICES.map((s, i) => ({ id: i + 1, ...s })),
  projects: PROJECTS.map((p, i) => ({ id: i + 1, ...p })),
});
