// Issues one-time upload tokens so the dashboard can send photos and videos straight to Blob storage.
import { handleUpload } from '@vercel/blob/client';
import { currentUser } from './_lib.js';
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const body = req.body || {};
  if (body.type === 'blob.generate-client-token' && !(await currentUser(req))) return res.status(401).json({ error: 'Please sign in again.' });
  try {
    const out = await handleUpload({
      body, request: req,
      onBeforeGenerateToken: async pathname => {
        if (!pathname.startsWith('media/')) throw new Error('Bad path');
        return {
          allowedContentTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml', 'image/avif', 'video/mp4', 'video/webm', 'video/quicktime', 'application/pdf'],
          maximumSizeInBytes: 500 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    res.json(out);
  } catch (e) { res.status(400).json({ error: e.message || 'Upload refused.' }); }
}
