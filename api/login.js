import { readAccounts, writeAccounts, checkHash, cleanEmail, setSession, slow, publicUser } from './_lib.js';
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const { email, password } = req.body || {};
    const data = await readAccounts(true);
    const u = data.users.find(x => x.email === cleanEmail(email));
    if (!u || !checkHash(password, u.hash)) { await slow(); return res.status(401).json({ error: 'Wrong email or password.' }); }
    u.lastLogin = new Date().toISOString();
    await writeAccounts(data).catch(() => {});
    setSession(res, u);
    res.json({ ok: true, user: publicUser(u) });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Could not sign in right now. Try again.' }); }
}
