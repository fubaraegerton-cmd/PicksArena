import { readContent, writeContent, requireAdmin, blobReady } from './_lib.js';
export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const data = await readContent();
      res.setHeader('Cache-Control', req.query.fresh ? 'no-store' : 'public, s-maxage=5, stale-while-revalidate=60');
      return res.json(data);
    }
    if (req.method === 'PUT') {
      if (!requireAdmin(req, res)) return;
      if (!blobReady()) return res.status(503).json({ error: 'Storage is not connected to this project yet.' });
      const d = req.body;
      if (!d || typeof d !== 'object' || typeof d.pages !== 'object' || !Array.isArray(d.custom)) return res.status(400).json({ error: 'Invalid content.' });
      await writeContent(d);
      return res.json({ ok: true });
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    console.error(e); res.status(500).json({ error: 'Could not reach storage. Try again in a moment.' });
  }
}
