#!/usr/bin/env bash
# Hace el video entero: .video/rollo-promo-60s.mp4. Con «sin-grabar» usa las grabaciones que ya están.
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p .video
AQUI=scripts/video
todos() { local mal=0; for p in "$@"; do wait "$p" || mal=1; done; return $mal; }

if [ "${1:-}" != sin-grabar ]; then
  for puerto in 5198 5199; do
    if (exec 3<>"/dev/tcp/localhost/$puerto") 2>/dev/null; then echo "El puerto $puerto está ocupado: cierra la app o la API de desarrollo."; exit 1; fi
  done
  # Una base aparte y siempre nueva: no toca las cuentas de ejemplo de .dev.
  rm -f .video/rollo.sqlite*
  ROLLO_BD=$PWD/.video/rollo.sqlite ROLLO_VAPID=$PWD/.video/avisos.pem ROLLO_ORIGENES=http://localhost:5199 PHP_CLI_SERVER_WORKERS=4 php -S localhost:5198 -t servidor/publico >.video/api.log 2>&1 & API=$!
  node node_modules/vite/bin/vite.js --port 5199 --strictPort >.video/app.log 2>&1 & APP=$!
  trap 'kill $API $APP 2>/dev/null || true' EXIT
  sleep 4
  echo 'Grabando la app…'
  node $AQUI/grabar.cjs verso 3 & A=$!; node $AQUI/grabar.cjs animo & B=$!; node $AQUI/grabar.cjs historia & C=$!; node $AQUI/grabar.cjs chat & D=$!
  todos $A $B $C $D
  node $AQUI/grabar.cjs juego 0 4 1 & A=$!; node $AQUI/grabar.cjs juego 4 4 2 & B=$!; node $AQUI/grabar.cjs juego 5 4 1 & C=$!
  todos $A $B $C
fi

echo 'Dibujando y componiendo…'
rm -rf .video/cuadros
P=()
for i in 0 1 2; do node $AQUI/render.cjs trozo $((i * 600)) $((i * 600 + 600)) & P+=($!); done
python3 $AQUI/musica.py & P+=($!)
todos "${P[@]}"
ffmpeg -y -loglevel error -framerate 30 -i .video/cuadros/%05d.jpg -i .video/musica.wav -t 60 \
  -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -vf scale=in_range=full:out_range=tv:out_color_matrix=bt709 \
  -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -movflags +faststart .video/rollo-promo-60s.mp4
echo 'Listo: .video/rollo-promo-60s.mp4'
