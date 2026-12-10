'use strict';
// File-based persistence for the StudyOS desktop app.
// The data file is the source of truth; writes are atomic (temp file + rename),
// the previous version is kept as .bak, and one snapshot per day is retained.

const fs = require('node:fs');
const path = require('node:path');

const MAX_BYTES = 25 * 1024 * 1024;
const DAILY_BACKUPS_KEPT = 14;

function createStore(dir) {
  const file = path.join(dir, 'studyos-data.json');
  const bak = `${file}.bak`;
  const backupDir = path.join(dir, 'backups');

  function readJson(target) {
    try {
      const value = JSON.parse(fs.readFileSync(target, 'utf8'));
      return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
    } catch {
      return null;
    }
  }

  // Returns the stored state, falling back to the .bak copy if the main file is damaged.
  function load() {
    return readJson(file) || readJson(bak);
  }

  function validate(serialized) {
    if (typeof serialized !== 'string') throw new TypeError('Os dados devem ser enviados como texto JSON.');
    if (Buffer.byteLength(serialized, 'utf8') > MAX_BYTES) throw new RangeError('Os dados excedem o limite de 25 MB.');
    const value = JSON.parse(serialized);
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('A raiz dos dados deve ser um objeto JSON.');
    return value;
  }

  function dailySnapshot(now) {
    if (!fs.existsSync(file)) return;
    const pad = n => String(n).padStart(2, '0');
    const day = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const target = path.join(backupDir, `studyos-${day}.json`);
    if (fs.existsSync(target)) return;
    fs.mkdirSync(backupDir, { recursive: true });
    fs.copyFileSync(file, target);
    const old = fs.readdirSync(backupDir).filter(name => /^studyos-\d{4}-\d{2}-\d{2}\.json$/.test(name)).sort();
    for (const name of old.slice(0, Math.max(0, old.length - DAILY_BACKUPS_KEPT))) {
      fs.rmSync(path.join(backupDir, name), { force: true });
    }
  }

  function save(serialized, now = new Date()) {
    validate(serialized);
    fs.mkdirSync(dir, { recursive: true });
    dailySnapshot(now);
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, serialized, 'utf8');
    if (fs.existsSync(file)) fs.copyFileSync(file, bak);
    fs.renameSync(tmp, file);
    return true;
  }

  return { file, backupDir, load, save };
}

module.exports = { createStore, MAX_BYTES, DAILY_BACKUPS_KEPT };
