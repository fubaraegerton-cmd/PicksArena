// Team page: list admins, create invite links, remove admins, change your own password.
import { requireUser, readAccounts, writeAccounts, publicUser, newToken, sha, checkHash, hashPassword, passwordProblem, setSession, MAX_ADMINS, slow } from './_lib.js';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const me = await requireUser(req, res); if (!me) return;
  const data = await readAccounts(true);
  const self = data.users.find(u => u.id === me.id);
  const view = () => ({ users: data.users.map(publicUser), invites: data.invites.map(i => ({ id: i.id, expires: i.expires, byName: i.byName })), max: MAX_ADMINS, me: publicUser(self) });
  if (req.method === 'GET') return res.json(view());
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const b = req.body || {};
  if (b.action === 'invite') {
    if (data.users.length + data.invites.length >= MAX_ADMINS) return res.status(409).json({ error: `You can have up to ${MAX_ADMINS} admins, including open invites. Remove an admin or cancel an invite first.` });
    const token = newToken();
    data.invites.push({ id: newToken().slice(0, 10), hash: sha(token), expires: Date.now() + 7 * 24 * 3600e3, byName: self.name });
    await writeAccounts(data);
    return res.json({ ...view(), token });
  }
  if (b.action === 'cancel-invite') {
    data.invites = data.invites.filter(i => i.id !== b.id); await writeAccounts(data); return res.json(view());
  }
  if (b.action === 'remove') {
    if (self.role !== 'owner') return res.status(403).json({ error: 'Only the owner can remove admins.' });
    const t = data.users.find(u => u.id === b.id);
    if (!t || t.role === 'owner') return res.status(400).json({ error: 'That account cannot be removed.' });
    data.users = data.users.filter(u => u !== t); await writeAccounts(data); return res.json(view());
  }
  if (b.action === 'password') {
    if (!checkHash(b.current, self.hash)) { await slow(); return res.status(401).json({ error: 'Your current password is not right.' }); }
    const bad = passwordProblem(b.next); if (bad) return res.status(400).json({ error: bad });
    self.hash = hashPassword(b.next); self.sv = (self.sv || 0) + 1; // signs out your other devices
    await writeAccounts(data); setSession(res, self); return res.json(view());
  }
  if (b.action === 'profile') {
    const n = String(b.name || '').trim().slice(0, 60); if (!n) return res.status(400).json({ error: 'Enter your name.' });
    self.name = n; await writeAccounts(data); return res.json(view());
  }
  res.status(400).json({ error: 'Unknown action.' });
}
