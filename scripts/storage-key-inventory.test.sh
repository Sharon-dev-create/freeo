#!/usr/bin/env bash
set -euo pipefail
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
account=GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF
FREEO_KEY_OUTPUT="$tmp" FREEO_KNOWN_POSTS=3 node scripts/storage-key-inventory.mjs "$account" > "$tmp.report"
grep -q '"Latest": 1' "$tmp.report"
grep -q '"Profile": 1' "$tmp.report"
grep -q '"Following": 1' "$tmp.report"
grep -q '"Handle": 3' "$tmp.report"
grep -q '"Post": 3' "$tmp.report"
[[ $(wc -l < "$tmp") -eq 9 ]]
[[ $(cut -d' ' -f1 "$tmp" | sort -u | wc -l) -eq 9 ]]
KEY_FILE="$tmp" node --input-type=module <<'NODE'
import fs from 'node:fs';
import { xdr } from './frontend/node_modules/@stellar/stellar-sdk/lib/index.js';
const lines = fs.readFileSync(process.env.KEY_FILE, 'utf8').trim().split('\n');
const decoded = lines.map(line => xdr.ScVal.fromXDR(line.split(' # ')[0], 'base64'));
if (!decoded.every(value => value.switch().name === 'scvVec')) throw new Error('inventory contains non-ScVal XDR');
const names = decoded.map(value => value.vec()[0].sym().toString());
for (const expected of ['Latest', 'Profile', 'Following', 'Handle', 'Post']) {
  if (!names.includes(expected)) throw new Error(`missing ${expected}`);
}
if (decoded.find(value => value.vec()[0].sym().toString() === 'Post').vec()[1].u64().toString() !== '1') {
  throw new Error('Post(1) did not decode as u64');
}
if (decoded.find(value => value.vec()[0].sym().toString() === 'Handle').vec()[1].str().toString() !== 'alice') {
  throw new Error('Handle(alice) did not decode as string');
}
NODE
echo 'storage-key-inventory deterministic tests passed'
