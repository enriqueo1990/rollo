<?php
// API de mensajes de Rollo: un archivo, una base SQLite.
// Todo es POST con JSON { accion, token?, ... }. Responde JSON, o { error } con su código.
declare(strict_types=1);

const TEXTO = 1000;
const REF = '/^(?:[A-Z0-9]{3}\.\d{1,3}\.\d{1,3}(?:-\d{1,3})?|cita:\w{1,8})$/D';

final class Fallo extends Exception {}
function fallar(int $codigo, string $mensaje): never { throw new Fallo($mensaje, $codigo); }

function bd(): PDO {
    static $bd;
    if ($bd) return $bd;
    $bd = new PDO('sqlite:' . (getenv('ROLLO_BD') ?: __DIR__ . '/../../datos/rollo.sqlite'), null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_TIMEOUT => 5,
    ]);
    $bd->exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON;');
    $bd->exec('
        CREATE TABLE IF NOT EXISTS usuarios (id INTEGER PRIMARY KEY, usuario TEXT NOT NULL UNIQUE, nombre TEXT NOT NULL, clave TEXT NOT NULL, creado INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS sesiones (hash TEXT PRIMARY KEY, usuario_id INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, vista INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS mensajes (id INTEGER PRIMARY KEY AUTOINCREMENT, de INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE,
            para INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, texto TEXT NOT NULL, ref TEXT, t INTEGER NOT NULL, leido INTEGER NOT NULL DEFAULT 0);
        CREATE INDEX IF NOT EXISTS mensajes_par ON mensajes (de, para, id);
        CREATE INDEX IF NOT EXISTS mensajes_para ON mensajes (para, leido);
        CREATE TABLE IF NOT EXISTS bloqueos (de INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, a INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, PRIMARY KEY (de, a));
        CREATE TABLE IF NOT EXISTS intentos (clave TEXT NOT NULL, t INTEGER NOT NULL);
        CREATE INDEX IF NOT EXISTS intentos_clave ON intentos (clave, t);
    ');
    return $bd;
}
function correr(string $sql, array $v = []): PDOStatement { $s = bd()->prepare($sql); $s->execute($v); return $s; }
function fila(string $sql, array $v = []): ?array { return correr($sql, $v)->fetch() ?: null; }

// Como mucho $max veces cada $segundos.
function limitar(string $clave, int $max, int $segundos): void {
    correr('DELETE FROM intentos WHERE t < ?', [time() - 86400]);
    if (fila('SELECT COUNT(*) n FROM intentos WHERE clave = ? AND t > ?', [$clave, time() - $segundos])['n'] >= $max) {
        fallar(429, 'Demasiados intentos. Espera un rato y vuelve a probar');
    }
    correr('INSERT INTO intentos VALUES (?, ?)', [$clave, time()]);
}

function campo(array $e, string $k, int $max): string {
    $v = $e[$k] ?? '';
    if (!is_string($v) || !mb_check_encoding($v, 'UTF-8')) fallar(400, 'Datos incompletos');
    $v = trim($v);
    if (mb_strlen($v) > $max) fallar(400, 'El texto es demasiado largo');
    return $v;
}
const publico = ['usuario' => 1, 'nombre' => 1];
function nombreUsuario(array $e, string $k): string { return ltrim(mb_strtolower(campo($e, $k, 40)), '@'); }

function abrirSesion(array $u): array {
    $token = bin2hex(random_bytes(32));
    correr('INSERT INTO sesiones VALUES (?, ?, ?)', [hash('sha256', $token), $u['id'], time()]);
    return ['token' => $token, 'yo' => array_intersect_key($u, publico)];
}

function quien(array $e): array {
    $hash = hash('sha256', is_string($e['token'] ?? null) ? $e['token'] : '');
    $u = fila('SELECT u.*, s.vista FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id WHERE s.hash = ? AND s.vista > ?', [$hash, time() - 86400 * 180]);
    if (!$u) fallar(401, 'Vuelve a entrar en tu cuenta');
    if ($u['vista'] < time() - 86400) correr('UPDATE sesiones SET vista = ? WHERE hash = ?', [time(), $hash]);
    return $u + ['hash' => $hash];
}
function otro(array $e, array $yo): array {
    $u = fila('SELECT * FROM usuarios WHERE usuario = ?', [nombreUsuario($e, 'con')]);
    if (!$u || $u['id'] === $yo['id']) fallar(404, 'No hay nadie con ese usuario');
    return $u;
}
function bloqueado(int $de, int $a): bool { return (bool) fila('SELECT 1 FROM bloqueos WHERE de = ? AND a = ?', [$de, $a]); }

function atender(array $e, string $ip): array {
    $accion = $e['accion'] ?? '';
    if ($accion === 'registro') {
        $usuario = nombreUsuario($e, 'usuario');
        $nombre = campo($e, 'nombre', 40);
        $clave = $e['clave'] ?? '';
        if (!preg_match('/^[a-z0-9._]{3,20}$/D', $usuario)) fallar(400, 'El usuario lleva de 3 a 20 letras sin tilde, números, puntos o guiones bajos');
        if ($nombre === '') fallar(400, 'Escribe tu nombre');
        if (!is_string($clave) || strlen($clave) < 8 || strlen($clave) > 72) fallar(400, 'La contraseña lleva al menos 8 caracteres');
        limitar("registro|$ip", 10, 3600);
        try {
            correr('INSERT INTO usuarios (usuario, nombre, clave, creado) VALUES (?, ?, ?, ?)', [$usuario, $nombre, password_hash($clave, PASSWORD_BCRYPT), time()]);
        } catch (PDOException $x) {
            if ($x->getCode() === '23000') fallar(409, 'Ese usuario ya está en uso. Prueba con otro');
            throw $x;
        }
        return abrirSesion(fila('SELECT * FROM usuarios WHERE usuario = ?', [$usuario]));
    }
    if ($accion === 'entrar') {
        $usuario = nombreUsuario($e, 'usuario');
        limitar("entrar|$ip", 30, 900);
        limitar("entrar|$usuario", 10, 900);
        $u = fila('SELECT * FROM usuarios WHERE usuario = ?', [$usuario]);
        // Se verifica siempre algo, para que el tiempo no diga si el usuario existe.
        $bien = password_verify(is_string($e['clave'] ?? null) ? $e['clave'] : '', $u['clave'] ?? '$2y$12$abcdefghijklmnopqrstuuWm9Zp0Zt0oZr8Qe0o1mX8p5m1Q0n9lK');
        if (!$u || !$bien) fallar(403, 'El usuario o la contraseña no coinciden');
        correr('DELETE FROM intentos WHERE clave = ?', ["entrar|$usuario"]);
        return abrirSesion($u);
    }

    $yo = quien($e);
    $id = $yo['id'];
    switch ($accion) {
        case 'salir':
            correr('DELETE FROM sesiones WHERE hash = ?', [$yo['hash']]);
            return [];
        case 'borrarCuenta':
            limitar("borrar|$id", 10, 900);
            if (!is_string($e['clave'] ?? null) || !password_verify($e['clave'], $yo['clave'])) fallar(403, 'La contraseña no coincide');
            correr('DELETE FROM usuarios WHERE id = ?', [$id]);
            return [];
        case 'buscar':
            limitar("buscar|$id", 40, 600);
            return ['persona' => array_intersect_key(otro($e, $yo), publico)];
        case 'chats':
            return ['chats' => array_map(fn ($c) => [...$c, 'mio' => (bool) $c['mio']], correr('
                SELECT u.usuario, u.nombre, m.texto, m.ref, m.t, m.de = :yo AS mio,
                    (SELECT COUNT(*) FROM mensajes n WHERE n.de = u.id AND n.para = :yo AND n.leido = 0
                        AND NOT EXISTS (SELECT 1 FROM bloqueos b WHERE b.de = :yo AND b.a = u.id)) AS nuevos
                FROM (SELECT MAX(id) id FROM mensajes WHERE de = :yo OR para = :yo GROUP BY CASE WHEN de = :yo THEN para ELSE de END) x
                JOIN mensajes m ON m.id = x.id JOIN usuarios u ON u.id = CASE WHEN m.de = :yo THEN m.para ELSE m.de END
                ORDER BY m.id DESC LIMIT 200', ['yo' => $id])->fetchAll())];
        case 'chat':
            $o = otro($e, $yo);
            $desde = is_int($e['desde'] ?? null) ? $e['desde'] : 0;
            $ms = correr('SELECT id, texto, ref, t, de = ? AS mio FROM mensajes WHERE id > ? AND ((de = ? AND para = ?) OR (de = ? AND para = ?)) ORDER BY id DESC LIMIT 200',
                [$id, $desde, $id, $o['id'], $o['id'], $id])->fetchAll();
            correr('UPDATE mensajes SET leido = 1 WHERE de = ? AND para = ? AND leido = 0 AND id <= ?', [$o['id'], $id, $ms[0]['id'] ?? 0]);
            return ['persona' => array_intersect_key($o, publico), 'bloqueado' => bloqueado($id, $o['id']),
                'mensajes' => array_map(fn ($m) => [...$m, 'mio' => (bool) $m['mio']], array_reverse($ms))];
        case 'enviar':
            $o = otro($e, $yo);
            $texto = campo($e, 'texto', TEXTO);
            $ref = campo($e, 'ref', 30) ?: null;
            if ($texto === '' && !$ref) fallar(400, 'Escribe un mensaje');
            if ($ref && !preg_match(REF, $ref)) fallar(400, 'Ese pasaje no existe');
            if (bloqueado($o['id'], $id)) fallar(403, 'No puedes escribirle a esta persona');
            if (bloqueado($id, $o['id'])) fallar(403, 'Tienes bloqueada a esta persona');
            limitar("enviar|$id", 60, 300);
            correr('INSERT INTO mensajes (de, para, texto, ref, t) VALUES (?, ?, ?, ?, ?)', [$id, $o['id'], $texto, $ref, time()]);
            return ['id' => (int) bd()->lastInsertId()];
        case 'bloquear':
            $o = otro($e, $yo);
            correr(!empty($e['valor']) ? 'INSERT OR IGNORE INTO bloqueos VALUES (?, ?)' : 'DELETE FROM bloqueos WHERE de = ? AND a = ?', [$id, $o['id']]);
            return ['bloqueado' => !empty($e['valor'])];
    }
    fallar(404, 'Acción desconocida');
}

$origenes = explode(',', getenv('ROLLO_ORIGENES') ?: 'https://enriqueo1990.github.io');
if (in_array($_SERVER['HTTP_ORIGIN'] ?? '', $origenes, true)) header('Access-Control-Allow-Origin: ' . $_SERVER['HTTP_ORIGIN']);
header('Vary: Origin');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') fallar(405, 'Rollo');
    $cuerpo = file_get_contents('php://input', length: 20001);
    $entrada = strlen($cuerpo) > 20000 ? null : json_decode($cuerpo, true, 4);
    if (!is_array($entrada)) fallar(400, 'Datos incompletos');
    // nginx pasa por un proxy interno: la dirección de verdad solo se le cree a él.
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    if ($ip === '127.0.0.1') $ip = $_SERVER['HTTP_X_REAL_IP'] ?? $ip;
    $salida = atender($entrada, $ip);
} catch (Fallo $x) {
    http_response_code($x->getCode());
    $salida = ['error' => $x->getMessage()];
} catch (Throwable $x) {
    error_log((string) $x);
    http_response_code(500);
    $salida = ['error' => 'Algo falló en el servidor. Prueba en un momento'];
}
echo json_encode((object) $salida, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
