import { isAdmin, passwordConfigured, blobReady } from './_lib.js';
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ admin: isAdmin(req), passwordSet: passwordConfigured(), storage: blobReady() });
}
