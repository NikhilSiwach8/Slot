#!/bin/bash
# Installs dependencies for the vendored repos, the math SDK venv and the frontend in Claude Code cloud sessions.
set -euo pipefail

if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}"
ROOT="$PWD"

# --- Global tools (only what is missing) ---------------------------------

# Submodules
if [ ! -f vendor/ts-client/package.json ] || [ ! -f vendor/slot-engine/package.json ] || [ ! -f vendor/math-sdk/setup.py ]; then
  git submodule update --init --recursive
fi

# slot-engine requires Node >= 23.8; install Node 24 LTS beside the system Node
NODE24=/opt/node24
if [ ! -x "$NODE24/bin/node" ]; then
  tmp="$(mktemp -d)"
  base=https://nodejs.org/dist/latest-v24.x
  tarball="$(curl -fsSL "$base/SHASUMS256.txt" | grep -o 'node-v[0-9.]*-linux-x64.tar.xz' | head -1)"
  curl -fsSL -o "$tmp/$tarball" "$base/$tarball"
  (cd "$tmp" && curl -fsSL "$base/SHASUMS256.txt" | grep " $tarball\$" | sha256sum -c --status -)
  mkdir -p "$NODE24"
  tar -xJf "$tmp/$tarball" -C "$NODE24" --strip-components=1
  rm -rf "$tmp"
fi

# pnpm pinned by slot-engine's packageManager field
PNPM_VERSION="$(sed -n 's/.*"packageManager": *"pnpm@\([^"]*\)".*/\1/p' vendor/slot-engine/package.json)"
if [ "$("$NODE24/bin/pnpm" -v 2>/dev/null || true)" != "$PNPM_VERSION" ]; then
  "$NODE24/bin/npm" install -g "pnpm@$PNPM_VERSION" >/dev/null
fi

# yarn (classic) for ts-client
if ! command -v yarn >/dev/null; then
  corepack enable
fi

export TURBO_TELEMETRY_DISABLED=1

# --- vendor/ts-client ------------------------------------------------------
cd "$ROOT/vendor/ts-client"
hashes=node_modules/.session-start.sha256
if ! sha256sum --check --status "$hashes" 2>/dev/null; then
  rm -f "$hashes"
  yarn install --frozen-lockfile --non-interactive
  yarn build
  sha256sum "$ROOT/.claude/hooks/session-start.sh" package.json yarn.lock > "$hashes" || rm -f "$hashes"
fi

# --- vendor/slot-engine ----------------------------------------------------
cd "$ROOT/vendor/slot-engine"
hashes=node_modules/.session-start.sha256
if ! sha256sum --check --status "$hashes" 2>/dev/null; then
  rm -f "$hashes"
  # Upstream lockfile is out of sync with an example package, so a frozen install fails
  PATH="$NODE24/bin:$PATH" pnpm install --no-frozen-lockfile
  PATH="$NODE24/bin:$PATH" pnpm build
  # Keep the submodule clean: undo the lockfile rewrite
  git checkout -q -- pnpm-lock.yaml
  manifests="$(find . -name package.json -not -path '*/node_modules/*' | sort)"
  # shellcheck disable=SC2086
  sha256sum "$ROOT/.claude/hooks/session-start.sh" pnpm-lock.yaml pnpm-workspace.yaml $manifests > "$hashes" || rm -f "$hashes"
fi

# --- vendor/math-sdk (Stake Engine Math SDK) + WINTERLIGHTS math -------------
cd "$ROOT/vendor/math-sdk"
# The game lives in math/winterlights; the SDK expects it under games/.
if [ ! -e games/winterlights ]; then
  ln -s ../../../math/winterlights games/winterlights
fi
hashes=env/.session-start.sha256
if ! sha256sum --check --status "$hashes" 2>/dev/null; then
  rm -f "$hashes"
  python3 -m venv env
  # The first requirements line installs the SDK itself from git; install it editable from this checkout instead.
  grep -v '^-e git+' requirements.txt > env/requirements.local.txt
  env/bin/pip install -q -r env/requirements.local.txt pytest
  env/bin/pip install -q -e .
  sha256sum "$ROOT/.claude/hooks/session-start.sh" requirements.txt > "$hashes" || rm -f "$hashes"
fi

# --- frontend --------------------------------------------------------------
cd "$ROOT/frontend"
hashes=node_modules/.session-start.sha256
if ! sha256sum --check --status "$hashes" 2>/dev/null; then
  rm -f "$hashes"
  PATH="$NODE24/bin:$PATH" npm ci --no-audit --no-fund
  sha256sum "$ROOT/.claude/hooks/session-start.sh" package.json package-lock.json > "$hashes" || rm -f "$hashes"
fi

# --- Every session ---------------------------------------------------------
if [ -n "${CLAUDE_ENV_FILE:-}" ]; then
  echo "export PATH=\"$NODE24/bin:\$PATH\"" >> "$CLAUDE_ENV_FILE"
  echo 'export TURBO_TELEMETRY_DISABLED=1' >> "$CLAUDE_ENV_FILE"
fi
