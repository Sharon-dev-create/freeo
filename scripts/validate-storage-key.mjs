#!/usr/bin/env node
import { xdr } from '../frontend/node_modules/@stellar/stellar-sdk/lib/index.js';

const encoded = process.argv[2];
if (!encoded || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) process.exit(2);
try {
  const value = xdr.ScVal.fromXDR(encoded, 'base64');
  if (value.switch().name !== 'scvVec' || !value.vec()?.length) process.exit(3);
} catch { process.exit(4); }
