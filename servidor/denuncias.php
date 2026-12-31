<?php
// Revisar denuncias, en el servidor (sudo -u rollo php8.5 /home/rollo/denuncias.php):
//   php denuncias.php                       las pendientes
//   php denuncias.php ver 3                 una, con la copia de la conversación
//   php denuncias.php resolver 3            la marca como revisada
//   php denuncias.php suspender usuario     cierra sus sesiones y no la deja entrar
//   php denuncias.php habilitar usuario     deshace lo anterior
if (PHP_SAPI !== 'cli') exit;
const SOLO_FUNCIONES = true;
require getenv('ROLLO_API_PHP') ?: '/home/rollo/htdocs/rollo.159-89-93-61.sslip.io/index.php';
$hora = fn (int $t) => gmdate('Y-m-d H:i', $t) . ' UTC';
$orden = $argv[1] ?? 'listar';
$dato = ltrim($argv[2] ?? '', '@');

if ($orden === 'listar') {
    $filas = correr('SELECT * FROM denuncias WHERE resuelta = 0 ORDER BY id')->fetchAll();
    foreach ($filas as $d) echo "{$d['id']}  {$hora($d['t'])}  {$d['motivo']}  @{$d['quien']} contra @{$d['contra']}\n";
    if (!$filas) echo "No hay denuncias pendientes\n";
} elseif ($orden === 'ver') {
    $d = fila('SELECT * FROM denuncias WHERE id = ?', [$dato]) ?? exit("No existe\n");
    $c = json_decode($d['copia'], true);
    echo "Denuncia {$d['id']}, {$hora($d['t'])}\nMotivo: {$d['motivo']}\nDe @{$d['quien']} contra @{$d['contra']}\nDetalle: {$d['detalle']}\nPerfil: {$c['nombre']} | {$c['bio']}\n" . (empty($c['nota']) ? '' : "En su invitación: {$c['nota']}\n") . (isset($c['grupo']) ? "En el grupo: {$c['grupo']}\n" : '');
    if (isset($c['denunciado'])) echo "Mensaje denunciado: {$hora($c['denunciado']['t'])}  " . ($c['denunciado']['ref'] ? "[{$c['denunciado']['ref']}] " : '') . "{$c['denunciado']['texto']}\n";
    echo "\n";
    foreach ($c['mensajes'] as $m) echo $hora($m['t']) . '  @' . ($m['de'] ?? ($m['suyo'] ? $d['contra'] : $d['quien'])) . ': ' . ($m['ref'] ? "[{$m['ref']}] " : '') . "{$m['texto']}\n";
    foreach ($c['historias'] ?? [] as $h) echo "{$hora($h['t'])}  Historia de @{$d['contra']}: [{$h['ref']}] {$h['frase']}\n";
} elseif ($orden === 'resolver') {
    echo correr('UPDATE denuncias SET resuelta = 1 WHERE id = ?', [$dato])->rowCount() ? "Marcada como revisada\n" : "No existe\n";
} elseif ($orden === 'suspender' || $orden === 'habilitar') {
    $n = correr('UPDATE usuarios SET suspendido = ? WHERE usuario = ?', [(int) ($orden === 'suspender'), $dato])->rowCount();
    if ($orden === 'suspender') correr('DELETE FROM sesiones WHERE usuario_id = (SELECT id FROM usuarios WHERE usuario = ?)', [$dato]);
    if ($orden === 'suspender') ordenarGrupos(); // los que administraba pasan a otra persona
    echo $n ? "Listo: @$dato\n" : "No existe ese usuario\n";
} else echo "No conozco esa orden\n";
