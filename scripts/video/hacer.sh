#!/usr/bin/env bash
# Hace un video entero: .video/<video>.mp4. Con «sin-grabar» usa las grabaciones que ya están.
#   scripts/video/hacer.sh promo | amigos | rulo | pases | sigue | manda | camino | llegas | dos [sin-grabar]
set -euo pipefail
cd "$(dirname "$0")/../.."
AQUI=scripts/video
VIDEO=${1:-}
[ -f "$AQUI/$VIDEO.html" ] && [ -n "$VIDEO" ] || { echo 'Di cuál: promo, amigos, rulo, pases, sigue, manda, camino, llegas o dos'; exit 1; }
mkdir -p .video
todos() { local mal=0; for p in "$@"; do wait "$p" || mal=1; done; return $mal; }

if [ "${2:-}" != sin-grabar ]; then
  source $AQUI/servidores.sh
  echo 'Grabando la app…'
  if [ "$VIDEO" = amigos ]; then node $AQUI/grabar.cjs amigos
  elif [ "$VIDEO" = rulo ]; then
    node $AQUI/grabar.cjs rulo & A=$!; node $AQUI/grabar.cjs juego 4 4 2 & B=$!
    todos $A $B
  elif [ "$VIDEO" = pases ]; then
    export PANTALLA=llena
    node $AQUI/grabar.cjs pases & A=$!; node $AQUI/grabar.cjs juego 0 4 1 & B=$!
    todos $A $B
  elif [ "$VIDEO" = sigue ] || [ "$VIDEO" = manda ] || [ "$VIDEO" = camino ] || [ "$VIDEO" = llegas ] || [ "$VIDEO" = dos ]; then SEMILLA=$([ "$VIDEO" = llegas ] && echo 3 || echo 2) PANTALLA=llena node $AQUI/grabar.cjs $VIDEO
  else
  node $AQUI/grabar.cjs verso 3 & A=$!; node $AQUI/grabar.cjs animo & B=$!; node $AQUI/grabar.cjs historia & C=$!; node $AQUI/grabar.cjs chat & D=$!
  todos $A $B $C $D
  node $AQUI/grabar.cjs juego 0 4 1 & A=$!; node $AQUI/grabar.cjs juego 4 4 2 & B=$!; node $AQUI/grabar.cjs juego 5 4 1 & C=$!
  todos $A $B $C
  fi
fi

echo 'Dibujando y componiendo…'
rm -rf .video/cuadros-$VIDEO
# La música va primero: en rulo, de ella salen los tiempos y la boca (.video/rulo.json).
python3 $AQUI/$VIDEO.py
DURA=60; [ ! -f $AQUI/$VIDEO.json ] || DURA=$(python3 -c "import json;print(json.load(open('.video/$VIDEO.json'))['total'])")
N=$(python3 -c "print(round($DURA*30/3+.49))")
P=()
for i in 0 1 2; do node $AQUI/render.cjs $VIDEO trozo $((i * N)) $((i * N + N)) & P+=($!); done
todos "${P[@]}"
ffmpeg -y -loglevel error -framerate 30 -i .video/cuadros-$VIDEO/%05d.jpg -i .video/$VIDEO.wav -t $DURA \
  -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -vf scale=in_range=full:out_range=tv:out_color_matrix=bt709 \
  -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -movflags +faststart .video/$VIDEO.mp4
echo "Listo: .video/$VIDEO.mp4"
