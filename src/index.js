'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createServer } = require('./server');
const PROFILES = require('./data/profiles.json');

const port = Number(process.env.PORT || 3000);
// Собранный фронтенд: web/dist (локально) или public (в Docker-образе)
const candidates = [process.env.STATIC_DIR, path.join(__dirname, '..', 'web', 'dist'), path.join(__dirname, '..', 'public')];
const staticDir = candidates.find((dir) => dir && fs.existsSync(path.join(dir, 'index.html')));

createServer(PROFILES, { staticDir, dataFile: process.env.DATA_FILE || null }).listen(port, () => {
  process.stdout.write(`StudyBuddy слушает порт ${port}${staticDir ? ` (фронтенд: ${staticDir})` : ''}\n`);
});
