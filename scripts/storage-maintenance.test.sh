#!/usr/bin/env bash
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
LOG="$TMP/stellar.log"
cat > "$TMP/stellar" <<'EOF'
#!/usr/bin/env bash
printf '%s\n' "$*" >> "${FAKE_LOG:?}"
if [[ "$1" == ledger ]]; then
  printf '{"latestLedger":123,"liveUntilLedgerSeq":100}\n'
fi
EOF
chmod +x "$TMP/stellar"
KEYS="$TMP/keys.xdr"
printf '# bounded test batch\nkey-one\nkey-two\n' > "$KEYS"

[[ -x "$ROOT/scripts/storage-maintenance" ]]
bash -n "$ROOT/scripts/storage-maintenance"
bash "$ROOT/scripts/storage-maintenance" --help > "$TMP/help.out" 2>&1
grep -q -- '--max-ttl' "$TMP/help.out"

FAKE_LOG="$LOG" PATH="$TMP:$PATH" bash "$ROOT/scripts/storage-maintenance" plan \
  --contract CTEST --source GTEST --key-xdr "$KEYS" --ledgers 100 --batch-size 2 > "$TMP/plan.out"
grep -q 'contract extend' "$TMP/plan.out"
[[ ! -s "$LOG" ]]

if FAKE_LOG="$LOG" PATH="$TMP:$PATH" bash "$ROOT/scripts/storage-maintenance" plan \
  --contract CTEST --source GTEST --key-xdr "$KEYS" --ledgers 100 --execute >"$TMP/reject.out" 2>&1; then
  echo 'execute unexpectedly succeeded without confirmation' >&2; exit 1
fi
grep -q 'CONFIRM_MAINTENANCE=YES' "$TMP/reject.out"
[[ ! -s "$LOG" ]]

if FAKE_LOG="$LOG" PATH="$TMP:$PATH" bash "$ROOT/scripts/storage-maintenance" plan \
  --contract CTEST --source GTEST --key-xdr "$KEYS" --ledgers 100 --batch-size 1 >"$TMP/batch.out" 2>&1; then
  echo 'batch limit unexpectedly accepted' >&2; exit 1
fi
grep -q 'Batch limit exceeded' "$TMP/batch.out"

if PATH="$TMP:$PATH" bash "$ROOT/scripts/storage-maintenance" plan \
  --contract CTEST --source GTEST --key-xdr "$KEYS" --ledgers 100 --batch-size 0 >"$TMP/invalid.out" 2>&1; then
  echo 'invalid batch size unexpectedly accepted' >&2; exit 1
fi
grep -q 'positive integer' "$TMP/invalid.out"

if PATH="$TMP:$PATH" bash "$ROOT/scripts/storage-maintenance" plan \
  --contract CTEST --source GTEST --key-xdr "$KEYS" --ledgers 3110400 >"$TMP/ttl.out" 2>&1; then
  echo 'maximum TTL was accepted instead of max-minus-one enforcement' >&2; exit 1
fi
grep -q 'less than maximum TTL' "$TMP/ttl.out"

echo 'storage-maintenance deterministic tests passed'
