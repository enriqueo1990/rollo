<?php
// Manda el pasaje de hoy a quien lo pidió, a su hora. Corre cada diez minutos (/etc/cron.d/rollo-diario).
// Cuál es el pasaje lo sabe la app: aquí solo se decide cuándo.
if (PHP_SAPI !== 'cli') exit;
const SOLO_FUNCIONES = true;
require getenv('ROLLO_API_PHP') ?: '/home/rollo/htdocs/rollo.159-89-93-61.sslip.io/index.php';

$ahora = (int) (getenv('ROLLO_AHORA') ?: time());
$n = 0;
$tocan = []; // por versión: el aviso lleva el texto de la suya
foreach (correr('SELECT a.*, s.usuario_id FROM avisos a JOIN sesiones s ON s.hash = a.sesion WHERE a.hora IS NOT NULL AND s.vista > ?', [$ahora - 86400 * 180])->fetchAll() as $a) {
    try { $local = (new DateTimeImmutable("@$ahora"))->setTimezone(new DateTimeZone($a['zona'])); } catch (Throwable) { continue; }
    $tarde = (int) $local->format('G') * 60 + (int) $local->format('i') - $a['hora'];
    // Si el servidor estuvo caído, llega tarde hasta dos horas; después, mejor mañana.
    if ($tarde < 0 || $tarde > 120 || $a['ultimo'] === $local->format('Y-m-d')) continue;
    $tocan[$a['version'] ?? ''][] = ['dia' => $local->format('Y-m-d')] + $a;
}
foreach ($tocan as $grupo) foreach (array_chunk($grupo, JUNTOS) as $tanda) {
    // Cada aviso lo manda quien lo anota primero: si una vuelta tarda y empieza la siguiente, no sale dos veces.
    $tanda = array_filter($tanda, fn ($a) => correr('UPDATE avisos SET ultimo = :dia WHERE destino = :destino AND ultimo IS NOT :dia', ['dia' => $a['dia'], 'destino' => $a['destino']])->rowCount() > 0);
    if (!$tanda) continue;
    empujar($tanda, ['dia' => true, 'version' => reset($tanda)['version']], 6 * 3600);
    $n += count($tanda);
}
// Invitaciones que llevan tres días sin respuesta: se recuerdan una vez, todas en un solo aviso. Después de diez ya es tarde.
$sin = correr('SELECT i.a, COUNT(*) n, SUM(MAX(i.t, COALESCE(i.rechazada + ' . ESPERA . ', 0)) BETWEEN ' . ($ahora - 10 * 86400) . ' AND ' . ($ahora - 3 * 86400) . ') toca FROM invitaciones i JOIN aceptados x ON x.de = i.de AND x.a = i.a JOIN usuarios u ON u.id = i.de
    WHERE i.recordada = 0 AND NOT (' . rechazada($ahora) . ') AND u.suspendido = 0
        AND NOT EXISTS (SELECT 1 FROM aceptados y WHERE y.de = i.a AND y.a = i.de)
        AND NOT EXISTS (SELECT 1 FROM bloqueos b WHERE b.de = i.a AND b.a = i.de)
    GROUP BY i.a HAVING toca > 0')->fetchAll();
foreach ($sin as $i) {
    $zonas = correr('SELECT a.zona FROM avisos a JOIN sesiones s ON s.hash = a.sesion WHERE s.usuario_id = ? AND s.vista > ? ORDER BY a.zona IS NULL LIMIT 1', [$i['a'], $ahora - 86400 * 180])->fetchAll(PDO::FETCH_COLUMN);
    if (!$zonas) continue;
    // De 10 a 20 en su hora. Si no se sabe cuál es, cuando es de día desde México hasta España.
    try { $local = (int) (new DateTimeImmutable("@$ahora"))->setTimezone(new DateTimeZone($zonas[0] ?? 'UTC'))->format('G'); } catch (Throwable) { continue; }
    if ($zonas[0] ? $local < 10 || $local >= 20 : $local < 16 || $local >= 20) continue;
    if (!correr('UPDATE invitaciones AS i SET recordada = 1 WHERE i.a = ? AND i.recordada = 0 AND NOT (' . rechazada($ahora) . ')', [$i['a']])->rowCount()) continue; // otra vuelta ya lo hizo
    notificar($i['a'], ['lista' => true] + ($i['n'] > 1
        ? ['titulo' => "Tienes {$i['n']} invitaciones sin responder", 'texto' => 'Mira quiénes quieren conectar contigo']
        : ['titulo' => 'Tienes una invitación sin responder', 'texto' => 'Alguien quiere conectar contigo. Mira quién es']));
}
// Los códigos para conectar en persona duran minutos.
correr('DELETE FROM codigos WHERE vence <= ?', [time()]);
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
