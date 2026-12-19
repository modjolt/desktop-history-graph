#!/usr/bin/env bash
# Unpacks the download for this machine and starts it on a small repository with three merged branches.
# The mod's whole-app check then opens History and checks the graph against git, and that the setting turns it off and on.
set -euo pipefail
dist=$(cd "$1" && pwd)
here=$(cd "$(dirname "$0")/.." && pwd)
work=$(mktemp -d)
case "$(uname -s)" in
  Darwin) ditto -x -k "$dist"/*.zip "$work"
          exe=$(find "$work" -path '*.app/Contents/MacOS/*' -type f | head -1) ;;
  *)      python -m zipfile -e "$dist"/desktop-history-graph-windows-x64.zip "$work"  # Windows runners have no unzip
          exe=$(find "$work" -name 'DesktopHistoryGraph.exe' -type f | head -1) ;;
esac
[ -n "$exe" ] || { echo "no app in the download"; exit 1; }
node_work=$work
case "$(uname -s)" in Darwin|Linux) ;; *) exe=$(cygpath -m "$exe"); node_work=$(cygpath -m "$work") ;; esac  # paths Node reads
echo "app: $exe"
# Playwright drives the app; the version GitHub Desktop 4.0.1 itself uses
(cd "$work" && echo '{"private":true}' > package.json && npm install --no-audit --no-fund --silent @playwright/test@1.58.2)
for mode in graph setting stock; do
  DESKTOP_APP_EXE="$exe" MODJOLT_APP_DIR="$node_work" node "$here/history-graph/checks/history-graph.mjs" $mode
done
echo OK
