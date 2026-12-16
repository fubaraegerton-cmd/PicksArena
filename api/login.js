import { checkPassword, setSession, passwordConfigured } from './_lib.js';
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!passwordConfigured()) return res.status(503).json({ error: 'No admin password is set yet. Add ADMIN_PASSWORD in Vercel → Settings → Environment Variables, then redeploy.' });
  const pw = (req.body && req.body.password) || '';
  if (!checkPassword(pw)) { await new Promise(r => setTimeout(r, 700)); return res.status(401).json({ error: 'Wrong password.' }); }
  setSession(res);
  res.json({ ok: true });
}
