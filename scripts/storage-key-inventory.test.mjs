import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'freeo-key-inventory-'));
const output = path.join(dir, 'keys.xdr');
const account = 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF';
const result = execFileSync('node', ['scripts/storage-key-inventory.mjs', account], {
  cwd: path.resolve(new URL('..', import.meta.url).pathname),
  env: { ...process.env, FREEO_KEY_OUTPUT: output, FREEO_KNOWN_POSTS: '3' },
  encoding: 'utf8',
});
const report = JSON.parse(result);
assert.equal(report.counts.Latest, 1);
assert.equal(report.counts.Profile, 1);
assert.equal(report.counts.Following, 1);
assert.equal(report.counts.Handle, 3);
assert.equal(report.counts.Post, 3);
assert.equal(report.total, 9);
const lines = fs.readFileSync(output, 'utf8').trim().split('\n');
assert.equal(new Set(lines.map(line => line.split(' # ')[0])).size, lines.length);
assert.ok(lines.every(line => /^[A-Za-z0-9+/]+=* # /.test(line)));
console.log('storage-key-inventory deterministic tests passed');
