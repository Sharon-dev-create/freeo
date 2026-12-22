#!/usr/bin/env node

/* Generate exact Soroban contract-data LedgerKey XDR from the Rust Key enum.
 * This file intentionally mirrors contracts/social/src/lib.rs: enum Key.
 * It never signs, submits, or mutates a transaction.
 */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { Address, StrKey, xdr } from '../frontend/node_modules/@stellar/stellar-sdk/lib/index.js';

const CONTRACT = process.env.FREEO_CONTRACT_ID ?? 'CC7ZWGMEIVAZMSHPIKA6SV7PMSDBTCDVDYE7NXBHEOJYEPJ6CXDW7X3P';
const output = process.env.FREEO_KEY_OUTPUT ?? 'freeo-persistent-keys.xdr';
const accounts = process.argv.slice(2);

function address(value) {
  return new Address(value).toScVal();
}

function vec(...values) { return xdr.ScVal.scvVec(values); }
function keyScVal(kind, value) {
  if (kind === 'Latest') return vec(xdr.ScVal.scvSymbol('Latest'));
  if (kind === 'Profile' || kind === 'Following') return vec(xdr.ScVal.scvSymbol(kind), address(value));
  if (kind === 'Handle') return vec(xdr.ScVal.scvSymbol(kind), xdr.ScVal.scvString(value));
  if (kind === 'Post') return vec(xdr.ScVal.scvSymbol(kind), xdr.ScVal.scvU64(xdr.Uint64.fromString(String(value))));
  if (kind === 'Like') return vec(xdr.ScVal.scvSymbol(kind), address(value[0]), xdr.ScVal.scvU64(xdr.Uint64.fromString(String(value[1]))));
  throw new Error(`unsupported Rust Key variant: ${kind}`);
}

function ledgerKey(scVal) {
  return xdr.LedgerKey.contractData(new xdr.LedgerKeyContractData({
    contract: StrKey.decodeContract(CONTRACT),
    key: scVal,
    durability: xdr.ContractDataDurability.persistent(),
  })).toXDR('base64');
}

function aliasAddress(alias) {
  if (/^G[A-Z2-7]{55}$/.test(alias)) return alias;
  return execFileSync('stellar', ['keys', 'address', alias], { encoding: 'utf8' }).trim();
}

const rows = new Map();
function add(category, value, label) {
  const account = category === 'Profile' || category === 'Following' || category === 'Like' ? value : undefined;
  const xdrKey = ledgerKey(keyScVal(category, value));
  rows.set(xdrKey, { category, label, xdr: xdrKey });
}

add('Latest', undefined, 'Latest');
const resolved = accounts.map(aliasAddress);
for (const raw of resolved) {
  add('Profile', raw, `Profile(${raw})`);
  add('Following', raw, `Following(${raw})`);
}
for (const handle of ['alice', 'bob', 'topgee']) add('Handle', handle, `Handle(${handle})`);
for (let id = 1; id <= Number(process.env.FREEO_KNOWN_POSTS ?? 3); id += 1) add('Post', id, `Post(${id})`);

const lines = [...rows.values()].map(row => `${row.xdr} # ${row.category} ${row.label}`);
fs.writeFileSync(output, `${lines.join('\n')}\n`, { mode: 0o600 });
const counts = {};
for (const row of rows.values()) counts[row.category] = (counts[row.category] ?? 0) + 1;
console.log(JSON.stringify({ output, contract: CONTRACT, accounts: resolved, counts, total: rows.size, coverage: 'Known accounts, handles, post IDs 1..FREEO_KNOWN_POSTS, Latest. Likes require explicit owner/post pairs and are not guessed.' }, null, 2));
