import express from 'express';
import path from 'node:path';
import app from './app.js';

const PORT = Number(process.env.PORT) || 3001;

if (process.env.NODE_ENV === 'production') {
  const distDir = path.resolve(process.cwd(), 'dist');
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`ApplyTrack API listening on http://localhost:${PORT}`);
});
