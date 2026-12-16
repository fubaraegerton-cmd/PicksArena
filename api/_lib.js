// Shared helpers: admin accounts, sessions and content storage in Vercel Blob.
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import * as blob from '@vercel/blob';

export const CONTENT_PATH = 'cms/content.json';
export const MAX_ADMINS = 3;
const COOKIE = 'mz_admin';
const WEEK = 7 * 24 * 3600;
const LOCAL = process.env.MZ_LOCAL_STORE; // only used for local testing

/* ---------- storage (Vercel Blob, or a folder when testing locally) ---------- */
export function blobReady() { return !!(LOCAL || process.env.BLOB_READ_WRITE_TOKEN); }
const store = {
  async put(p, body, opts = {}) {
    if (LOCAL) {
      const name = opts.addRandomSuffix ? p.replace(/(\.\w+)$/, `-${crypto.randomBytes(8).toString('hex')}$1`) : p;
      await fs.mkdir(path.dirname(path.join(LOCAL, name)), { recursive: true });
      await fs.writeFile(path.join(LOCAL, name), body);
      return { url: 'local:' + name, pathname: name };
    }
    return blob.put(p, body, { access: 'public', contentType: opts.contentType, addRandomSuffix: !!opts.addRandomSuffix, allowOverwrite: !opts.addRandomSuffix, cacheControlMaxAge: 60 });
  },
  async list(prefix) {
    if (LOCAL) {
      const dir = path.join(LOCAL, prefix);
      const names = await fs.readdir(dir).catch(() => []);
      return Promise.all(names.map(async n => { const st = await fs.stat(path.join(dir, n)); return { url: 'local:' + prefix + n, pathname: prefix + n, size: st.size, uploadedAt: st.mtime }; }));
    }
    const out = []; let cursor;
    do { const r = await blob.list({ prefix, cursor, limit: 1000 }); out.push(...r.blobs); cursor = r.hasMore ? r.cursor : undefined; } while (cursor);
    return out;
  },
  async read(url, version) {
    if (url.startsWith('local:')) return fs.readFile(path.join(LOCAL, url.slice(6)));
    const r = await fetch(version ? `${url}?v=${version}` : url, { cache: 'no-store' });
    if (!r.ok) throw new Error('read failed ' + r.status);
    return Buffer.from(await r.arrayBuffer());
  },
  async head(p) {
    if (LOCAL) { const st = await fs.stat(path.join(LOCAL, p)).catch(() => null); return st ? { url: 'local:' + p, uploadedAt: st.mtime } : null; }
    try { return await blob.head(p); }
    catch (e) { if (e instanceof blob.BlobNotFoundError || /not.?found|does not exist/i.test(String(e.name) + ' ' + e.message)) return null; throw e; }
  },
  async del(urls) { if (!urls.length) return; if (LOCAL) { for (const u of urls) await fs.rm(path.join(LOCAL, u.slice(6)), { force: true }); return; } await blob.del(urls); },
};
export const listAll = prefix => store.list(prefix);
export const deleteFiles = urls => store.del(urls);

/* ---------- secrets derived from the storage token (never leave the server) ---------- */
const rootSecret = () => LOCAL ? 'local-test-secret' : (process.env.BLOB_READ_WRITE_TOKEN || '');
const key = label => crypto.createHash('sha256').update(label + ':' + rootSecret()).digest();
const hmac = v => crypto.createHmac('sha256', key('mz-session')).update(v).digest('base64url');
const same = (a, b) => { a = Buffer.from(String(a)); b = Buffer.from(String(b)); return a.length === b.length && crypto.timingSafeEqual(a, b); };

