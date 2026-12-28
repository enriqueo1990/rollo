<?php
// Revisar denuncias desde el servidor:
//   php denuncias.php                       las pendientes
//   php denuncias.php ver 3                 una, con la copia de la conversación
//   php denuncias.php resolver 3            la marca como revisada
//   php denuncias.php suspender usuario     cierra sus sesiones y no lo deja entrar
//   php denuncias.php habilitar usuario     deshace lo anterior
//   php denuncias.php limpiar               borra las de más de 90 días (corre solo cada día)
if (PHP_SAPI !== 'cli') exit;
$bd = new PDO('sqlite:' . (getenv('ROLLO_BD') ?: __DIR__ . '/datos/rollo.sqlite'), null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
$bd->exec('PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON;');
$correr = function (string $sql, array $v = []) use ($bd) { $s = $bd->prepare($sql); $s->execute($v); return $s; };
$hora = fn (int $t) => gmdate('Y-m-d H:i', $t) . ' UTC';
[, $orden, $dato] = $argv + [null, 'listar', ''];

if ($orden === 'listar') {
    $filas = $correr('SELECT * FROM denuncias WHERE resuelta = 0 ORDER BY id')->fetchAll();
    foreach ($filas as $d) echo "{$d['id']}  {$hora($d['t'])}  {$d['motivo']}  @{$d['quien']} contra @{$d['contra']}\n";
    if (!$filas) echo "No hay denuncias pendientes\n";
} elseif ($orden === 'ver') {
    $d = $correr('SELECT * FROM denuncias WHERE id = ?', [$dato])->fetch() ?: exit("No existe\n");
    $c = json_decode($d['copia'], true);
    echo "Denuncia {$d['id']}, {$hora($d['t'])}\nMotivo: {$d['motivo']}\nDe @{$d['quien']} contra @{$d['contra']}\nDetalle: {$d['detalle']}\nPerfil: {$c['perfil']['nombre']} | {$c['perfil']['bio']}\n\n";
    foreach ($c['mensajes'] as $m) echo $hora($m['t']) . ($m['suyo'] ? "  @{$d['contra']}: " : "  @{$d['quien']}: ") . ($m['ref'] ? "[{$m['ref']}] " : '') . "{$m['texto']}\n";
} elseif ($orden === 'resolver') {
    echo $correr('UPDATE denuncias SET resuelta = 1 WHERE id = ?', [$dato])->rowCount() ? "Marcada como revisada\n" : "No existe\n";
} elseif ($orden === 'suspender' || $orden === 'habilitar') {
    $n = $correr('UPDATE usuarios SET suspendido = ? WHERE usuario = ?', [(int) ($orden === 'suspender'), $dato])->rowCount();
    if ($orden === 'suspender') $correr('DELETE FROM sesiones WHERE usuario_id = (SELECT id FROM usuarios WHERE usuario = ?)', [$dato]);
    echo $n ? "Listo: @$dato\n" : "No existe ese usuario\n";
} elseif ($orden === 'limpiar') {
    $correr('DELETE FROM denuncias WHERE t < ?', [time() - 90 * 86400]);
} else echo "No conozco esa orden\n";
