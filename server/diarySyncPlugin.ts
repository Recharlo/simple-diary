import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const MEDIA_DIR = path.join(DATA_DIR, 'media');
const ENTRIES_FILE = path.join(DATA_DIR, 'entries.json');

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(MEDIA_DIR)) fs.mkdirSync(MEDIA_DIR, { recursive: true });
}

export function diarySyncPlugin(): Plugin {
  return {
    name: 'diary-sync-plugin',
    configureServer(server) {
      ensureDirs();

      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0] ?? '';

        // 1. Entries JSON endpoint
        if (url === '/api/entries') {
          if (req.method === 'GET') {
            if (!fs.existsSync(ENTRIES_FILE)) {
              res.statusCode = 404;
              res.end(JSON.stringify({ entries: null }));
              return;
            }
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(fs.readFileSync(ENTRIES_FILE, 'utf-8'));
            return;
          }

          if (req.method === 'PUT') {
            const chunks: Buffer[] = [];
            req.on('data', (c) => chunks.push(c));
            req.on('end', () => {
              try {
                const body = Buffer.concat(chunks).toString('utf-8');
                JSON.parse(body); // validate JSON
                ensureDirs();
                fs.writeFileSync(ENTRIES_FILE, body, 'utf-8');
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ ok: true }));
              } catch {
                res.statusCode = 400;
                res.end(JSON.stringify({ error: 'Invalid JSON' }));
              }
            });
            return;
          }
        }

        // 2. Media binary endpoint (/api/media/:id)
        if (url.startsWith('/api/media/')) {
          const id = path.basename(url);
          if (!id || id.includes('..')) {
            res.statusCode = 400;
            res.end('Invalid media id');
            return;
          }
          const filePath = path.join(MEDIA_DIR, id);
          const metaPath = path.join(MEDIA_DIR, `${id}.meta.json`);

          if (req.method === 'POST') {
            const mimeType =
              (req.headers['x-mime-type'] as string) ||
              'application/octet-stream';
            const chunks: Buffer[] = [];
            req.on('data', (c) => chunks.push(c));
            req.on('end', () => {
              ensureDirs();
              fs.writeFileSync(filePath, Buffer.concat(chunks));
              fs.writeFileSync(metaPath, JSON.stringify({ mimeType }), 'utf-8');
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ ok: true, id }));
            });
            return;
          }

          if (req.method === 'GET') {
            if (!fs.existsSync(filePath)) {
              res.statusCode = 404;
              res.end('Not found');
              return;
            }
            let mimeType = 'application/octet-stream';
            if (fs.existsSync(metaPath)) {
              try {
                const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8')) as {
                  mimeType?: string;
                };
                if (meta.mimeType) mimeType = meta.mimeType;
              } catch {
                // fallback
              }
            }

            const stat = fs.statSync(filePath);
            const total = stat.size;
            const range = req.headers.range;

            res.setHeader('Accept-Ranges', 'bytes');
            res.setHeader('Content-Type', mimeType);
            res.setHeader('Cache-Control', 'public, max-age=31536000');

            if (range) {
              const parts = range.replace(/bytes=/, '').split('-');
              const start = parseInt(parts[0], 10);
              const end = parts[1] ? parseInt(parts[1], 10) : total - 1;
              res.statusCode = 206;
              res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
              res.setHeader('Content-Length', end - start + 1);
              fs.createReadStream(filePath, { start, end }).pipe(res);
            } else {
              res.setHeader('Content-Length', total);
              fs.createReadStream(filePath).pipe(res);
            }
            return;
          }

          if (req.method === 'DELETE') {
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
            if (fs.existsSync(metaPath)) fs.unlinkSync(metaPath);
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true }));
            return;
          }
        }

        next();
      });
    },
  };
}
