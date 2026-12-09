import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { serverConfig } from '../config.ts';

const musicRouter = Router();

musicRouter.get('/tracks', (_req, res) => {
  try {
    if (!fs.existsSync(serverConfig.publicMusicDir)) {
      res.json({ tracks: [] });
      return;
    }
    const files = fs
      .readdirSync(serverConfig.publicMusicDir)
      .filter((f) => f.toLowerCase().endsWith('.mp3'));

    const tracks = files.map((fileName) => {
      const cleanName = path.basename(fileName, '.mp3').replace(/[-_]+/g, ' ').trim();
      const title = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
      return {
        id: `local:${fileName}`,
        title: title || 'Mahalliy musiqa',
        subtitle: "Royalty-free mahalliy trek",
        emoji: '🎶',
        source: 'local',
        url: `/music/${encodeURIComponent(fileName)}`,
      };
    });

    res.json({ tracks });
  } catch {
    res.json({ tracks: [] });
  }
});

export default musicRouter;
