<?php
// Para quien olvidó su contraseña: php clave.php usuario
// Le pone una provisional, la muestra y cierra sus sesiones.
if (PHP_SAPI !== 'cli') exit;
$bd = new PDO('sqlite:' . (getenv('ROLLO_BD') ?: __DIR__ . '/datos/rollo.sqlite'), null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$nueva = bin2hex(random_bytes(5));
$s = $bd->prepare('UPDATE usuarios SET clave = ? WHERE usuario = ?');
$s->execute([password_hash($nueva, PASSWORD_BCRYPT), $argv[1] ?? '']);
if (!$s->rowCount()) exit("No existe ese usuario\n");
$bd->prepare('DELETE FROM sesiones WHERE usuario_id = (SELECT id FROM usuarios WHERE usuario = ?)')->execute([$argv[1]]);
echo "Contraseña provisional de {$argv[1]}: $nueva\n";
