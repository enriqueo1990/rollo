# Lo usan hacer.sh y quien quiera grabar un clip suelto: la app y la API en una base aparte, siempre nueva.
# No toca las cuentas de ejemplo de .dev. Se corre desde la raíz con: source scripts/video/servidores.sh
mkdir -p .video
for puerto in 5198 5199; do
  if (exec 3<>"/dev/tcp/localhost/$puerto") 2>/dev/null; then echo "El puerto $puerto está ocupado: cierra la app o la API de desarrollo."; exit 1; fi
done
rm -f .video/rollo.sqlite*
ROLLO_BD=$PWD/.video/rollo.sqlite ROLLO_VAPID=$PWD/.video/avisos.pem ROLLO_ORIGENES=http://localhost:5199 PHP_CLI_SERVER_WORKERS=4 php -S localhost:5198 -t servidor/publico >.video/api.log 2>&1 & API=$!
node node_modules/vite/bin/vite.js --port 5199 --strictPort >.video/app.log 2>&1 & APP=$!
trap 'kill $API $APP 2>/dev/null || true' EXIT
sleep 4
