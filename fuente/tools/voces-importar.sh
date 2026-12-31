#!/bin/bash
# Mete en el juego los audios que salen del generador de voces.
# Uso: tools/voces-importar.sh voces-capi.zip
# El generador ya entrega los MP3 finales (lista.js y hechas.json las rehace build.mjs). Si el zip trae WAV viejos,
# cada uno se recorta (silencios del principio y del final), se empareja el volumen y se pasa a MP3 mono liviano.
set -e
zip="$1"; [ -f "$zip" ] || { echo "falta el zip"; exit 1; }
tmp=$(mktemp -d); unzip -q -o "$zip" -d "$tmp"
mkdir -p voces/audio
# frases que cambiaron solo de ortografía (sólo/solo, comillas): la grabación vale igual y se guarda con el nombre nuevo
alias() { local v; v=$(sed -n "s/^ *\"$1\": *\"\([^\"]*\)\".*/\1/p" tools/voces-alias.json 2>/dev/null); echo "${v:-$1}"; }
# pausas de más de un segundo adentro de una frase: se dejan en medio segundo
recorta() { local s; s=$(ffmpeg -nostdin -hide_banner -i "$1" -af silencedetect=n=-42dB:d=1.0 -f null - 2>&1 | grep -c silence_end) || true; [ "$s" -gt 0 ] || return 0
  ffmpeg -nostdin -hide_banner -loglevel error -y -i "$1" -af "silenceremove=stop_periods=-1:stop_duration=0.45:stop_threshold=-42dB:stop_silence=0.25" -ac 1 -c:a libmp3lame -b:a 48k "$1.tmp.mp3" && mv "$1.tmp.mp3" "$1"; echo "  pausa larga recortada: $(basename "$1")"; }
antes=$(mktemp); ls voces/audio | sort > "$antes"
n=0; for m in "$tmp"/voces/*.mp3; do [ -f "$m" ] || continue; id=$(basename "$m" .mp3); [[ "$id" =~ ^[a-z0-9]+-[a-z0-9]+$ ]] || continue; al=$(alias "$id"); grep -q "\"$al\"" voces/guion.json || continue; cp "$m" "voces/audio/$al.mp3"; recorta "voces/audio/$al.mp3"; n=$((n+1)); done
for w in "$tmp"/voces/*.wav; do
  [ -f "$w" ] || continue; id=$(basename "$w" .wav)
  [[ "$id" =~ ^[a-z0-9]+-[a-z0-9]+$ ]] || { echo "nombre raro, lo salteo: $id"; continue; }
  # dos pasos: recortar silencios y después emparejar volumen (juntos en un solo filtro ffmpeg se traba)
  ffmpeg -nostdin -hide_banner -loglevel error -y -i "$w" \
    -af "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.15,areverse" \
    -ac 1 "$tmp/recorte.wav"
  ffmpeg -nostdin -hide_banner -loglevel error -y -i "$tmp/recorte.wav" -af "loudnorm=I=-16:TP=-1.5:LRA=11,aresample=24000" \
    -ac 1 -c:a libmp3lame -b:a 48k "voces/audio/$id.tmp.mp3" && mv "voces/audio/$id.tmp.mp3" "voces/audio/$id.mp3"
  n=$((n+1))
done
[ -f "$tmp/voces/reparto-usado.json" ] && cp "$tmp/voces/reparto-usado.json" voces/reparto-usado.json
rm -rf "$tmp"
# lo nuevo, con su ritmo: entre 10 y 23 letras por segundo es lo normal; lo demás hay que escucharlo
ls voces/audio | sort | comm -13 "$antes" - | while read -r f; do id=${f%.mp3}; d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "voces/audio/$f")
  node -e 'const l=JSON.parse(require("fs").readFileSync("voces/guion.json","utf8")).find(x=>x.id===process.argv[1]),d=+process.argv[2],r=l.text.length/d;console.log((r<10||r>23?"  REVISAR ":"  ")+l.id.padEnd(26)+d.toFixed(1)+" s  "+r.toFixed(1)+" letras/s  "+l.text.slice(0,50))' "$id" "$d"; done; rm -f "$antes"
echo "$n audios importados. Total en el juego: $(ls voces/audio/*.mp3 | wc -l)"
