// Shared helpers: admin session cookie + content storage in Vercel Blob.
import crypto from 'node:crypto';
import { put, head, list, BlobNotFoundError } from '@vercel/blob';

const COOKIE = 'mz_admin';
const WEEK = 7 * 24 * 3600;
export const CONTENT_PATH = 'cms/content.json';

const secret = () => process.env.ADMIN_PASSWORD || '';
const sign = v => crypto.createHmac('sha256', 'mz:' + secret()).update(v).digest('hex');

export function passwordConfigured() { return secret().length > 0; }

export function checkPassword(pw) {
  const a = Buffer.from(String(pw || '')), b = Buffer.from(secret());
  return b.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function setSession(res) {
  const exp = String(Math.floor(Date.now() / 1000) + WEEK);
  res.setHeader('Set-Cookie', `${COOKIE}=${exp}.${sign(exp)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${WEEK}`);
}

export function clearSession(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`);
}

export function isAdmin(req) {
  if (!passwordConfigured()) return false;
  const raw = String(req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(COOKIE + '='));
  if (!raw) return false;
  const [exp, mac] = raw.slice(COOKIE.length + 1).split('.');
  if (!exp || !mac || +exp < Date.now() / 1000) return false;
  const good = sign(exp);
  return mac.length === good.length && crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(good));
}

export function requireAdmin(req, res) {
  if (isAdmin(req)) return true;
  res.status(401).json({ error: 'Please sign in again.' });
  return false;
}

export function blobReady() { return !!process.env.BLOB_READ_WRITE_TOKEN; }

export const EMPTY = { version: 1, settings: {}, pages: {}, custom: [] };

export async function readContent() {
  if (!blobReady()) return EMPTY;
  try {
    const h = await head(CONTENT_PATH);
    const r = await fetch(`${h.url}?v=${new Date(h.uploadedAt).getTime()}`, { cache: 'no-store' });
    if (!r.ok) return EMPTY;
    return { ...EMPTY, ...(await r.json()) };
  } catch (e) {
    if (e instanceof BlobNotFoundError || (e && /not.?found|does not exist/i.test(String(e.name) + ' ' + e.message))) return EMPTY;
    throw e;
  }
}

export async function writeContent(data) {
  const body = JSON.stringify({ ...data, updatedAt: new Date().toISOString() });
  await put(CONTENT_PATH, body, { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60 });
  // keep a copy of every save so earlier versions can be restored
  await put(`cms/history/${Date.now()}.json`, body, { access: 'public', addRandomSuffix: false, contentType: 'application/json' });
}

export async function listAll(prefix) {
  const out = []; let cursor;
  do {
    const r = await list({ prefix, cursor, limit: 1000 });
    out.push(...r.blobs); cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return out;
}
