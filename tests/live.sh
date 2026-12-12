#!/usr/bin/env bash
set -euo pipefail
for delay in 2 4 8 16 32 64; do
  ok=true
  for file in site/build.txt site/*; do
    if ! curl -fsSL --max-time 20 "${URL%/}/${file#site/}?build=$BUNDLE-$delay" | cmp "$file" -; then
      ok=false
      break
    fi
  done
  if "$ok"; then
    cat site/build.txt
    exit 0
  fi
  sleep "$delay"
done
echo "Published files differ from this build" >&2
exit 1
