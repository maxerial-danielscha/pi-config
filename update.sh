#!/usr/bin/env bash
set -euo pipefail

repo="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
git -C "$repo" pull --ff-only
exec bash "$repo/install.sh"
