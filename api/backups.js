import { requireUser, listAll, blobReady } from './_lib.js';
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const u = await requireUser(req, res); if (!u) return;
  if (!blobReady()) return res.json({ items: [] });
  const items = (await listAll('cms/history/')).sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt)).slice(0, 60)
    .map(b => ({ url: b.url, savedAt: b.uploadedAt, size: b.size }));
  res.json({ items });
}
