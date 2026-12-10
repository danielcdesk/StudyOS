'use strict';
// Copies the web UI (../public) into ./web so it is bundled inside the desktop app.
const fs = require('node:fs');
const path = require('node:path');

const source = path.resolve(__dirname, '..', '..', 'public');
const target = path.resolve(__dirname, '..', 'web');

if (!fs.existsSync(path.join(source, 'index.html'))) {
  console.error(`[copy-web] index.html não encontrado em ${source}`);
  process.exit(1);
}

fs.rmSync(target, { recursive: true, force: true });
fs.cpSync(source, target, { recursive: true });
console.log(`[copy-web] UI copiada para ${target}`);
