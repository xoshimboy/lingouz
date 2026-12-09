import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { serverConfig } from '../config.ts';
import { db } from '../db.ts';
import { safeResolveWithin } from '../security.ts';

const musicRouter = Router();

const AUDIO_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.m4a'];

function mimeFromExt(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.ogg')) return 'audio/ogg';
  if (lower.endsWith('.m4a')) return 'audio/mp4';
  return 'audio/mpeg';
}

musicRouter.get('/tracks', (_req, res) => {
  try {
    const adminTracks = db
      .getState()
      .musicTracks.filter((t) => t.enabled)
      .map((t) => ({
        id: t.id,
        title: t.title,
        subtitle: t.subtitle,
        emoji: t.emoji || '🎵',
        coverImageUrl: t.coverImageUrl,
        source: 'local' as const,
        url: t.url,
      }));

    let publicTracks: Array<{
      id: string;
      title: string;
      subtitle: string;
      emoji: string;
      source: 'local';
      url: string;
    }> = [];

    if (fs.existsSync(serverConfig.publicMusicDir)) {
      const files = fs
        .readdirSync(serverConfig.publicMusicDir)
        .filter((f) => AUDIO_EXTENSIONS.some((ext) => f.toLowerCase().endsWith(ext)));

      publicTracks = files.map((fileName) => {
        const ext = path.extname(fileName);
        const cleanName = path.basename(fileName, ext).replace(/[-_]+/g, ' ').trim();
        const title = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
        return {
          id: `local:${fileName}`,
          title: title || 'Mahalliy musiqa',
          subtitle: 'Mahalliy audio trek',
          emoji: '🎶',
          source: 'local' as const,
          url: `/music/${encodeURIComponent(fileName)}`,
        };
      });
    }

    res.json({ tracks: [...adminTracks, ...publicTracks] });
  } catch {
    res.json({ tracks: [] });
  }
});

musicRouter.get('/file/:fileName', (req, res) => {
  const resolved = safeResolveWithin(serverConfig.customMusicDir, req.params.fileName);
  if (!resolved || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Audio fayl topilmadi' });
    return;
  }

  const stat = fs.statSync(resolved);
  const contentType = mimeFromExt(resolved);
  const range = req.headers.range;

  if (range) {
    const match = /^bytes=(\d+)-(\d*)$/.exec(range);
    if (!match) {
      res.status(416).end();
      return;
    }
    const start = Number(match[1]);
    const end = match[2] ? Math.min(stat.size - 1, Number(match[2])) : stat.size - 1;
    if (start >= stat.size || end < start) {
      res.status(416).end();
      return;
    }
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': end - start + 1,
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=86400',
    });
    fs.createReadStream(resolved, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, {
    'Accept-Ranges': 'bytes',
    'Content-Length': stat.size,
    'Content-Type': contentType,
    'Cache-Control': 'public, max-age=86400',
  });
  fs.createReadStream(resolved).pipe(res);
});

export default musicRouter;
