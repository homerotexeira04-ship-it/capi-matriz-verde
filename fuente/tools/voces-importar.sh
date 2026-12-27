#!/bin/bash
# Mete en el juego los audios que salen del generador de voces.
# Uso: tools/voces-importar.sh voces-capi.zip
# El generador ya entrega los MP3 finales (lista.js y hechas.json las rehace build.mjs). Si el zip trae WAV viejos,
# cada uno se recorta (silencios del principio y del final), se empareja el volumen y se pasa a MP3 mono liviano.
set -e
zip="$1"; [ -f "$zip" ] || { echo "falta el zip"; exit 1; }
tmp=$(mktemp -d); unzip -q -o "$zip" -d "$tmp"
mkdir -p voces/audio
n=0; for m in "$tmp"/voces/*.mp3; do [ -f "$m" ] || continue; id=$(basename "$m" .mp3); [[ "$id" =~ ^[a-z0-9]+-[a-z0-9]+$ ]] || continue; cp "$m" voces/audio/; n=$((n+1)); done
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
echo "$n audios importados. Total en el juego: $(ls voces/audio/*.mp3 | wc -l)"
