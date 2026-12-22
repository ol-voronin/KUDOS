#!/bin/bash
# Checks that must pass before a PR — the same steps as the `verify` job in .github/workflows/ci.yml
# (CI runs this script): contracts build, prisma generate, typecheck (incl. check-imports,
# check-prisma-usage, check-tailwind-classes), all vitest suites, and the storefront build
# (catches prerender errors that typecheck misses; Telegram edits automerge on green CI).
# Installs deps only when node_modules is missing. Needs no database and no secrets.
# Left out: `pnpm -r lint` (no ESLint config in the repo, it fails before linting anything),
# DB migrations against Neon and anything that needs real env (see DEPLOY.md).
set -u
cd "$(dirname "$0")/.." || exit 1

if command -v pnpm >/dev/null 2>&1; then PNPM=(pnpm); else PNPM=(corepack pnpm); fi

failed=()
run() {
  local name="$1"; shift
  echo "== $name"
  if ! "$@"; then failed+=("$name"); fi
}

if [ ! -d node_modules ]; then
  echo "== pnpm install"
  "${PNPM[@]}" install --frozen-lockfile || { echo "FAILED: pnpm install"; exit 1; }
fi

run "build:contracts"      "${PNPM[@]}" run build:contracts
run "prisma generate"      "${PNPM[@]}" --filter @dt/api prisma generate
run "typecheck"            "${PNPM[@]}" run typecheck
run "tests"                "${PNPM[@]}" -r test
run "web build"            "${PNPM[@]}" --filter @dt/web build

if [ ${#failed[@]} -gt 0 ]; then
  echo; echo "FAILED:"; printf ' - %s\n' "${failed[@]}"; exit 1
fi
echo; echo "All checks passed"
