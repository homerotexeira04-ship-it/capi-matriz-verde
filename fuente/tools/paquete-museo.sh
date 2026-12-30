#!/usr/bin/env bash
# Arma el paquete sin internet para la pantalla del museo:  bash tools/paquete-museo.sh <LEEME.txt> <salida.zip>
# Si la salida no termina en .zip, deja la carpeta sin comprimir. El LEEME lleva datos solo para el personal: no se guarda en el repositorio, se pasa aparte.
set -e; L=$(realpath "$1"); O=$(realpath -m "$2"); cd "$(dirname "$0")/.."; T=$(mktemp -d); D="$T/CapiMuseo"; mkdir -p "$D/juego"
W=web; [ -f $W/game.js ] || W=..; cp $W/kiosco.html $W/game.js $W/LICENCIAS.txt $W/LICENSE.txt "$D/juego/"; cp -r $W/voces "$D/juego/voces"; rm -f "$D/juego/voces/"{generador*,lame*,guion*,reparto*,dinamicas*}
# PIN propio del museo (opcional): PIN_MUSEO=1234 bash tools/paquete-museo.sh …  Va solo la huella, y solo en este paquete
if [[ "$PIN_MUSEO" =~ ^[0-9]{4}$ ]]; then H=$(node --input-type=module -e "import { vozId } from '$PWD/src/vozid.js'; console.log(vozId('k', '$PIN_MUSEO'))"); sed -i "s/window.CAPI_KIOSCO={/window.CAPI_KIOSCO={pin:'$H',/" "$D/juego/kiosco.html"; grep -q "pin:'$H'" "$D/juego/kiosco.html"; fi
b() { sed 's/\r$//; s/$/\r/' "$1" > "$D/$2"; }
b museo/abrir.bat "Abrir Capi.bat"; b museo/ventana.bat "Probar en ventana.bat"; b museo/arranque.bat "Arrancar solo al prender.bat"; b museo/sin-arranque.bat "Dejar de arrancar solo.bat"
{ printf '\xEF\xBB\xBF'; sed "s/@FECHA@/$(TZ=America/Montevideo date +%d\\/%m\\/%Y)/; s/@VOCES@/$(ls $W/voces/*.mp3 | wc -l)/; s/\r$//; s/$/\r/" "$L"; } > "$D/LEEME.txt"
if [[ $O == *.zip ]]; then rm -f "$O"; (cd "$T" && zip -qr "$O" CapiMuseo); else mkdir -p "$O"; cp -r "$D/." "$O/"; fi; rm -rf "$T"; ls -la "$O"
