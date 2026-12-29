<?php
// Manda el pasaje de hoy a quien lo pidió, a su hora. Corre cada diez minutos (/etc/cron.d/rollo-diario).
// Cuál es el pasaje lo sabe la app: aquí solo se decide cuándo.
if (PHP_SAPI !== 'cli') exit;
const SOLO_FUNCIONES = true;
require getenv('ROLLO_API_PHP') ?: '/home/rollo/htdocs/rollo.159-89-93-61.sslip.io/index.php';

$ahora = (int) (getenv('ROLLO_AHORA') ?: time());
$n = 0;
foreach (correr('SELECT a.*, s.usuario_id FROM avisos a JOIN sesiones s ON s.hash = a.sesion WHERE a.hora IS NOT NULL AND s.vista > ?', [$ahora - 86400 * 180])->fetchAll() as $a) {
    try { $local = (new DateTimeImmutable("@$ahora"))->setTimezone(new DateTimeZone($a['zona'])); } catch (Throwable) { continue; }
    $tarde = (int) $local->format('G') * 60 + (int) $local->format('i') - $a['hora'];
    // Si el servidor estuvo caído, llega tarde hasta dos horas; después, mejor mañana.
    if ($tarde < 0 || $tarde > 120 || $a['ultimo'] === $local->format('Y-m-d')) continue;
    correr('UPDATE avisos SET ultimo = ? WHERE destino = ?', [$local->format('Y-m-d'), $a['destino']]);
    empujar([$a], ['dia' => true, 'version' => $a['version']], 6 * 3600);
    $n++;
}
// Denuncias: insiste con los correos que no salieron y borra las de más de 90 días.
foreach (correr('SELECT * FROM denuncias WHERE avisada = 0 AND t < ?', [time() - 60])->fetchAll() as $d) {
    try { avisarDenuncia($d); } catch (Throwable $x) { error_log("Denuncia {$d['id']} sin avisar: {$x->getMessage()}"); }
}
correr('DELETE FROM denuncias WHERE t < ?', [time() - 90 * 86400]);
// Las historias duran un día.
correr('DELETE FROM historias WHERE t <= ?', [time() - 86400]);
// Lo que quedó del pasaje de hoy, cuando ese día ya terminó en todas partes.
correr('DELETE FROM ecos WHERE dia < ?', [gmdate('Y-m-d', time() - 86400)]);
if ($n) echo date('c', $ahora), " $n\n";
