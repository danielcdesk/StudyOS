'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createStore, DAILY_BACKUPS_KEPT } = require('../storage.cjs');

const tempDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'studyos-store-'));

test('load returns null when nothing was saved', () => {
  assert.equal(createStore(tempDir()).load(), null);
});

test('save then load round-trips the data', () => {
  const store = createStore(tempDir());
  store.save(JSON.stringify({ settings: { userName: 'Ana' }, subjects: [] }));
  assert.deepEqual(store.load(), { settings: { userName: 'Ana' }, subjects: [] });
});

test('rejects invalid payloads without touching the stored file', () => {
  const store = createStore(tempDir());
  store.save(JSON.stringify({ ok: 1 }));
  assert.throws(() => store.save('not json'));
  assert.throws(() => store.save(JSON.stringify([1, 2])));
  assert.throws(() => store.save(42));
  assert.deepEqual(store.load(), { ok: 1 });
});

test('falls back to the .bak copy when the main file is corrupted', () => {
  const store = createStore(tempDir());
  store.save(JSON.stringify({ v: 1 }));
  store.save(JSON.stringify({ v: 2 }));
  fs.writeFileSync(store.file, '{broken', 'utf8');
  assert.deepEqual(store.load(), { v: 1 });
});

test('keeps one snapshot per day and prunes old ones', () => {
  const store = createStore(tempDir());
  store.save(JSON.stringify({ day: 0 }), new Date(2026, 0, 1, 12));
  for (let day = 1; day <= DAILY_BACKUPS_KEPT + 5; day++) {
    store.save(JSON.stringify({ day }), new Date(2026, 0, 1 + day, 9));
    store.save(JSON.stringify({ day, again: true }), new Date(2026, 0, 1 + day, 23));
  }
  const snapshots = fs.readdirSync(store.backupDir);
  assert.equal(snapshots.length, DAILY_BACKUPS_KEPT);
  assert.ok(!snapshots.includes('studyos-2026-01-02.json'), 'oldest snapshots should be pruned');
});
