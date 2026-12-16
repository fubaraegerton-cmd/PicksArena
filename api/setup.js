// Creates the first (owner) account. Needs the one-time setup code; stops working once an account exists.
import crypto from 'node:crypto';
import { readAccounts, writeAccounts, hashPassword, passwordProblem, cleanEmail, emailOk, cleanName, newId, setSession, slow, publicUser, blobReady } from './_lib.js';
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!blobReady()) return res.status(503).json({ error: 'Storage is not connected yet.' });
  const { code, name, email, password } = req.body || {};
  const data = await readAccounts(true);
  if (data.users.length) return res.status(409).json({ error: 'The owner account already exists. Please sign in.' });
  const want = String(process.env.SETUP_CODE || '');
  const a = Buffer.from(String(code || '').trim().toUpperCase()), b = Buffer.from(want.toUpperCase());
  if (!want || a.length !== b.length || !crypto.timingSafeEqual(a, b)) { await slow(); return res.status(401).json({ error: 'That setup code is not right.' }); }
  const n = cleanName(name), e = cleanEmail(email), bad = passwordProblem(password);
  if (!n) return res.status(400).json({ error: 'Enter your name.' });
  if (!emailOk(e)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (bad) return res.status(400).json({ error: bad });
  const user = { id: newId(), name: n, email: e, role: 'owner', hash: hashPassword(password), sv: 1, createdAt: new Date().toISOString(), lastLogin: new Date().toISOString() };
  data.users.push(user);
  await writeAccounts(data);
  setSession(res, user);
  res.json({ ok: true, user: publicUser(user) });
}
