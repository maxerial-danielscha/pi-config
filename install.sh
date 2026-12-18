#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
agent_dir="${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}"
node_bin="${XDG_DATA_HOME:-$HOME/.local/share}/pi-node/current/bin"

# Let the official installer find a standalone runtime or a legacy Pi from this repo.
[[ ! -x "$node_bin/node" ]] || export PATH="$node_bin:$PATH"
[[ ! -x "$HOME/.local/bin/pi" ]] || export PATH="$PATH:$HOME/.local/bin"
installer="$(mktemp)"
trap 'rm -f -- "$installer"' EXIT
curl -fsSL https://pi.dev/install.sh -o "$installer"
sh "$installer"

# Use the managed launcher directly. Do not fall back to an old npm shim on PATH.
pi="$agent_dir/bin/pi"
if [[ ! -x "$pi" || ! -f "$agent_dir/install/managed-install.json" ]]; then
  echo 'Managed Pi was not found. Run the installer again and accept the install or migration.' >&2
  exit 1
fi
[[ ! -x "$node_bin/node" ]] || export PATH="$node_bin:$PATH"
"$pi" --version
"$pi" install npm:pi-subagents@0.90.0
"$pi" install npm:pi-web-access@0.48.0
"$pi" install npm:@probabl/pi-ask-user-question@0.2.2
"$pi" install npm:@pi-plugins/fast-mode@0.2.1
"$pi" install npm:pi-lens
npm install --global --prefix "$HOME/.local" hunkdiff
npx --yes skills add modem-dev/hunk -g --skill hunk-review -a pi --yes
node "$script_dir/pi-config/apply.mjs"

printf 'Run pi, then /login in this Linux environment to select a provider.\n'
