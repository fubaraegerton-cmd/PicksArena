import { currentUser, readAccounts, blobReady, publicUser, MAX_ADMINS } from './_lib.js';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const u = await currentUser(req);
    const { users } = await readAccounts();
    res.json({ admin: !!u, user: u ? publicUser(u) : null, setupNeeded: blobReady() && users.length === 0, setupCodeSet: !!process.env.SETUP_CODE, storage: blobReady(), max: MAX_ADMINS });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Could not reach storage.' }); }
}
