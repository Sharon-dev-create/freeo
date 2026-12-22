# Test and Build Results

Executed on 2026-12-22:

| Command | Result |
|---|---|
| `cargo fmt --all -- --check` | exit 0 |
| `cargo check --workspace --locked` | exit 0 |
| `cargo clippy --workspace --all-targets --locked -- -D warnings` | exit 0 |
| `cargo test --workspace --locked` | exit 0; 6 passed, 0 failed |
| `cargo build --release --target wasm32v1-none -p freeo-social` | exit 0 |
| `pnpm --dir frontend exec tsc --noEmit` | exit 0 |
| `pnpm --dir frontend exec eslint .` | exit 0 |
| `pnpm --dir frontend exec vitest run` | exit 0; 8 files, 25 tests |
| `pnpm --dir frontend build` | exit 0; 15 routes |
| `git diff --check` | exit 0 |

External RPC/browser/deployment verification was not performed in this audit. The prior dependency record says production audit was clean and three moderate dev-only advisories remained, but a fresh registry audit was not rerun here.
