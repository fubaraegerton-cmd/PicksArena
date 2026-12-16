import { requireUser, listAll, deleteFiles, blobReady } from './_lib.js';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const u = await requireUser(req, res); if (!u) return;
  if (!blobReady()) return res.json({ items: [] });
  try {
    if (req.method === 'GET') {
      const items = (await listAll('media/')).sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt))
        .map(b => ({ url: b.url, name: b.pathname.replace(/^media\//, ''), size: b.size, uploadedAt: b.uploadedAt }));
      return res.json({ items });
    }
    if (req.method === 'DELETE') {
      const url = String(req.query.url || '');
      if (!/^https:\/\/[^/]+\.blob\.vercel-storage\.com\/media\//.test(url) && !url.startsWith('local:media/')) return res.status(400).json({ error: 'Not a media file.' });
      await deleteFiles([url]); return res.json({ ok: true });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Storage error.' }); }
}
