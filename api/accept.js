// Lets someone with an invite link create their own admin account.
import { readAccounts, writeAccounts, hashPassword, passwordProblem, cleanEmail, emailOk, cleanName, newId, setSession, sha, slow, publicUser, MAX_ADMINS } from './_lib.js';
export default async function handler(req, res) {
  const data = await readAccounts(true);
  const token = String((req.body && req.body.token) || req.query.token || '');
  const inv = data.invites.find(i => i.hash === sha(token));
  if (req.method === 'GET') return res.json({ valid: !!inv, invitedBy: inv ? inv.byName : null });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!inv) { await slow(); return res.status(400).json({ error: 'This invite link has expired or was already used. Ask an admin for a new one.' }); }
  if (data.users.length >= MAX_ADMINS) return res.status(409).json({ error: `The team is full (${MAX_ADMINS} admins). An owner must remove someone first.` });
  const { name, email, password } = req.body || {};
  const n = cleanName(name), e = cleanEmail(email), bad = passwordProblem(password);
  if (!n) return res.status(400).json({ error: 'Enter your name.' });
  if (!emailOk(e)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (data.users.some(u => u.email === e)) return res.status(409).json({ error: 'An admin with that email already exists. Sign in instead.' });
  if (bad) return res.status(400).json({ error: bad });
  const user = { id: newId(), name: n, email: e, role: 'admin', hash: hashPassword(password), sv: 1, createdAt: new Date().toISOString(), lastLogin: new Date().toISOString(), invitedBy: inv.byName };
  data.users.push(user);
  data.invites = data.invites.filter(i => i !== inv);
  await writeAccounts(data);
  setSession(res, user);
  res.json({ ok: true, user: publicUser(user) });
}
