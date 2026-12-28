#!/bin/bash
# Brevo da de baja las claves con 90 días sin uso. Esta consulta la mantiene viva; no envía nada.
# Corre cada lunes desde /etc/cron.d/rollo-brevo.
printf 'header = "api-key: %s"\n' "$(cat /home/rollo/datos/brevo.clave)" |
  curl -s -o /dev/null -w "%{http_code}\n" -K - "https://api.brevo.com/v3/smtp/statistics/aggregatedReport?days=1"
