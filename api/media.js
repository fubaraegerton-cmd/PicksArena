import { del } from '@vercel/blob';
import { requireAdmin, listAll, blobReady } from './_lib.js';
export default async function handler(req, res) {
  if (!requireAdmin(req, res)) return;
  res.setHeader('Cache-Control', 'no-store');
  if (!blobReady()) return res.json({ items: [] });
  try {
    if (req.method === 'GET') {
      const items = (await listAll('media/')).sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt))
        .map(b => ({ url: b.url, name: b.pathname.replace(/^media\//, ''), size: b.size, uploadedAt: b.uploadedAt }));
      return res.json({ items });
    }
    if (req.method === 'DELETE') {
      const url = String(req.query.url || '');
      if (!/^https:\/\/[^/]+\.blob\.vercel-storage\.com\/media\//.test(url)) return res.status(400).json({ error: 'Not a media file.' });
      await del(url); return res.json({ ok: true });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Storage error.' }); }
}
