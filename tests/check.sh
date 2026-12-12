#!/usr/bin/env bash
set -euo pipefail
mkdir -p work
echo "0e5665b9fd76839e14a56a65dd10c78f43a8d556f51b48a66f67781419d04c2d  site/puter-2.6.5.js" | sha256sum --check
for script in site/*.js tests/*.cjs; do node --check "$script"; done
PYTHONPATH=. python3 tests/installer.py
PYTHONPATH=. python3 tests/pages.py
cmp LICENSE site/LICENSE.txt
cmp docs/PUTER-LICENSE site/PUTER-LICENSE.txt
python3 tests/corpus.py
python3 -m http.server 8758 -b 127.0.0.1 -d site >work/server.log 2>&1 &
server=$!
trap 'kill "$server"' EXIT
curl -fsS --retry 5 --retry-connrefused http://127.0.0.1:8758/ -o /dev/null
kill -0 "$server"
node tests/ui.cjs
node tests/idle.cjs
node tests/recovery.cjs
node tests/kit.cjs
node tests/launch.cjs
node tests/cloud.cjs
node tests/connection.cjs
node tests/bench.cjs
