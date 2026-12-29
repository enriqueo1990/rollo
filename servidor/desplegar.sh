#!/bin/bash
# Sube la API al droplet. La base vive en /home/rollo/datos, fuera de lo que se sube.
set -euo pipefail
cd "$(dirname "$0")"
S=root@159.89.93.61
D=/home/rollo/htdocs/rollo.159-89-93-61.sslip.io
php -l publico/index.php >/dev/null
php -l publico/biblia.php >/dev/null
scp -q publico/index.php publico/biblia.php "$S:$D/"
scp -q clave.php diario.php denuncias.php "$S:/home/rollo/"
ssh "$S" "chown rollo:rollo $D/index.php $D/biblia.php /home/rollo/clave.php /home/rollo/diario.php /home/rollo/denuncias.php && chmod 640 $D/index.php $D/biblia.php /home/rollo/clave.php /home/rollo/diario.php /home/rollo/denuncias.php && echo '*/10 * * * * rollo php8.5 /home/rollo/diario.php >> /home/rollo/logs/diario.log 2>&1' > /etc/cron.d/rollo-diario && chmod 644 /etc/cron.d/rollo-diario" # con permiso de grupo, cron la ignora sin avisar
curl -s -o /dev/null -w 'API: %{http_code} (405 es lo esperado)\n' https://api.rollobiblia.com/
