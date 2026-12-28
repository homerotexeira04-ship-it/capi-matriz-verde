#!/usr/bin/env bash
# Sube un cambio a la página, pero solo si pasa las pruebas:  bash tools/publicar.sh "qué cambió"
# 1) lo manda a la rama «prueba»  2) espera las pruebas de GitHub  3) si dieron bien, lo pasa a «main», que es la página
set -e; cd "$(dirname "$0")/../.."; R=$(git remote get-url origin | sed -E 's#.*[:/]([^/]+/[^/]+)$#\1#; s#\.git$##')
git add -A; git diff --cached --quiet || git commit -qm "$1"; S=$(git rev-parse HEAD); git push -qf origin HEAD:prueba; echo "En prueba: ${S:0:7}"
for i in $(seq 60); do ID=$(gh -R "$R" run list --branch prueba --commit "$S" --workflow pruebas.yml --limit 1 --json databaseId --jq '.[0].databaseId'); [ -n "$ID" ] && break; sleep 5; done
[ -n "$ID" ] || { echo "Las pruebas no arrancaron: no se publica."; exit 1; }
while E=$(gh -R "$R" run view "$ID" --json status,conclusion --jq '.status+" "+(.conclusion//"")'); [[ $E != completed* ]]; do sleep 15; done
[ "$E" = "completed success" ] || { echo "Fallaron las pruebas: la página queda como estaba. Detalle: gh run view $ID --log-failed"; exit 1; }
git push -q origin HEAD:main; echo "Pasó las pruebas y ya está en la página: ${S:0:7}"
