#!/bin/bash
# Draait alle tests. Nodig: node en Playwright met Chromium (require('playwright') moet werken).
cd "$(dirname "$0")"
fout=0
for t in t-*.js e2e-*.js; do
  uit=$(timeout 120 node "$t" 2>&1); code=$?
  if [ $code = 0 ] && [ "$(echo "$uit" | tail -1)" = "alles goed" ]; then echo "goed   $t ($(echo "$uit" | grep -c '^OK') controles)"
  else echo "FOUT   $t"; echo "$uit" | grep -v '^OK' | head -20 | sed 's/^/         /'; fout=$((fout+1)); fi
done
echo; [ $fout = 0 ] && echo "Alle tests goed." || echo "$fout test(s) fout."
[ $fout = 0 ]
