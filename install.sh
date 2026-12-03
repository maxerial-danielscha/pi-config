#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
prefix="$HOME/.local"

command -v node >/dev/null || { echo 'Install Node.js >=22.19 before running this script.' >&2; exit 1; }
node -e 'const [major, minor] = process.versions.node.split(".").map(Number); if (major < 22 || (major === 22 && minor < 19)) { console.error("Node.js >=22.19 required"); process.exit(1); }'
command -v npm >/dev/null || { echo 'npm is required.' >&2; exit 1; }

pi="$prefix/bin/pi"
if [[ ! -x "$pi" ]] || [[ "$("$pi" --version 2>/dev/null)" != "1.7.0" ]]; then
  npm install --global --prefix "$prefix" --ignore-scripts @earendil-works/pi-coding-agent@1.7.0
fi
"$pi" install npm:pi-subagents@0.90.0
"$pi" install npm:pi-web-access@0.48.0
"$pi" install npm:@probabl/pi-ask-user-question@0.2.2
node "$script_dir/pi-config/apply.mjs"

# Make a user-prefix npm install available in later login shells, including SSH.
if ! grep -Fq '# pi-harness path' "$HOME/.profile" 2>/dev/null; then
  printf '\n# pi-harness path\nexport PATH="$HOME/.local/bin:$PATH"\n' >> "$HOME/.profile"
fi
export PATH="$prefix/bin:$PATH"
"$pi" --version
printf 'Run pi, then /login in this Linux environment to select a provider.\n'