/* ---------- admin accounts: one encrypted file at an unguessable address ---------- */
const USERS_PREFIX = 'cms/accounts/';
function encrypt(obj) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key('mz-users'), iv);
  const data = Buffer.concat([c.update(JSON.stringify(obj)), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), data]);
}
function decrypt(buf) {
  const d = crypto.createDecipheriv('aes-256-gcm', key('mz-users'), buf.subarray(0, 12));
  d.setAuthTag(buf.subarray(12, 28));
  return JSON.parse(Buffer.concat([d.update(buf.subarray(28)), d.final()]).toString());
}
let cache = null, cacheAt = 0;
export async function readAccounts(fresh) {
  if (!blobReady()) return { users: [], invites: [] };
  if (!fresh && cache && Date.now() - cacheAt < 5000) return cache;
  const files = (await store.list(USERS_PREFIX)).sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  let data = { users: [], invites: [] };
  if (files.length) data = decrypt(await store.read(files[0].url, new Date(files[0].uploadedAt).getTime()));
  data.users ||= []; data.invites = (data.invites || []).filter(i => i.expires > Date.now());
  cache = data; cacheAt = Date.now();
  return data;
}
export async function writeAccounts(data) {
  const old = await store.list(USERS_PREFIX);
  await store.put(USERS_PREFIX + 'a.bin', encrypt(data), { addRandomSuffix: true, contentType: 'application/octet-stream' });
  await store.del(old.map(b => b.url));
  cache = data; cacheAt = Date.now();
}

/* ---------- passwords ---------- */
export function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const h = crypto.scryptSync(pw, salt, 32, { N: 16384, r: 8, p: 1 });
  return `s1$${salt.toString('base64')}$${h.toString('base64')}`;
}
export function checkHash(pw, stored) {
  const [, salt, h] = String(stored || '').split('$');
  if (!salt || !h) return false;
  const got = crypto.scryptSync(String(pw), Buffer.from(salt, 'base64'), 32, { N: 16384, r: 8, p: 1 });
  return crypto.timingSafeEqual(got, Buffer.from(h, 'base64'));
}
export function passwordProblem(pw) {
  if (typeof pw !== 'string' || pw.length < 10) return 'Use a password of at least 10 characters.';
  if (pw.length > 200) return 'That password is too long.';
  return '';
}
export const cleanEmail = e => String(e || '').trim().toLowerCase();
export const emailOk = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length < 200;
export const cleanName = n => String(n || '').trim().replace(/\s+/g, ' ').slice(0, 60);
export const newId = () => crypto.randomBytes(9).toString('base64url');
export const newToken = () => crypto.randomBytes(24).toString('base64url');
export const sha = t => crypto.createHash('sha256').update(String(t)).digest('hex');
export const publicUser = u => ({ id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.createdAt, lastLogin: u.lastLogin || null });
export const slow = () => new Promise(r => setTimeout(r, 600 + Math.random() * 300));

/* ---------- sessions ---------- */
export function setSession(res, user) {
  const exp = String(Math.floor(Date.now() / 1000) + WEEK);
  const payload = `${user.id}.${user.sv || 0}.${exp}`;
  res.setHeader('Set-Cookie', `${COOKIE}=${payload}.${hmac(payload)}; Path=/; HttpOnly; ${LOCAL ? '' : 'Secure; '}SameSite=Strict; Max-Age=${WEEK}`);
}
export function clearSession(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; ${LOCAL ? '' : 'Secure; '}SameSite=Strict; Max-Age=0`);
}
export async function currentUser(req) {
  if (!blobReady()) return null;
  const raw = String(req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(COOKIE + '='));
  if (!raw) return null;
  const parts = raw.slice(COOKIE.length + 1).split('.');
  if (parts.length !== 4) return null;
  const [id, sv, exp, mac] = parts;
  if (!same(mac, hmac(`${id}.${sv}.${exp}`)) || +exp < Date.now() / 1000) return null;
  const { users } = await readAccounts();
  const u = users.find(x => x.id === id);
  return u && String(u.sv || 0) === sv ? u : null; // changing a password or removing an admin ends their sessions
}
export async function requireUser(req, res) {
  const u = await currentUser(req);
  if (!u) res.status(401).json({ error: 'Please sign in again.' });
  return u;
}

/* ---------- website content ---------- */
export const EMPTY = { version: 1, settings: {}, pages: {}, custom: [] };
export async function readContent() {
  if (!blobReady()) return EMPTY;
  const h = await store.head(CONTENT_PATH);
  if (!h) return EMPTY;
  return { ...EMPTY, ...JSON.parse((await store.read(h.url, new Date(h.uploadedAt).getTime())).toString()) };
}
export async function writeContent(data, user) {
  const body = JSON.stringify({ ...data, updatedAt: new Date().toISOString(), updatedBy: user ? user.name : '' });
  await store.put(CONTENT_PATH, body, { contentType: 'application/json' });
  // keep a copy of every save so earlier versions can be restored
  await store.put(`cms/history/${Date.now()}.json`, body, { contentType: 'application/json' });
}
