#!/bin/bash
# Saca los videos cortos para redes de diseno/promos/8-video-60s.mp4: un tramo y el cierre, que lleva el crédito
# de la Nueva Biblia Viva. Los cortes caen en los cambios de escena del guion (promo.html).
set -euo pipefail
cd "$(dirname "$0")/../.."
corto() { # nombre desde hasta
  local n=$(( $3 - $2 ))
  ffmpeg -y -loglevel error -i diseno/promos/8-video-60s.mp4 -filter_complex \
    "[0:v]trim=$2:$3,setpts=PTS-STARTPTS[a];[0:v]trim=52:60,setpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=1[v];
     [0:a]atrim=$2:$3,asetpts=PTS-STARTPTS,afade=in:d=0.05,afade=out:st=$(( n - 1 )).9:d=0.1[c];[0:a]atrim=52:60,asetpts=PTS-STARTPTS,afade=in:d=0.05[d];[c][d]concat=n=2:v=0:a=1[s]" \
    -map '[v]' -map '[s]' -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
    -c:a aac -b:a 160k -movflags +faststart "diseno/redes/$1.mp4"
}
corto 02-mismo-dedo 0 20
corto 04-como-llegas 20 32
corto 07-mandale-un-pasaje 32 40
