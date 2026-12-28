#!/bin/bash
# Sube la API al droplet. La base vive en /home/rollo/datos, fuera de lo que se sube.
set -euo pipefail
cd "$(dirname "$0")"
S=root@159.89.93.61
D=/home/rollo/htdocs/rollo.159-89-93-61.sslip.io
php -l publico/index.php >/dev/null
scp -q publico/index.php "$S:$D/index.php"
scp -q clave.php denuncias.php "$S:/home/rollo/"
ssh "$S" "chown rollo:rollo $D/index.php /home/rollo/*.php && chmod 640 $D/index.php /home/rollo/*.php && echo '50 5 * * * rollo php /home/rollo/denuncias.php limpiar' > /etc/cron.d/rollo-denuncias"
curl -s -o /dev/null -w 'API: %{http_code} (405 es lo esperado)\n' https://api.rollobiblia.com/
