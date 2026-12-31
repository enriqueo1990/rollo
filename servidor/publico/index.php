<?php
// API de mensajes de Rollo: un archivo, una base SQLite.
// Todo es POST con JSON { accion, token?, ... }. Responde JSON, o { error } con su código.
declare(strict_types=1);

const TEXTO = 1000;
const HISTORIAS = 10; // a la vez, por persona
const TERMINOS = 20261229; // fecha de public/terminos.html: al subirla, la app vuelve a pedir que se acepten
const PLANES = ['calma' => 3, 'jonas' => 4, 'rut' => 4, 'filipenses' => 4, 'santiago' => 5, 'juan' => 5]; // id => capítulos (src/datos/planes.js)
const NOMBRES = ['calma' => 'Salmos para la calma', 'jonas' => 'Jonás', 'rut' => 'Rut', 'filipenses' => 'Filipenses', 'santiago' => 'Santiago', 'juan' => '1 Juan'];
const VISTA = '/^\d{1,2}\.[a-z]{2,14}\.\d{1,12}\.[a-z0-9]{2,10}(\.([a-z0-9]{8}){1,12}(\.~[0-5][A-Za-z0-9_-]{2,128}){0,2})?$/D'; // cómo se veía la tarjeta: paleta, paisaje, semilla, versión y lo que le pegaron
const REDES = ['ig', 'fb', 'tt', 'enlace', 'otra', 'directo']; // src/lib/visita.js
const REF = '/^(?:[A-Z0-9]{3}\.\d{1,3}\.\d{1,3}(?:-\d{1,3})?|cita:\w{1,8})$/D';
const ENVIABLE = '/^historia:[a-z]{2,20}$/D'; // por mensaje también va una historia entera; cuáles hay lo sabe la app (src/datos/historias.js)
function enviable(string $ref): bool { return preg_match(REF, $ref) || preg_match(ENVIABLE, $ref); }

final class Fallo extends Exception {}
function fallar(int $codigo, string $mensaje): never { throw new Fallo($mensaje, $codigo); }

function bd(): PDO {
    static $bd;
    if ($bd) return $bd;
    $bd = new PDO('sqlite:' . (getenv('ROLLO_BD') ?: __DIR__ . '/../../datos/rollo.sqlite'), null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_TIMEOUT => 5,
    ]);
    $bd->exec('PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON;');
    // Pasar a WAL no espera su turno como el resto: si otro pedido está en eso, se vuelve a probar.
    for ($i = 0; $bd->query('PRAGMA journal_mode')->fetchColumn() !== 'wal'; $i++) {
        try { $bd->exec('PRAGMA journal_mode = WAL'); } catch (PDOException $x) { if ($i > 100) throw $x; usleep(random_int(5000, 30000)); }
    }
    // La base se pone al día una vez por cada versión de este archivo. Si llegan varios pedidos
    // juntos al estrenarla, uno la actualiza y los demás esperan.
    $version = crc32((string) file_get_contents(__FILE__)) & 0x7fffffff;
    $alDia = fn () => (int) $bd->query('PRAGMA user_version')->fetchColumn() === $version;
    if ($alDia()) return $bd;
    $bd->exec('BEGIN IMMEDIATE');
    try {
        if (!$alDia()) { actualizar($bd); $bd->exec("PRAGMA user_version = $version"); }
        $bd->exec('COMMIT');
    } catch (Throwable $x) { $bd->exec('ROLLBACK'); $bd = null; throw $x; }
    return $bd;
}

function actualizar(PDO $bd): void {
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
        CREATE INDEX IF NOT EXISTS intentos_t ON intentos (t);
        CREATE TABLE IF NOT EXISTS recuperos (hash TEXT PRIMARY KEY, usuario_id INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, vence INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS confirmaciones (hash TEXT PRIMARY KEY, usuario INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, vence INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS avisos (destino TEXT PRIMARY KEY, sesion TEXT NOT NULL REFERENCES sesiones ON DELETE CASCADE, publica TEXT NOT NULL, secreto TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS avisos_sesion ON avisos (sesion);
        CREATE TABLE IF NOT EXISTS historias (usuario INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, t INTEGER NOT NULL, ref TEXT NOT NULL, vista TEXT, frase TEXT NOT NULL DEFAULT \'\', PRIMARY KEY (usuario, t));
        CREATE TABLE IF NOT EXISTS ecos (usuario INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, dia TEXT NOT NULL, ref TEXT NOT NULL, marca TEXT NOT NULL, frase TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (usuario, dia)) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS gestos (de INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, a INTEGER NOT NULL, dia TEXT NOT NULL, gesto TEXT NOT NULL, PRIMARY KEY (a, dia, de), FOREIGN KEY (a, dia) REFERENCES ecos (usuario, dia) ON DELETE CASCADE) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS lecturas (id INTEGER PRIMARY KEY AUTOINCREMENT, a INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, b INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, plan TEXT NOT NULL, t INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS avances (lectura INTEGER NOT NULL REFERENCES lecturas ON DELETE CASCADE, usuario INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, dia INTEGER NOT NULL, frase TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (lectura, usuario, dia)) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS fotos (id TEXT PRIMARY KEY, usuario INTEGER NOT NULL UNIQUE REFERENCES usuarios ON DELETE CASCADE, datos BLOB NOT NULL);
        CREATE TABLE IF NOT EXISTS portadas (id TEXT PRIMARY KEY, usuario INTEGER NOT NULL UNIQUE REFERENCES usuarios ON DELETE CASCADE, datos BLOB NOT NULL);
        CREATE TABLE IF NOT EXISTS guardados (usuario INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, ref TEXT NOT NULL, t INTEGER NOT NULL, si INTEGER NOT NULL, PRIMARY KEY (usuario, ref)) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS dias (usuario INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, dia TEXT NOT NULL, PRIMARY KEY (usuario, dia)) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS leidos (usuario INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, capitulo TEXT NOT NULL, PRIMARY KEY (usuario, capitulo)) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS notas (usuario INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, ref TEXT NOT NULL, texto TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (usuario, ref)) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS sobre (usuario INTEGER PRIMARY KEY REFERENCES usuarios ON DELETE CASCADE, pais TEXT, edad TEXT, genero TEXT);
        CREATE TABLE IF NOT EXISTS denuncias (id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER NOT NULL, quien TEXT NOT NULL, contra TEXT NOT NULL, motivo TEXT NOT NULL, detalle TEXT NOT NULL, copia TEXT NOT NULL, avisada INTEGER NOT NULL DEFAULT 0, resuelta INTEGER NOT NULL DEFAULT 0);
        CREATE TABLE IF NOT EXISTS visitas (dia TEXT NOT NULL, red TEXT NOT NULL, vuelve INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (dia, red, vuelve)) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS escribiendo (de INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, a INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, hasta INTEGER NOT NULL, PRIMARY KEY (de, a)) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS codigos (hash TEXT PRIMARY KEY, usuario INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, vence INTEGER NOT NULL, pase INTEGER NOT NULL DEFAULT 0, usos INTEGER NOT NULL DEFAULT 0);
        CREATE TABLE IF NOT EXISTS separados (de INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, a INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, PRIMARY KEY (de, a)) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS grupos (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL, dueno INTEGER REFERENCES usuarios ON DELETE SET NULL, t INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS miembros (grupo INTEGER NOT NULL REFERENCES grupos ON DELETE CASCADE, usuario INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, estado TEXT NOT NULL, t INTEGER NOT NULL,
            desde INTEGER NOT NULL DEFAULT 0, leido INTEGER NOT NULL DEFAULT 0, silencio INTEGER NOT NULL DEFAULT 0, visto INTEGER NOT NULL DEFAULT 0, rechazada INTEGER, rechazos INTEGER NOT NULL DEFAULT 0, salio INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (grupo, usuario)) WITHOUT ROWID;
        CREATE INDEX IF NOT EXISTS miembros_usuario ON miembros (usuario, estado);
        CREATE TABLE IF NOT EXISTS dichos (id INTEGER PRIMARY KEY AUTOINCREMENT, grupo INTEGER NOT NULL REFERENCES grupos ON DELETE CASCADE, de INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE,
            texto TEXT NOT NULL, ref TEXT, vista TEXT, t INTEGER NOT NULL, responde INTEGER, clave TEXT, UNIQUE (de, clave));
        CREATE INDEX IF NOT EXISTS dichos_grupo ON dichos (grupo, id);
        CREATE TABLE IF NOT EXISTS amores (mensaje INTEGER NOT NULL REFERENCES dichos ON DELETE CASCADE, usuario INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, PRIMARY KEY (mensaje, usuario)) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS corazones (mensaje INTEGER NOT NULL REFERENCES mensajes ON DELETE CASCADE, usuario INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, PRIMARY KEY (mensaje, usuario));
    ');
    // "de" acepta conversar con "a". Son amigos cuando los dos se aceptaron.
    if (!$bd->query("SELECT 1 FROM sqlite_master WHERE name = 'aceptados'")->fetch()) {
        $bd->exec('CREATE TABLE IF NOT EXISTS aceptados (de INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, a INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, PRIMARY KEY (de, a)) WITHOUT ROWID;
            INSERT OR IGNORE INTO aceptados SELECT DISTINCT de, para FROM mensajes;
            CREATE TABLE IF NOT EXISTS ocultos (de INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, a INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, hasta INTEGER NOT NULL, PRIMARY KEY (de, a)) WITHOUT ROWID;
            ');
    }
    // Cada invitación: cuándo se mandó, si ya se vio, si se mandó por segunda vez, y cuándo y cuántas veces la rechazaron.
    // Sigue aquí aunque se cancele, para que cancelar no sirva para insistir. Que haya sido aceptada lo dice «aceptados».
    if (!$bd->query("SELECT 1 FROM sqlite_master WHERE name = 'invitaciones'")->fetch()) {
        $bd->exec('CREATE TABLE IF NOT EXISTS invitaciones (de INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, a INTEGER NOT NULL REFERENCES usuarios ON DELETE CASCADE, t INTEGER NOT NULL, leida INTEGER NOT NULL DEFAULT 0, segunda INTEGER NOT NULL DEFAULT 0, rechazada INTEGER, rechazos INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (de, a)) WITHOUT ROWID;
            INSERT OR IGNORE INTO invitaciones (de, a, t, leida) SELECT x.de, x.a, COALESCE((SELECT MAX(t) FROM mensajes WHERE de = x.de AND para = x.a), ' . time() . '), 1
                FROM aceptados x WHERE NOT EXISTS (SELECT 1 FROM aceptados y WHERE y.de = x.a AND y.a = x.de)');
        // Las que ya estaban rechazadas no tenían fecha: su espera empieza ahora.
        $bd->exec('INSERT INTO invitaciones (de, a, t, leida, rechazada, rechazos) SELECT o.a, o.de, ' . time() . ', 1, ' . time() . ', 1 FROM ocultos o
            WHERE NOT EXISTS (SELECT 1 FROM aceptados WHERE de = o.de AND a = o.a) AND NOT EXISTS (SELECT 1 FROM bloqueos WHERE de = o.de AND a = o.a)
            ON CONFLICT DO UPDATE SET rechazada = ' . time() . ', rechazos = 1');
    }
    $bd->exec('CREATE INDEX IF NOT EXISTS invitaciones_a ON invitaciones (a, leida);
        CREATE INDEX IF NOT EXISTS aceptados_a ON aceptados (a)');
    $columnas = fn (string $tabla) => $bd->query("PRAGMA table_info($tabla)")->fetchAll(PDO::FETCH_COLUMN, 1);
    // Si ya se le recordó a quien la recibió. A las que ya estaban no se les recuerda: serían muchos avisos juntos.
    if (!in_array('recordada', $columnas('invitaciones'), true)) {
        $bd->exec('ALTER TABLE invitaciones ADD COLUMN recordada INTEGER NOT NULL DEFAULT 0');
        $bd->exec('UPDATE invitaciones SET recordada = 1');
    }
    // Quién es, dicho por quien invita. Se ve mientras está pendiente.
    if (!in_array('nota', $columnas('invitaciones'), true)) $bd->exec("ALTER TABLE invitaciones ADD COLUMN nota TEXT NOT NULL DEFAULT ''");
    // La aceptaron y quien la mandó todavía no abrió el chat.
    if (!in_array('aceptada', $columnas('invitaciones'), true)) $bd->exec('ALTER TABLE invitaciones ADD COLUMN aceptada INTEGER NOT NULL DEFAULT 0');
    // Opcional, y solo para recuperar la contraseña.
    if (!in_array('correo', $columnas('usuarios'), true)) $bd->exec('ALTER TABLE usuarios ADD COLUMN correo TEXT');
    // Si abrió el enlace que le mandamos: así se sabe que está bien escrito y es suyo.
    if (!in_array('confirmado', $columnas('usuarios'), true)) $bd->exec('ALTER TABLE usuarios ADD COLUMN confirmado INTEGER NOT NULL DEFAULT 0');
    // La huella del código para recuperar la cuenta sin correo.
    if (!in_array('rescate', $columnas('usuarios'), true)) $bd->exec('ALTER TABLE usuarios ADD COLUMN rescate TEXT');
    if (!in_array('bio', $columnas('usuarios'), true)) $bd->exec("ALTER TABLE usuarios ADD COLUMN bio TEXT NOT NULL DEFAULT ''");
    // Las notas solo se reciben si la persona lo pidió.
    if (!in_array('notas', $columnas('usuarios'), true)) $bd->exec('ALTER TABLE usuarios ADD COLUMN notas INTEGER NOT NULL DEFAULT 0');
    if (!in_array('sigue', $columnas('usuarios'), true)) $bd->exec("ALTER TABLE usuarios ADD COLUMN sigue TEXT NOT NULL DEFAULT '{}'"); // sus temas y por dónde va leyendo
    if (!in_array('foto', $columnas('usuarios'), true)) $bd->exec('ALTER TABLE usuarios ADD COLUMN foto TEXT');
    if (!in_array('portada', $columnas('usuarios'), true)) $bd->exec('ALTER TABLE usuarios ADD COLUMN portada TEXT');
    if (!in_array('color', $columnas('usuarios'), true)) $bd->exec('ALTER TABLE usuarios ADD COLUMN color INTEGER'); // su lugar en PALETAS; sin elegir, sale del usuario
    // Si lo tenía aceptado al bloquearlo: al desbloquear vuelve a estarlo.
    if (!in_array('aceptaba', $columnas('bloqueos'), true)) $bd->exec('ALTER TABLE bloqueos ADD COLUMN aceptaba INTEGER NOT NULL DEFAULT 0');
    // A qué mensaje contesta.
    if (!in_array('responde', $columnas('mensajes'), true)) $bd->exec('ALTER TABLE mensajes ADD COLUMN responde INTEGER REFERENCES mensajes ON DELETE SET NULL');
    // Quien ya tenía avisos los activó con la promesa de no mostrar el mensaje: sigue así hasta que lo cambie.
    if (!in_array('detalle', $columnas('avisos'), true)) {
        $bd->exec('ALTER TABLE avisos ADD COLUMN detalle INTEGER NOT NULL DEFAULT 0');
        $bd->exec('ALTER TABLE avisos ADD COLUMN hora INTEGER'); // del pasaje de hoy, en minutos; sin hora, no se manda
        $bd->exec('ALTER TABLE avisos ADD COLUMN zona TEXT');
        $bd->exec('ALTER TABLE avisos ADD COLUMN version TEXT');
        $bd->exec('ALTER TABLE avisos ADD COLUMN ultimo TEXT');
    }
    // Capítulo de una lectura de a dos que alguien terminó: 1 es el primero.
    if (!in_array('avance', $columnas('mensajes'), true)) $bd->exec('ALTER TABLE mensajes ADD COLUMN avance INTEGER');
    // Respuesta al versículo de hoy de quien lo recibe.
    if (!in_array('hoy', $columnas('mensajes'), true)) $bd->exec('ALTER TABLE mensajes ADD COLUMN hoy INTEGER NOT NULL DEFAULT 0');
    // Pedido de oración: 1 pedido, 2 ya oraron.
    if (!in_array('oracion', $columnas('mensajes'), true)) $bd->exec('ALTER TABLE mensajes ADD COLUMN oracion INTEGER NOT NULL DEFAULT 0');
    // Sus amigos ven lo que guarda, salvo que lo apague. Las notas nunca.
    if (!in_array('abierto', $columnas('usuarios'), true)) $bd->exec('ALTER TABLE usuarios ADD COLUMN abierto INTEGER NOT NULL DEFAULT 1');
    if (!in_array('terminos', $columnas('usuarios'), true)) $bd->exec('ALTER TABLE usuarios ADD COLUMN terminos INTEGER NOT NULL DEFAULT 0');
    if (!in_array('suspendido', $columnas('usuarios'), true)) $bd->exec('ALTER TABLE usuarios ADD COLUMN suspendido INTEGER NOT NULL DEFAULT 0');
    // Se da a mano en el servidor: ningún pedido puede cambiarlo.
    if (!in_array('admin', $columnas('usuarios'), true)) $bd->exec('ALTER TABLE usuarios ADD COLUMN admin INTEGER NOT NULL DEFAULT 0');
    if (!in_array('fijados', $columnas('usuarios'), true)) $bd->exec("ALTER TABLE usuarios ADD COLUMN fijados TEXT NOT NULL DEFAULT '[]'");
    if (!in_array('lectura', $columnas('mensajes'), true)) $bd->exec('ALTER TABLE mensajes ADD COLUMN lectura INTEGER REFERENCES lecturas ON DELETE CASCADE');
    if (!in_array('vista', $columnas('mensajes'), true)) $bd->exec('ALTER TABLE mensajes ADD COLUMN vista TEXT');
    // A cuál de sus historias responde: la hora en que se subió.
    if (!in_array('historia', $columnas('mensajes'), true)) $bd->exec('ALTER TABLE mensajes ADD COLUMN historia INTEGER');
    // La pone el teléfono al mandarlo: si lo reintenta, no se repite.
    if (!in_array('clave', $columnas('mensajes'), true)) $bd->exec('ALTER TABLE mensajes ADD COLUMN clave TEXT');
    $bd->exec('CREATE UNIQUE INDEX IF NOT EXISTS mensajes_clave ON mensajes (de, clave) WHERE clave IS NOT NULL');
    // Cuándo lo vio, si comparte eso. Aparte de «leido», que también se marca al rechazar o quitar una conversación.
    if (!in_array('visto', $columnas('mensajes'), true)) $bd->exec('ALTER TABLE mensajes ADD COLUMN visto INTEGER');
    if (!in_array('visto', $columnas('usuarios'), true)) $bd->exec('ALTER TABLE usuarios ADD COLUMN visto INTEGER NOT NULL DEFAULT 1');
    // Antes había una sola por persona, en otra tabla.
    if ($columnas('hoy')) {
        $bd->exec('INSERT OR IGNORE INTO historias (usuario, t, ref, vista) SELECT usuario, t, ref, vista FROM hoy');
        $bd->exec('UPDATE mensajes SET historia = (SELECT h.t FROM hoy h WHERE h.usuario = mensajes.para AND h.ref = mensajes.ref AND mensajes.t >= h.t) WHERE hoy = 1');
        $bd->exec('DROP TABLE hoy');
    }
}
function correr(string $sql, array $v = []): PDOStatement { $s = bd()->prepare($sql); $s->execute($v); return $s; }
function fila(string $sql, array $v = []): ?array { return correr($sql, $v)->fetch() ?: null; }

// Como mucho $max veces cada $segundos.
function limitar(string $clave, int $max, int $segundos, string $aviso = 'Demasiados intentos. Espera un rato y vuelve a probar'): void {
    correr('DELETE FROM intentos WHERE t < ?', [time() - 86400]);
    if (fila('SELECT COUNT(*) n FROM intentos WHERE clave = ? AND t > ?', [$clave, time() - $segundos])['n'] >= $max) {
        fallar(429, $aviso);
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
const publico = ['usuario' => 1, 'nombre' => 1, 'bio' => 1, 'foto' => 1, 'portada' => 1, 'color' => 1, 'fijados' => 1];
const COLORES = 10; // los de src/lib/paletas.js
function ficha(array $u): array { return ['fijados' => json_decode($u['fijados'], true) ?: []] + array_intersect_key($u, publico); }
function nombreUsuario(array $e, string $k): string { return ltrim(mb_strtolower(campo($e, $k, 40)), '@'); }

// Dos versiones de la misma nota: no se pierde ninguna.
function juntarNotas(string $a, string $b): string {
    if ($b === '' || str_contains($a, $b)) return $a;
    return $a === '' || str_contains($b, $a) ? $b : "$a\n\n$b";
}

// Lo que cada quien cuenta de sí, si quiere (src/datos/sobre.js). Lo ve solo esa persona; el panel recibe totales.
const SOBRE = [
    'pais' => ['AR', 'BO', 'BR', 'CA', 'CL', 'CO', 'CR', 'CU', 'EC', 'SV', 'ES', 'US', 'GT', 'GQ', 'HN', 'MX', 'NI', 'PA', 'PY', 'PE', 'PR', 'DO', 'UY', 'VE', 'ZZ'],
    'edad' => ['13', '18', '25', '35', '50'],
    'genero' => ['m', 'h'],
];
const MINIMO = 5; // con menos respuestas, un total ya señala a alguien
function propio(array $u): array { return ficha($u) + ['sobre' => fila('SELECT pais, edad, genero FROM sobre WHERE usuario = ?', [$u['id']])] + ['correo' => $u['correo'], 'confirmado' => (bool) $u['confirmado'], 'rescate' => $u['rescate'] !== null, 'abierto' => (bool) $u['abierto'], 'visto' => (bool) $u['visto'], 'terminos' => $u['terminos'] >= TERMINOS] + ($u['admin'] ? ['admin' => true] : []); }

// Se vuelve a dibujar siempre: lo que se guarda es una imagen nuestra, no el archivo que llegó.
// En WebP pesa cerca de la mitad que en JPEG; si pasa del tope, baja la calidad.
function fotoLimpia(string $b64, int $ancho, int $alto, int $tope): string {
    $datos = strlen($b64) <= 420000 ? base64_decode($b64, true) : false;
    $medidas = $datos ? @getimagesizefromstring($datos) : false;
    if (!$medidas || !in_array($medidas[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true) || max($medidas[0], $medidas[1]) > 1200) fallar(400, 'No se pudo usar esa imagen. Prueba con otra');
    $img = @imagecreatefromstring($datos);
    if (!$img) fallar(400, 'No se pudo usar esa imagen. Prueba con otra');
    $k = min($medidas[0] / $ancho, $medidas[1] / $alto);
    [$w, $h] = [max(1, (int) round($ancho * $k)), max(1, (int) round($alto * $k))];
    $final = imagecreatetruecolor($ancho, $alto);
    imagefill($final, 0, 0, imagecolorallocate($final, 255, 255, 255));
    imagecopyresampled($final, $img, 0, 0, intdiv($medidas[0] - $w, 2), intdiv($medidas[1] - $h, 2), $ancho, $alto, $w, $h);
    foreach ([80, 70, 58, 45] as $calidad) {
        ob_start();
        imagewebp($final, null, $calidad);
        $salida = ob_get_clean();
        if (strlen($salida) <= $tope) break;
    }
    return $salida;
}
// Reemplaza la foto o la portada. El nombre no se puede adivinar, y cambia con cada imagen.
function ponerImagen(string $tabla, string $columna, int $id, ?string $datos): void {
    $archivo = $datos === null ? null : bin2hex(random_bytes(16));
    correr("DELETE FROM $tabla WHERE usuario = ?", [$id]);
    if ($archivo) {
        $s = bd()->prepare("INSERT INTO $tabla VALUES (?, ?, ?)");
        $s->bindValue(1, $archivo);
        $s->bindValue(2, $id, PDO::PARAM_INT);
        $s->bindValue(3, $datos, PDO::PARAM_LOB);
        $s->execute();
    }
    correr("UPDATE usuarios SET $columna = ? WHERE id = ?", [$archivo, $id]);
}
function claveNueva(array $e, string $k): string {
    $clave = $e[$k] ?? '';
    if (!is_string($clave) || strlen($clave) < 8 || strlen($clave) > 72) fallar(400, 'La contraseña lleva al menos 8 caracteres');
    return password_hash($clave, PASSWORD_BCRYPT);
}
// Insultos fuertes, acoso y pedidos sexuales. Quedan afuera a propósito las palabras que también están en la Biblia
// o significan otra cosa en algún país, y las que alguien usaría para contar que está mal.
const FEAS = '/(?<!\p{L})(?:put(?:a|o|as|os|ita|itas|azo)|(?:hij[oa]?|hijue|jue)puta|hdp|ctm|maricon(?:es|azo)?|trolos?|sudacas?|mogolic[oa]s?|retrasad[oa] mental|culiad[oa]s?|culead[oa]s?|qliaos?|mamahuevos?|conch[ae]tumadre|concha (?:de )?(?:tu|su) (?:madre|hermana)|la concha de|chupamela|chupame (?:la|el)|negr[oa]s? de mierda|(?:eres|sos) una? (?:mierda|zorra|perra)|pedazo de mierda|come mierda|matate|suicidate|ojala (?:que )?te mueras|te voy a (?:matar|violar)|(?:manda|pasa|envia)(?:me|nos)? (?:tus? |unas? )?(?:nudes?|pack|fotos? (?:desnud|intim|hot)\p{L}*)|nudes?|fuck\p{L}*|bitch(?:es)?|cunts?|sluts?|whores?|pussy|nigg(?:er|a)s?|fagg?ots?)(?!\p{L})/u';
function fea(string $texto): bool {
    $t = strtr(mb_strtolower($texto), ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u']);
    $t = preg_replace('/[\p{Mn}\p{Cf}]/u', '', $t);
    // Trucos comunes: put4, p.u.t.a, puuuta.
    $t = preg_replace_callback('/[\p{L}\d@$]*\p{L}[\p{L}\d@$]*/u', fn ($m) => strtr($m[0], ['0' => 'o', '1' => 'i', '3' => 'e', '4' => 'a', '5' => 's', '@' => 'a', '$' => 's']), $t);
    $t = preg_replace_callback('/(?<!\p{L})\p{L}(?:[\s._*-]+\p{L}(?!\p{L})){2,}/u', fn ($m) => preg_replace('/[^\p{L}]/u', '', $m[0]), $t);
    $t = preg_replace('/\s+/u', ' ', $t);
    return preg_match(FEAS, $t) || preg_match(FEAS, preg_replace('/(\p{L})\1+/u', '$1', $t));
}
// Los textos que alguien escribió sobre su tarjeta viajan al final de la receta: cortos, sin letras raras y sin insultos.
function vistaLimpia(?string $vista): void {
    foreach (array_slice(explode('.', $vista ?? ''), 5) as $f) {
        $b = strtr(substr($f, 2), '-_', '+/');
        $t = base64_decode(str_pad($b, strlen($b) + (4 - strlen($b) % 4) % 4, '='), true);
        if ($t === false || !mb_check_encoding($t, 'UTF-8') || trim($t) === '' || mb_strlen($t) > 24 || preg_match('/\p{Cc}/u', $t)) fallar(400, 'Datos incompletos');
        limpio($t);
    }
}
function limpio(string ...$textos): void {
    foreach ($textos as $t) if (fea($t)) fallar(400, 'En Rollo Biblia no se usan insultos ni palabras sexuales. Cámbialo y prueba de nuevo');
}

// Para entrar o recuperar la contraseña sirve el usuario o el correo.
function usuarioOCorreo(array $e): string {
    $t = mb_strtolower(campo($e, 'usuario', 254));
    return strpos($t, '@') > 0 ? $t : nombreUsuario($e, 'usuario');
}
// El correo no es único: varias cuentas pueden tener el mismo.
function cuentasDe(string $quien): array {
    return correr('SELECT * FROM usuarios WHERE ' . (str_contains($quien, '@') ? 'lower(correo)' : 'usuario') . ' = ? ORDER BY id LIMIT 5', [$quien])->fetchAll();
}
function correo(array $e): ?string {
    $c = campo($e, 'correo', 254);
    if ($c !== '' && !filter_var($c, FILTER_VALIDATE_EMAIL)) fallar(400, 'Revisa el correo: no parece completo');
    return $c ?: null;
}

// Los correos se ven como la app: los colores y medidas son los de src/estilos/tokens.css, y una prueba lo comprueba.
// Van con tablas y estilos en cada etiqueta porque así los leen Gmail y Outlook. Una parte que empieza con «sudo» es un comando.
function correoHtml(string $titulo, array $partes, ?array $boton, ?string $pie): string {
    $h = fn (string $t): string => htmlspecialchars($t, ENT_QUOTES);
    $letra = "font-family:'Alegreya Sans','Trebuchet MS',sans-serif";
    $cuerpo = '';
    foreach ($partes as $t) $cuerpo .= str_starts_with($t, 'sudo ')
        ? "<p class=\"suave\" style=\"margin:0 0 16px;padding:12px 16px;border-radius:14px;background:#e1ebee;font:14px/1.5 monospace;word-break:break-all\">{$h($t)}</p>"
        : "<p style=\"margin:0 0 16px\">" . nl2br($h($t)) . '</p>';
    if ($boton) {
        [$nombre, $enlace] = $boton;
        // Brevo cambia el enlace del botón por uno suyo que cuenta el clic. La dirección escrita debajo no la toca: sirve si ese falla.
        $cuerpo .= "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin:8px 0 20px\"><tr><td class=\"boton\" align=\"center\" bgcolor=\"#0b5673\" style=\"border-radius:999px;background:#0b5673\"><a class=\"boton\" href=\"{$h($enlace)}\" style=\"display:block;padding:14px 24px;border-radius:999px;color:#ffffff;$letra;font-size:18px;font-weight:700;line-height:1.2;text-decoration:none\">{$h($nombre)}</a></td></tr></table>"
            . "<p class=\"tenue\" style=\"margin:0;color:#4e646e;font-size:16px;line-height:1.35\">Si el botón no abre, copia esta dirección en tu navegador:<br><span style=\"font-size:14px;word-break:break-all\">{$h($enlace)}</span></p>";
    }
    $pie = $pie ? "<p class=\"tenue\" style=\"margin:20px 8px 0;color:#4e646e;$letra;font-size:16px;line-height:1.35;text-align:center\">{$h($pie)}</p>" : '';
    return <<<HTML
        <!doctype html>
        <html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>{$h($titulo)}</title>
        <style>
        :root { color-scheme: light dark; }
        @media (prefers-color-scheme: dark) {
          .mesa { background: #09171e !important; } .papel { background: #12252e !important; } .texto { color: #e9f2f4 !important; } .tenue { color: #a3b8c0 !important; }
          .suave { background: #1d343f !important; } .boton { background: #8fdde0 !important; color: #062c3d !important; }
        }
        </style></head>
        <body class="mesa" style="margin:0;padding:0;background:#f2f7f8">
        <table role="presentation" class="mesa" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f2f7f8" style="background:#f2f7f8"><tr><td align="center" style="padding:32px 16px 40px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px"><tr><td>
        <table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto 20px"><tr>
        <td><img src="https://rollobiblia.com/icono-192.png" width="44" height="44" alt="" style="display:block;border:0;border-radius:14px"></td>
        <td class="texto" style="padding-left:12px;color:#10242f;$letra;font-size:21px;font-weight:800">Rollo Biblia</td></tr></table>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td class="papel texto" bgcolor="#ffffff" style="padding:28px 24px;border-radius:20px;background:#ffffff;color:#10242f;$letra;font-size:18px;line-height:1.4">
        <h1 style="margin:0 0 12px;font-size:27px;font-weight:800;line-height:1.1">{$h($titulo)}</h1>
        $cuerpo
        </td></tr></table>$pie
        </td></tr></table></td></tr></table></body></html>
        HTML;
}
// Brevo. Va también en texto plano, para quien lo lee así.
function mandarCorreo(string $para, string $asunto, string $titulo, array $partes, ?array $boton = null, ?string $pie = null): void {
    $texto = implode("\n\n", array_filter([$titulo, ...$partes, $boton ? "{$boton[0]}:\n{$boton[1]}" : null, $pie, 'Rollo Biblia']));
    $llave = getenv('ROLLO_BREVO') ?: trim((string) @file_get_contents(__DIR__ . '/../../datos/brevo.clave'));
    if ($llave === '') fallar(503, 'Por ahora no podemos enviar correos. Escribe a hola@rollobiblia.com');
    $r = @file_get_contents(getenv('ROLLO_BREVO_URL') ?: 'https://api.brevo.com/v3/smtp/email', false, stream_context_create(['http' => [
        'method' => 'POST', 'timeout' => 12, 'ignore_errors' => true,
        'header' => ['Content-Type: application/json', 'Accept: application/json', "api-key: $llave"],
        'content' => json_encode(['sender' => ['name' => 'Rollo Biblia', 'email' => 'cuentas@rollobiblia.com'], 'to' => [['email' => $para]], 'subject' => $asunto, 'textContent' => $texto, 'htmlContent' => correoHtml($titulo, $partes, $boton, $pie)]),
    ]]));
    if (!preg_match('/^HTTP\S* 2\d\d/', http_get_last_response_headers()[0] ?? '')) {
        error_log('Brevo: ' . substr((string) $r, 0, 300));
        fallar(502, 'No pudimos enviar el correo. Prueba en un momento');
    }
}

// Confirmar el correo. Los topes cuidan a quien no lo pidió y dejan lugar, en lo que Brevo permite por día, para recuperar contraseñas.
const CONFIRMAN = 150; // por día, entre todos
function mandarConfirmacion(array $u): void {
    limitar('confirmar|' . mb_strtolower($u['correo']), 3, 86400, 'Ya te enviamos varios correos hoy. Mira también en el correo no deseado');
    limitar('confirman', CONFIRMAN, 86400, 'Hoy no podemos enviar más correos. Prueba mañana');
    $codigo = bin2hex(random_bytes(32));
    correr('DELETE FROM confirmaciones WHERE usuario = ? OR vence < ?', [$u['id'], time()]);
    correr('INSERT INTO confirmaciones VALUES (?, ?, ?)', [hash('sha256', $codigo), $u['id'], time() + 3 * 86400]);
    mandarCorreo($u['correo'], 'Confirma tu correo en Rollo Biblia', 'Confirma tu correo',
        ["Alguien puso este correo en la cuenta @{$u['usuario']}. Si eres tú, confírmalo: con él vuelves a entrar si olvidas la contraseña.", 'El enlace sirve durante tres días.'],
        ['Confirmar mi correo', "https://rollobiblia.com/#correo=$codigo"], 'Si no fuiste tú, ignora este correo.');
}
// Después de responder, para no hacer esperar. Si no sale, se puede volver a pedir.
function confirmarDespues(int $id): void {
    $GLOBALS['despues'] = function () use ($id) { try { mandarConfirmacion(fila('SELECT * FROM usuarios WHERE id = ?', [$id])); } catch (Fallo $x) { error_log("Confirmar: {$x->getMessage()}"); } };
}

// El código de recuperación: dieciséis letras y números, sin los que se confunden al copiarlos a mano.
const LETRAS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
function nuevoRescate(): string {
    $c = '';
    for ($i = 0; $i < 16; $i++) $c .= LETRAS[random_int(0, 31)];
    return implode('-', str_split($c, 4));
}
function huellaRescate(string $c): string {
    return hash('sha256', strtr(preg_replace('/[^0-9A-Z]/', '', strtoupper($c)), ['O' => '0', 'I' => '1', 'L' => '1']));
}

// ── Avisos al teléfono (Web Push: RFC 8291 y 8292) ──
const EC = ['curve_name' => 'prime256v1', 'private_key_type' => OPENSSL_KEYTYPE_EC];
function b64(string $s): string { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); }
function deB64(string $s): string { return (string) base64_decode(strtr($s, '-_', '+/')); }
function punto(OpenSSLAsymmetricKey $k): string {
    $ec = openssl_pkey_get_details($k)['ec'];
    return "\x04" . str_pad($ec['x'], 32, "\0", STR_PAD_LEFT) . str_pad($ec['y'], 32, "\0", STR_PAD_LEFT);
}

// La llave con la que Rollo se identifica ante Apple, Google y Mozilla. Se crea sola la primera vez.
function llaveAvisos(): OpenSSLAsymmetricKey {
    $archivo = getenv('ROLLO_VAPID') ?: __DIR__ . '/../../datos/avisos.pem';
    if (!is_file($archivo)) {
        openssl_pkey_export(openssl_pkey_new(EC), $pem);
        $temporal = $archivo . bin2hex(random_bytes(4));
        file_put_contents($temporal, $pem);
        chmod($temporal, 0600);
        if (!@link($temporal, $archivo) && !is_file($archivo)) throw new RuntimeException('No se pudo guardar la llave de avisos');
        unlink($temporal);
    }
    return openssl_pkey_get_private(file_get_contents($archivo));
}

function cifrarAviso(string $texto, string $publica, string $secreto): string {
    $efimera = openssl_pkey_new(EC);
    $mia = punto($efimera);
    $suya = "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode(hex2bin('3059301306072a8648ce3d020106082a8648ce3d030107034200') . $publica), 64, "\n") . "-----END PUBLIC KEY-----\n";
    $comun = openssl_pkey_derive($suya, $efimera);
    if ($comun === false) throw new RuntimeException('Llave de aviso inválida');
    $ikm = hash_hkdf('sha256', $comun, 32, "WebPush: info\0$publica$mia", $secreto);
    $sal = random_bytes(16);
    $cifrado = openssl_encrypt("$texto\x02", 'aes-128-gcm', hash_hkdf('sha256', $ikm, 16, "Content-Encoding: aes128gcm\0", $sal),
        OPENSSL_RAW_DATA, hash_hkdf('sha256', $ikm, 12, "Content-Encoding: nonce\0", $sal), $marca);
    return $sal . pack('N', 4096) . chr(65) . $mia . $cifrado . $marca;
}

function credencial(string $destino, OpenSSLAsymmetricKey $llave): string {
    $p = parse_url($destino);
    $origen = "{$p['scheme']}://{$p['host']}" . (isset($p['port']) ? ":{$p['port']}" : '');
    $cuerpo = b64('{"typ":"JWT","alg":"ES256"}') . '.' . b64(json_encode(['aud' => $origen, 'exp' => time() + 43200, 'sub' => 'mailto:hola@rollobiblia.com'], JSON_UNESCAPED_SLASHES));
    return 'vapid t=' . firmar($cuerpo, $llave) . ', k=' . b64(punto($llave));
}
function firmar(string $cuerpo, OpenSSLAsymmetricKey $llave): string {
    openssl_sign($cuerpo, $der, $llave, OPENSSL_ALGO_SHA256);
    // OpenSSL firma en DER; aquí hacen falta los dos números pegados, de 32 bytes cada uno.
    $r = substr($der, 4, ord($der[3]));
    $s = substr($der, 6 + strlen($r));
    return "$cuerpo." . b64(str_pad(ltrim($r, "\0"), 32, "\0", STR_PAD_LEFT) . str_pad(ltrim($s, "\0"), 32, "\0", STR_PAD_LEFT));
}

// ── La app de iPhone (ios/): sus avisos van por APNs, con una llave de la cuenta de Apple. ──
// datos/apns.json: {"equipo": "…", "llave": "…"}, y al lado la llave, apns.p8. Sin eso, la app no ofrece avisos.
// El destino se guarda como «apns:<aparato>», o «apns-dev:<aparato>» si la app se instaló desde Xcode.
const DE_APPLE = '/^apns(-dev)?:([0-9a-f]{64,200})$/D';
function carpetaApple(): string { return getenv('ROLLO_APNS') ?: __DIR__ . '/../../datos'; }
function hayApple(): bool { return is_file(carpetaApple() . '/apns.json') && is_file(carpetaApple() . '/apns.p8'); }
function credencialApple(): string {
    // Apple rechaza a quien firma una nueva a cada rato: la misma sirve hasta una hora.
    $guardada = carpetaApple() . '/apns.jwt';
    if (is_file($guardada) && filemtime($guardada) > time() - 2400) return file_get_contents($guardada);
    $de = json_decode(file_get_contents(carpetaApple() . '/apns.json'), true);
    $llave = openssl_pkey_get_private(file_get_contents(carpetaApple() . '/apns.p8'));
    if (!$llave) throw new RuntimeException('La llave de Apple no se puede leer');
    $jwt = firmar(b64(json_encode(['alg' => 'ES256', 'kid' => $de['llave']])) . '.' . b64(json_encode(['iss' => $de['equipo'], 'iat' => time()])), $llave);
    $temporal = $guardada . bin2hex(random_bytes(4));
    file_put_contents($temporal, $jwt);
    chmod($temporal, 0600);
    rename($temporal, $guardada);
    return $jwt;
}
// El texto que se ve si el teléfono no llega a completarlo con el pasaje (ios/Completar).
function paraApple(array $a): array {
    $texto = $a['texto'] ?? 'Tienes un mensaje nuevo';
    if (isset($a['dia'])) [$titulo, $texto] = ['Pasaje de hoy', 'Ya está el de hoy'];
    elseif (isset($a['ref'])) $texto = rtrim($texto, ':') . (isset($a['dice']) ? "\n{$a['dice']}" : '');
    elseif (isset($a['dice'])) $texto = isset($a['solo']) ? $a['dice'] : "$texto: {$a['dice']}";
    $hilo = match (true) { isset($a['dia']) => 'dia', isset($a['eco']) => 'eco', isset($a['hoy']) => "hoy-{$a['hoy']}", isset($a['grupo']) => "grupo-{$a['grupo']}", isset($a['con']) => "chat-{$a['con']}", isset($a['lista']) => 'invitaciones', default => 'rollo' };
    $aps = ['alert' => ['title' => $titulo ?? $a['titulo'] ?? 'Rollo Biblia', 'body' => $texto], 'sound' => 'default', 'thread-id' => $hilo];
    if (isset($a['nuevos'])) $aps['badge'] = $a['nuevos'];
    if (isset($a['dia']) || isset($a['ref'])) $aps['mutable-content'] = 1;
    return ['aps' => $aps, 'rollo' => $a];
}
// Devuelve el estado como lo daría un navegador: 410 si el aparato ya no existe.
function empujarApple(string $destino, array $aviso, int $dura): int {
    if (!hayApple()) return 0;
    preg_match(DE_APPLE, $destino, $m);
    $prueba = getenv('ROLLO_APNS_PRUEBA');
    $c = curl_init(($prueba ?: 'https://api.' . ($m[1] ? 'sandbox.' : '') . 'push.apple.com') . "/3/device/$m[2]");
    curl_setopt_array($c, [
        CURLOPT_HTTP_VERSION => $prueba ? CURL_HTTP_VERSION_1_1 : CURL_HTTP_VERSION_2TLS, // Apple solo habla HTTP/2
        CURLOPT_POSTFIELDS => json_encode(paraApple($aviso), JSON_UNESCAPED_UNICODE),
        CURLOPT_HTTPHEADER => ['authorization: bearer ' . credencialApple(), 'apns-topic: com.rollobiblia.app', 'apns-push-type: alert', 'apns-priority: 10', 'apns-expiration: ' . (time() + $dura), 'content-type: application/json'],
        CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 6,
    ]);
    $razon = json_decode((string) curl_exec($c), true)['reason'] ?? curl_error($c);
    $estado = curl_getinfo($c, CURLINFO_RESPONSE_CODE);
    if ($razon) error_log("Aviso de Apple: $estado $razon");
    if ($razon === 'ExpiredProviderToken') @unlink(carpetaApple() . '/apns.jwt');
    return $razon === 'BadDeviceToken' ? 410 : $estado;
}

function destinoValido(string $d): bool {
    $prueba = getenv('ROLLO_AVISOS_PRUEBA');
    if ($prueba && str_starts_with($d, $prueba)) return true;
    return strlen($d) < 1000 && (bool) preg_match('#^https://(?:fcm\.googleapis\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/[\x21-\x7e]+$#D', $d);
}

// Un sticker de Rulo viaja como texto (src/datos/stickers.js); en el aviso no se muestra su código.
function esSticker(string $texto): bool { return (bool) preg_match('/^:rulo-[a-z]+:$/D', $texto); }

// Corre después de responder: quien envía no espera a Apple ni a Google.
// Lo que se escribe libremente va en 'dice', y solo a los aparatos que aceptaron mostrarlo.
function notificar(int $para, array $aviso): void {
    $aparatos = correr('SELECT a.* FROM avisos a JOIN sesiones s ON s.hash = a.sesion WHERE s.usuario_id = ? AND s.vista > ?', [$para, time() - 86400 * 180])->fetchAll();
    if (!$aparatos) return;
    $aviso['nuevos'] = fila('SELECT COUNT(*) n FROM mensajes m WHERE m.para = ? AND m.leido = 0 AND NOT EXISTS (SELECT 1 FROM bloqueos b WHERE b.de = m.para AND b.a = m.de)', [$para])['n']
        + fila('SELECT COUNT(*) n FROM invitaciones i JOIN aceptados x ON x.de = i.de AND x.a = i.a WHERE i.a = ? AND i.leida = 0 AND NOT (' . rechazada() . ') AND NOT EXISTS (SELECT 1 FROM bloqueos b WHERE b.de = i.a AND b.a = i.de)', [$para])['n']
        + array_sum(array_map(fn ($g) => $g['silencio'] ? 0 : $g['nuevos'], gruposDe($para)));
    if (isset($aviso['dice'])) $aviso['dice'] = mb_substr($aviso['dice'], 0, 240);
    empujar($aparatos, $aviso);
}
const JUNTOS = 50; // avisos que salen a la vez
function empujar(array $aparatos, array $aviso, int $dura = 259200): void {
    $llave = llaveAvisos();
    foreach (array_chunk($aparatos, JUNTOS) as $tanda) {
        $pedidos = [];
        foreach ($tanda as $a) {
            $suyo = $a['detalle'] ? $aviso : array_diff_key($aviso, ['dice' => 1, 'solo' => 1]);
            $texto = json_encode($suyo, JSON_UNESCAPED_UNICODE);
            try {
                if (preg_match(DE_APPLE, $a['destino'])) { // la app de iPhone: van por Apple, de a uno
                    if (empujarApple($a['destino'], $suyo, $dura) === 410) correr('DELETE FROM avisos WHERE destino = ?', [$a['destino']]);
                    continue;
                }
                $pedidos[$a['destino']] = [
                    ['Authorization: ' . credencial($a['destino'], $llave), 'Content-Encoding: aes128gcm', 'Content-Type: application/octet-stream', "TTL: $dura", 'Urgency: high'],
                    cifrarAviso($texto, deB64($a['publica']), deB64($a['secreto'])),
                ];
            } catch (Throwable $x) { error_log("Aviso: {$x->getMessage()}"); }
        }
        foreach (mandarJuntos($pedidos) as $destino => $estado) {
            if ($estado === 404 || $estado === 410) correr('DELETE FROM avisos WHERE destino = ?', [$destino]); // ya no existe
            elseif ($estado < 200 || $estado > 299) error_log("Aviso: $estado de " . parse_url($destino, PHP_URL_HOST));
        }
    }
}
// Cada pedido es [cabeceras, cuerpo], por dirección. Devuelve con qué código respondió cada una; 0 si no respondió.
function mandarJuntos(array $pedidos): array {
    $estados = [];
    if (!function_exists('curl_multi_init')) { // sin la extensión curl, de a uno
        foreach ($pedidos as $destino => [$cabeceras, $cuerpo]) {
            http_clear_last_response_headers();
            @file_get_contents($destino, false, stream_context_create(['http' => ['method' => 'POST', 'timeout' => 6, 'ignore_errors' => true, 'follow_location' => 0, 'header' => $cabeceras, 'content' => $cuerpo]]));
            $estados[$destino] = (int) (explode(' ', http_get_last_response_headers()[0] ?? '')[1] ?? 0);
        }
        return $estados;
    }
    $varios = curl_multi_init();
    $hilos = [];
    foreach ($pedidos as $destino => [$cabeceras, $cuerpo]) {
        $hilos[$destino] = $c = curl_init($destino);
        curl_setopt_array($c, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $cuerpo, CURLOPT_HTTPHEADER => $cabeceras, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 6]);
        curl_multi_add_handle($varios, $c);
    }
    do {
        $bien = curl_multi_exec($varios, $quedan) === CURLM_OK;
        if ($bien && $quedan) curl_multi_select($varios, 1);
    } while ($bien && $quedan);
    foreach ($hilos as $destino => $c) {
        $estados[$destino] = curl_getinfo($c, CURLINFO_RESPONSE_CODE);
        curl_multi_remove_handle($varios, $c);
    }
    return $estados;
}
// De qué versión de la Biblia era la tarjeta.
function versionDe(?string $vista): ?string { return $vista ? explode('.', $vista)[3] ?? null : null; }
$despues = null;

function abrirSesion(array $u): array {
    $token = bin2hex(random_bytes(32));
    correr('INSERT INTO sesiones VALUES (?, ?, ?)', [hash('sha256', $token), $u['id'], time()]);
    return ['token' => $token, 'yo' => propio($u)];
}

// Con contraseña nueva: se cierra lo que estaba abierto y se entra.
function entrarDeNuevo(int $id): array {
    correr('DELETE FROM recuperos WHERE usuario_id = ?', [$id]);
    correr('DELETE FROM sesiones WHERE usuario_id = ?', [$id]);
    return abrirSesion(fila('SELECT * FROM usuarios WHERE id = ?', [$id]));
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
    if (!$u || $u['id'] === $yo['id'] || $u['suspendido']) fallar(404, 'No hay nadie con ese usuario');
    return $u;
}
function acepta(int $de, int $a): bool { return (bool) fila('SELECT 1 FROM aceptados WHERE de = ? AND a = ?', [$de, $a]); }
function aceptar(int $de, int $a): void { correr('INSERT OR IGNORE INTO aceptados VALUES (?, ?)', [$de, $a]); }
// Yo digo que sí a quien me invitó. Si había rechazado antes, la conversación vuelve a la lista.
function hacerseAmigos(array $yo, array $o): void {
    $faltaba = !acepta($yo['id'], $o['id']);
    aceptar($yo['id'], $o['id']);
    correr('UPDATE invitaciones SET leida = 1, rechazada = NULL, rechazos = 0, nota = \'\' WHERE de = ? AND a = ?', [$o['id'], $yo['id']]);
    if (!$faltaba || !acepta($o['id'], $yo['id'])) return;
    juntarse($yo['id'], $o['id']);
    correr('DELETE FROM ocultos WHERE (de = :yo AND a = :otro) OR (de = :otro AND a = :yo AND hasta = 0)', ['yo' => $yo['id'], 'otro' => $o['id']]);
    correr('UPDATE invitaciones SET t = ?, aceptada = 1 WHERE de = ? AND a = ?', [time(), $o['id'], $yo['id']]);
    $GLOBALS['despues'] = fn () => notificar($o['id'], ['con' => $yo['usuario'], 'titulo' => $yo['nombre'], 'texto' => 'Te aceptó. Ya pueden escribirse']);
}
const ESPERA = 30 * 86400; // entre una invitación y la segunda, y desde que la rechazaron
const POR_DIA = 30;
// Si a quien la recibió no hay que mostrársela. La segunda vuelve a verse a los 30 días del primer rechazo; después de dos, nunca más.
function rechazada(?int $ahora = null): string { return 'i.rechazos > 0 AND NOT (i.rechazos = 1 AND i.segunda = 1 AND i.rechazada <= ' . (($ahora ?? time()) - ESPERA) . ')'; }
function llego(int $de, int $a): bool { return (bool) fila('SELECT 1 FROM invitaciones i WHERE i.de = ? AND i.a = ? AND NOT (' . rechazada() . ')', [$de, $a]); }
// Si puedo mandarla por segunda vez. Depende solo de cuándo la mandé: si mirara el rechazo, lo contaría.
function otraVez(int $de, int $a): bool {
    return acepta($de, $a) && !acepta($a, $de) && fila('SELECT 1 FROM invitaciones WHERE de = ? AND a = ? AND segunda = 0 AND t <= ?', [$de, $a, time() - ESPERA]);
}
// Lo que escribe quien invita para que lo reconozcan. Lo lee alguien que todavía no lo aceptó:
// una línea corta, sin insultos y sin cómo seguir la charla en otro lado.
function notaDe(array $e): string {
    $nota = trim(preg_replace('/[\s\p{Cc}\x{200B}\x{200E}\x{200F}\x{202A}-\x{202E}\x{2066}-\x{2069}]+/u', ' ', campo($e, 'nota', 80)));
    limpio($nota);
    if (preg_match('~@|://|www\.|\.\p{L}{2,}/|[\p{L}\d]\.(?:com|net|org|info|app|link|xyz|gg|ly|online|site)(?!\p{L})|\d(?:[\s().+-]*\d){5}~iu', $nota)) fallar(400, 'Cuéntale quién eres sin enlaces, teléfonos ni usuarios de otras apps');
    return $nota;
}
function notaPara(int $de, int $a): ?string { return acepta($de, $a) && !acepta($a, $de) ? (fila('SELECT nota FROM invitaciones WHERE de = ? AND a = ?', [$de, $a])['nota'] ?? '') ?: null : null; }
// Deja la invitación mandada y dice si hay que avisarle a la otra persona. Quien invita recibe siempre la misma respuesta.
function mandarInvitacion(int $de, int $a, string $nota = ''): bool {
    limitar("nuevos|$de", POR_DIA, 86400, 'Ya enviaste muchas invitaciones hoy. Prueba mañana');
    aceptar($de, $a);
    if (correr('INSERT OR IGNORE INTO invitaciones (de, a, t, nota) VALUES (?, ?, ?, ?)', [$de, $a, time(), $nota])->rowCount()) return true;
    if ($nota !== '') correr('UPDATE invitaciones SET nota = ? WHERE de = ? AND a = ?', [$nota, $de, $a]);
    // Ya la había mandado. Antes de los 30 días, o si ya fueron dos, queda como estaba.
    return correr('UPDATE invitaciones SET segunda = 1, t = ?, leida = 0 WHERE de = ? AND a = ? AND segunda = 0 AND t <= ?', [time(), $de, $a, time() - ESPERA])->rowCount() && llego($de, $a);
}
// El código que se muestra en persona: conecta sin esperar a que lo acepten. Dura poco y sirve para varios.
// Quien lo abre recibe un pase propio, de un solo uso y que dura más, por si primero tiene que crear su cuenta.
const CODIGO = 300;
const PASE = 3600;
const POR_CODIGO = 60;
function nuevoCodigo(int $de, int $dura, bool $pase): array {
    correr('DELETE FROM codigos WHERE vence <= ?', [time()]);
    $codigo = b64(random_bytes(16));
    correr('INSERT INTO codigos (hash, usuario, vence, pase) VALUES (?, ?, ?, ?)', [hash('sha256', $codigo), $de, time() + $dura, (int) $pase]);
    return ['codigo' => $codigo, 'dura' => $dura];
}
// Lo mostró uno y lo confirmó el otro: los dos aceptaron, aunque antes alguno hubiera rechazado.
function conectar(array $yo, array $o): void {
    juntarse($yo['id'], $o['id']);
    aceptar($yo['id'], $o['id']);
    aceptar($o['id'], $yo['id']);
    correr('DELETE FROM ocultos WHERE (de = :yo AND a = :otro) OR (de = :otro AND a = :yo)', ['yo' => $yo['id'], 'otro' => $o['id']]);
    correr('UPDATE invitaciones SET leida = 1, rechazada = NULL, rechazos = 0, nota = \'\' WHERE de = ? AND a = ?', [$o['id'], $yo['id']]);
    // Sin leer: así también se ve en la lista de quien lo mostró.
    correr('INSERT INTO invitaciones (de, a, t) VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET t = excluded.t, leida = 0, rechazada = NULL, rechazos = 0, nota = \'\'', [$yo['id'], $o['id'], time()]);
    $GLOBALS['despues'] = fn () => notificar($o['id'], ['con' => $yo['usuario'], 'titulo' => $yo['nombre'], 'texto' => 'Se conectó contigo con tu código. Ya pueden escribirse']);
}
// Grupos. En «miembros»: 'invitado' todavía no aceptó, 'dentro' lee y escribe, 'fuera' se fue o lo sacaron.
// Quien rechaza sigue figurando como invitado para los demás: así no se sabe.
const EN_GRUPO = 30;
function juntarse(int $a, int $b): void { correr('DELETE FROM separados WHERE (de = :a AND a = :b) OR (de = :b AND a = :a)', ['a' => $a, 'b' => $b]); }
// Dos que se bloquearon o dejaron de ser amigos: en el grupo ninguno ve lo del otro.
function seOcultan(int $yo, string $otro): string {
    return "(EXISTS (SELECT 1 FROM bloqueos z WHERE (z.de = $yo AND z.a = $otro) OR (z.de = $otro AND z.a = $yo)) OR EXISTS (SELECT 1 FROM separados z WHERE (z.de = $yo AND z.a = $otro) OR (z.de = $otro AND z.a = $yo)))";
}
// La invitación se ve mientras siga siendo de un amigo.
const LLEGO_AL_GRUPO = "m.estado = 'invitado' AND m.rechazada IS NULL AND EXISTS (SELECT 1 FROM aceptados x WHERE x.de = g.dueno AND x.a = m.usuario) AND EXISTS (SELECT 1 FROM aceptados x WHERE x.de = m.usuario AND x.a = g.dueno)";
// El grupo, si quien pregunta está dentro o, cuando alcanza, si lo invitaron.
function grupo(array $e, int $yo, bool $invitado = false): array {
    $g = is_int($e['id'] ?? null) ? fila("SELECT g.*, m.estado, m.desde, m.silencio FROM grupos g JOIN miembros m ON m.grupo = g.id WHERE g.id = ? AND m.usuario = ? AND (m.estado = 'dentro'" . ($invitado ? ' OR (' . LLEGO_AL_GRUPO . ')' : '') . ')', [$e['id'], $yo]) : null;
    return $g ?? fallar(404, 'Ese grupo ya no está en tu lista');
}
function grupoMio(array $e, int $yo): array {
    $g = grupo($e, $yo);
    if ($g['dueno'] !== $yo) fallar(403, 'Solo quien administra el grupo puede hacer eso');
    return $g;
}
function nombreGrupo(array $e): string {
    $n = trim(preg_replace('/[\s\p{Cc}\x{200B}\x{200E}\x{200F}\x{202A}-\x{202E}\x{2066}-\x{2069}]+/u', ' ', campo($e, 'nombre', 40)));
    if ($n === '') fallar(400, 'Ponle un nombre al grupo');
    limpio($n);
    return $n;
}
function amigosPara(array $e, int $yo): array {
    $con = $e['con'] ?? null;
    if (!is_array($con) || !$con || count($con) >= EN_GRUPO) fallar(400, 'Elige a quién invitar');
    $amigos = [];
    foreach ($con as $u) {
        $o = is_string($u) ? fila('SELECT * FROM usuarios WHERE usuario = ? AND suspendido = 0', [mb_strtolower($u)]) : null;
        if (!$o || !acepta($yo, $o['id']) || !acepta($o['id'], $yo)) fallar(403, 'Solo puedes invitar a tus amigos');
        $amigos[$o['id']] = $o;
    }
    return $amigos;
}
// Devuelve a quiénes no se puede volver a invitar porque se fueron. Si alguien rechazó, no se dice: queda pendiente y no le llega.
function invitarAGrupo(int $grupo, array $yo, array $amigos): array {
    $estan = array_column(correr('SELECT * FROM miembros WHERE grupo = ?', [$grupo])->fetchAll(), null, 'usuario');
    $amigos = array_filter($amigos, fn ($o) => ($estan[$o['id']]['estado'] ?? 'fuera') === 'fuera');
    if (count(array_filter($estan, fn ($m) => $m['estado'] !== 'fuera')) + count($amigos) > EN_GRUPO) fallar(400, 'En un grupo entran hasta ' . EN_GRUPO . ' personas');
    $no = $avisar = [];
    foreach ($amigos as $o) {
        $m = $estan[$o['id']] ?? ['rechazos' => 0, 'rechazada' => null, 'salio' => 0, 't' => 0];
        $espera = $m['rechazos'] > 1 || ($m['rechazada'] !== null && $m['rechazada'] > time() - ESPERA);
        if ($espera && $m['salio']) { $no[] = $o['usuario']; continue; }
        limitar("grupoInvita|{$yo['id']}", 60, 86400, 'Ya invitaste a muchas personas hoy. Prueba mañana');
        correr("INSERT INTO miembros (grupo, usuario, estado, t) VALUES (:g, :u, 'invitado', :t) ON CONFLICT DO UPDATE SET estado = 'invitado', t = :t, visto = 0, silencio = 0, salio = 0, rechazada = :r",
            ['g' => $grupo, 'u' => $o['id'], 't' => time(), 'r' => $espera ? $m['rechazada'] ?? time() : null]);
        if (!$espera && $m['t'] < time() - 86400) $avisar[] = $o['id']; // sacarlo e invitarlo de nuevo no sirve para insistir
    }
    $GLOBALS['despues'] = function () use ($avisar, $yo, $grupo) { foreach ($avisar as $a) notificar($a, ['grupo' => $grupo, 'titulo' => $yo['nombre'], 'texto' => 'Te invitó a un grupo. Mira quiénes están']); };
    return $no;
}
function dejarGrupo(array $g, int $yo): void {
    if ($g['estado'] === 'invitado') correr('UPDATE miembros SET rechazada = ?, rechazos = rechazos + 1 WHERE grupo = ? AND usuario = ?', [time(), $g['id'], $yo]);
    else correr("UPDATE miembros SET estado = 'fuera', salio = 1, rechazada = ?, rechazos = rechazos + 1 WHERE grupo = ? AND usuario = ?", [time(), $g['id'], $yo]);
    ordenarGrupos();
}
// El grupo pasa a quien está hace más tiempo. Las invitaciones pendientes eran de quien se fue. Sin nadie dentro, se borra.
function ordenarGrupos(): void {
    correr("DELETE FROM grupos WHERE NOT EXISTS (SELECT 1 FROM miembros WHERE grupo = grupos.id AND estado = 'dentro')");
    foreach (correr("SELECT g.id FROM grupos g WHERE NOT EXISTS (SELECT 1 FROM miembros m JOIN usuarios u ON u.id = m.usuario WHERE m.grupo = g.id AND m.usuario = g.dueno AND m.estado = 'dentro' AND u.suspendido = 0)")->fetchAll(PDO::FETCH_COLUMN) as $g) {
        $sigue = fila("SELECT m.usuario FROM miembros m JOIN usuarios u ON u.id = m.usuario WHERE m.grupo = ? AND m.estado = 'dentro' AND u.suspendido = 0 ORDER BY m.t, m.usuario LIMIT 1", [$g]);
        if (!$sigue) continue;
        correr('UPDATE grupos SET dueno = ? WHERE id = ?', [$sigue['usuario'], $g]);
        correr("UPDATE miembros SET estado = 'fuera' WHERE grupo = ? AND estado = 'invitado'", [$g]);
    }
}
// Para la lista de Mensajes. De una invitación se dice el nombre del grupo, quién invita y quiénes ya entraron.
function gruposDe(int $yo): array {
    return array_map(function ($g) use ($yo) {
        $r = ['id' => $g['id'], 'nombre' => $g['nombre'], 'estado' => $g['estado'], 'silencio' => (bool) $g['silencio'], 't' => $g['t'], 'mio' => $g['dueno'] === $yo];
        // Las tres primeras personas, sin contarse, y cuántas son.
        $otros = correr("SELECT u.usuario, u.nombre, COUNT(*) OVER () AS n FROM miembros m JOIN usuarios u ON u.id = m.usuario WHERE m.grupo = ? AND m.estado = 'dentro' AND m.usuario <> ? AND u.suspendido = 0 ORDER BY m.usuario = ? DESC, m.t, u.id LIMIT 3", [$g['id'], $yo, $g['dueno']])->fetchAll();
        $r += ['otros' => $otros[0]['n'] ?? 0, 'gente' => array_map(fn ($o) => ['usuario' => $o['usuario'], 'nombre' => $o['nombre']], $otros)];
        if ($g['estado'] === 'invitado') return $r + ['de' => ['usuario' => $g['usuario'], 'nombre' => $g['quien']], 'nuevos' => $g['visto'] ? 0 : 1];
        $seVen = 'FROM dichos d JOIN usuarios u ON u.id = d.de WHERE d.grupo = ? AND d.id > ? AND u.suspendido = 0 AND NOT ' . seOcultan($yo, 'd.de');
        $u = fila("SELECT d.texto, d.ref, d.t, d.de, u.nombre $seVen ORDER BY d.id DESC LIMIT 1", [$g['id'], $g['desde']]);
        return ['t' => $u['t'] ?? $g['t']] + $r + ['ultimo' => $u ? ['texto' => $u['texto'], 'ref' => $u['ref'], 'mio' => $u['de'] === $yo, 'quien' => $u['nombre']] : null,
            'nuevos' => fila("SELECT COUNT(*) n $seVen AND d.de <> ?", [$g['id'], max($g['desde'], $g['leido']), $yo])['n']];
    }, correr("SELECT g.id, g.nombre, g.dueno, m.estado, m.silencio, m.t, m.visto, m.desde, m.leido, u.usuario, u.nombre AS quien FROM miembros m JOIN grupos g ON g.id = m.grupo LEFT JOIN usuarios u ON u.id = g.dueno
        WHERE m.usuario = ? AND (m.estado = 'dentro' OR (" . LLEGO_AL_GRUPO . ' AND u.suspendido = 0)) LIMIT 100', [$yo])->fetchAll());
}
// Lo que esta persona puede ver de un grupo: desde que entró, y sin quienes no se ven con ella.
function dicho(array $g, int $yo, mixed $m): ?array {
    return is_int($m) ? fila('SELECT d.*, u.usuario, u.nombre, u.bio FROM dichos d JOIN usuarios u ON u.id = d.de WHERE d.id = ? AND d.grupo = ? AND d.id > ? AND u.suspendido = 0 AND NOT ' . seOcultan($yo, 'd.de'), [$m, $g['id'], $g['desde']]) : null;
}
function estado(bool $mia, bool $suya): string { return $mia ? ($suya ? 'amigos' : 'enviada') : ($suya ? 'recibida' : 'nueva'); }
// Una lectura es de dos, y solo mientras sigan siendo amigos.
function lecturaDe(array $e, int $yo): array {
    $l = is_int($e['id'] ?? null) ? fila('SELECT * FROM lecturas WHERE id = :id AND (a = :yo OR b = :yo)', ['id' => $e['id'], 'yo' => $yo]) : null;
    if (!$l) fallar(404, 'Esa lectura ya no está');
    $o = fila('SELECT * FROM usuarios WHERE id = ?', [$l['a'] === $yo ? $l['b'] : $l['a']]);
    if (!acepta($yo, $o['id']) || !acepta($o['id'], $yo)) fallar(403, 'Esa lectura ya no está');
    return [$l, $o];
}
function lectura(array $e, int $yo): array {
    [$l, $o] = lecturaDe($e, $yo);
    $mias = $suyas = [];
    foreach (correr('SELECT usuario, dia, frase FROM avances WHERE lectura = ? ORDER BY dia', [$l['id']])->fetchAll() as $a) {
        if ($a['usuario'] === $yo) $mias[$a['dia']] = $a['frase'];
        else $suyas[$a['dia']] = $a['frase'];
    }
    // Primero el texto: lo que escribió la otra persona se ve después de leer ese capítulo.
    // Sí se dice si hay una frase esperando, para no prometer lo que no existe.
    $dejo = [];
    foreach ($suyas as $dia => $f) if (!isset($mias[$dia])) { if ($f !== '') $dejo[] = $dia; $suyas[$dia] = null; }
    return ['id' => $l['id'], 'plan' => $l['plan'], 'persona' => visto($o, 'amigos'), 'mias' => (object) $mias, 'suyas' => (object) $suyas, 'dejo' => $dejo];
}
// La foto y la bio son para quien ya fue aceptado.
function visto(array $u, string $estado): array {
    $p = ficha($u);
    return $estado === 'amigos' ? $p : ['foto' => null, 'portada' => null, 'color' => null, 'bio' => '', 'fijados' => []] + $p;
}

// Los temas que sigue y por dónde va leyendo: de cada cosa vale lo último que hizo, en el dispositivo que sea.
function seguir(int $id, mixed $mio, int $tope): object {
    if (!is_array($mio)) $mio = [];
    $sigue = json_decode(fila('SELECT sigue FROM usuarios WHERE id = ?', [$id])['sigue'], true) ?: [];
    $antes = $sigue;
    foreach (['temas', 'lugar'] as $que) {
        if (!isset($mio[$que])) continue;
        $t = $mio[$que]['t'] ?? null;
        $v = $mio[$que]['v'] ?? null;
        $bien = is_int($t) && $t > 0 && is_array($v) && ($que === 'temas'
            ? array_is_list($v) && count($v) <= 30 && !array_filter($v, fn ($x) => !is_string($x) || !preg_match('/^[a-z]{2,20}$/D', $x))
            : is_string($v['libro'] ?? null) && preg_match('/^[0-9A-Z]{3}$/D', $v['libro']) && is_int($v['cap'] ?? null) && is_int($v['ver'] ?? null) && min($v['cap'], $v['ver']) > 0 && max($v['cap'], $v['ver']) < 200);
        if (!$bien) fallar(400, 'Datos incompletos');
        if ($que === 'lugar') $v = ['libro' => $v['libro'], 'cap' => $v['cap'], 'ver' => $v['ver']];
        if ($t > ($sigue[$que]['t'] ?? 0)) $sigue[$que] = ['v' => $v, 't' => min($t, $tope)];
    }
    if ($sigue !== $antes) correr('UPDATE usuarios SET sigue = ? WHERE id = ?', [json_encode($sigue), $id]);
    return (object) $sigue;
}

// Los días en que terminó un capítulo, para su racha. Solo se suman, y nadie más los ve.
function dias(int $id, mixed $nuevos): array {
    $nuevos ??= [];
    if (!is_array($nuevos) || count($nuevos) > 1500) fallar(400, 'Datos incompletos');
    $tope = date('Y-m-d', time() + 2 * 86400); // el día es el del teléfono, que puede ir adelantado
    foreach ($nuevos as $d) if (!is_string($d) || !preg_match('/^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/D', $d) || $d > $tope) fallar(400, 'Datos incompletos');
    if ($nuevos) {
        bd()->beginTransaction();
        foreach ($nuevos as $d) correr('INSERT OR IGNORE INTO dias VALUES (?, ?)', [$id, $d]);
        if (fila('SELECT COUNT(*) n FROM dias WHERE usuario = ?', [$id])['n'] > 6000) { bd()->rollBack(); fallar(400, 'Datos incompletos'); }
        bd()->commit();
    }
    return correr('SELECT dia FROM dias WHERE usuario = ?', [$id])->fetchAll(PDO::FETCH_COLUMN);
}

// Los capítulos leídos solo se suman: lo leído en un dispositivo vale en todos.
function leidos(int $id, mixed $nuevos): array {
    $nuevos ??= [];
    if (!is_array($nuevos) || count($nuevos) > 1300) fallar(400, 'Datos incompletos');
    foreach ($nuevos as $c) if (!is_string($c) || !preg_match('/^[0-9A-Z]{3}\.([1-9]\d?|1[0-4]\d|150)$/D', $c)) fallar(400, 'Datos incompletos');
    if ($nuevos) {
        bd()->beginTransaction();
        foreach ($nuevos as $c) correr('INSERT OR IGNORE INTO leidos VALUES (?, ?)', [$id, $c]);
        if (fila('SELECT COUNT(*) n FROM leidos WHERE usuario = ?', [$id])['n'] > 2000) { bd()->rollBack(); fallar(400, 'Datos incompletos'); }
        bd()->commit();
    }
    return correr('SELECT capitulo FROM leidos WHERE usuario = ?', [$id])->fetchAll(PDO::FETCH_COLUMN);
}

// Lo delicado pide la contraseña otra vez.
function comprobar(array $e, array $yo): void {
    limitar("comprobar|{$yo['id']}", 10, 900);
    if (!is_string($e['clave'] ?? null) || !password_verify($e['clave'], $yo['clave'])) fallar(403, 'La contraseña no coincide');
}
function bloquear(int $de, int $a): void {
    correr('INSERT OR IGNORE INTO bloqueos (de, a, aceptaba) VALUES (?, ?, ?)', [$de, $a, (int) acepta($de, $a)]);
    correr('DELETE FROM aceptados WHERE de = ? AND a = ?', [$de, $a]);
}
// El correo dice que hay una denuncia y de quién, sin los mensajes: eso se lee en el servidor.
function avisarDenuncia(array $d): void {
    $motivo = ['acoso' => 'acoso o amenazas', 'sexual' => 'algo sexual', 'suplantacion' => 'se hace pasar por otra persona', 'otro' => 'otra cosa'][$d['motivo']];
    mandarCorreo('hola@rollobiblia.com', "Denuncia {$d['id']} en Rollo Biblia: $motivo", "Llegó la denuncia {$d['id']}", [
        "Motivo: $motivo\nDe: @{$d['quien']}\nContra: @{$d['contra']}",
        "@{$d['quien']} ya no recibe nada de esa persona. Falta que la revises.",
        'Para leerla, en el servidor:', "sudo -u rollo php8.5 /home/rollo/denuncias.php ver {$d['id']}",
        'Para cerrar esa cuenta:', "sudo -u rollo php8.5 /home/rollo/denuncias.php suspender {$d['contra']}",
    ]);
    correr('UPDATE denuncias SET avisada = 1 WHERE id = ?', [$d['id']]);
}
function bloqueado(int $de, int $a): bool { return (bool) fila('SELECT 1 FROM bloqueos WHERE de = ? AND a = ?', [$de, $a]); }

// El pasaje de hoy con amigos. Cuál es lo sabe la app, y «hoy» es el de cada uno: se acepta un día de diferencia.
function pasajeDe(array $e): array {
    $dia = $e['dia'] ?? null; $ref = $e['ref'] ?? null;
    if (!is_string($dia) || !in_array($dia, array_map(fn ($d) => gmdate('Y-m-d', time() + $d * 86400), [-1, 0, 1]), true) || !is_string($ref) || !preg_match(REF, $ref)) fallar(400, 'Ese ya no es el pasaje de hoy');
    return [$dia, $ref];
}
// Lo que marcaron los amigos en ese pasaje, en el orden en que respondieron.
function ecosDe(int $yo, string $dia, string $ref): array {
    return correr('SELECT u.id, u.usuario, u.nombre, u.foto, u.color, h.marca, h.frase, h.t, (SELECT gesto FROM gestos WHERE a = h.usuario AND dia = h.dia AND de = :yo) AS mia
        FROM ecos h JOIN usuarios u ON u.id = h.usuario JOIN aceptados x ON x.de = :yo AND x.a = u.id JOIN aceptados y ON y.de = u.id AND y.a = :yo
        WHERE h.dia = :dia AND h.ref = :ref AND u.suspendido = 0 AND NOT EXISTS (SELECT 1 FROM bloqueos WHERE (de = :yo AND a = u.id) OR (de = u.id AND a = :yo))
        ORDER BY h.t, u.id LIMIT 100', ['yo' => $yo, 'dia' => $dia, 'ref' => $ref])->fetchAll();
}
// Primero cada uno con el pasaje: antes de responder se sabe quién respondió, no qué.
function ecos(int $yo, string $dia, string $ref): array {
    $mio = fila('SELECT marca, frase FROM ecos WHERE usuario = ? AND dia = ? AND ref = ?', [$yo, $dia, $ref]);
    if ($mio) $mio['gestos'] = correr('SELECT u.usuario, u.nombre, g.gesto FROM gestos g JOIN usuarios u ON u.id = g.de JOIN aceptados x ON x.de = g.a AND x.a = g.de JOIN aceptados y ON y.de = g.de AND y.a = g.a
        WHERE g.a = ? AND g.dia = ? AND u.suspendido = 0', [$yo, $dia])->fetchAll();
    $quita = ['id' => 1] + ($mio ? [] : ['marca' => 1, 'frase' => 1, 'mia' => 1]);
    return ['mio' => $mio, 'ecos' => array_map(fn ($h) => array_diff_key($h, $quita), ecosDe($yo, $dia, $ref))];
}

function atender(array $e, string $ip): array {
    $accion = $e['accion'] ?? '';
    if ($accion === 'visita') {
        // Solo suma uno al total del día. No se anota quién ni desde dónde; el tope es por si alguien la llama sin parar.
        if (!in_array($e['red'] ?? null, REDES, true)) fallar(400, 'Datos incompletos');
        correr('INSERT INTO visitas VALUES (?, ?, ?, 1) ON CONFLICT (dia, red, vuelve) DO UPDATE SET n = n + 1 WHERE n < 100000', [gmdate('Y-m-d'), $e['red'], empty($e['vuelve']) ? 0 : 1]);
        return [];
    }
    if ($accion === 'abrirCodigo') {
        // Sin cuenta todavía. Si venció o no existe, no hay pase y queda la invitación de siempre.
        limitar("codigo|$ip", 600, 3600);
        $h = hash('sha256', campo($e, 'codigo', 40));
        $u = fila('SELECT u.id FROM codigos c JOIN usuarios u ON u.id = c.usuario WHERE c.hash = ? AND u.usuario = ? AND c.pase = 0 AND c.vence > ? AND u.suspendido = 0', [$h, nombreUsuario($e, 'con'), time()]);
        if (!$u || !correr('UPDATE codigos SET usos = usos + 1 WHERE hash = ? AND usos < ?', [$h, POR_CODIGO])->rowCount()) return ['pase' => null];
        $p = nuevoCodigo($u['id'], PASE, true);
        return ['pase' => $p['codigo'], 'dura' => $p['dura']];
    }
    if ($accion === 'registro') {
        $usuario = nombreUsuario($e, 'usuario');
        $nombre = campo($e, 'nombre', 40);
        if (!preg_match('/^[a-z0-9._]{3,20}$/D', $usuario)) fallar(400, 'El usuario lleva de 3 a 20 letras sin tilde, números, puntos o guiones bajos');
        if ($nombre === '') fallar(400, 'Escribe tu nombre');
        limpio($usuario, $nombre);
        if (empty($e['edad'])) fallar(400, 'Para tener cuenta hay que tener 13 años o más y aceptar los términos y el aviso de privacidad');
        $correo = correo($e);
        // Una iglesia o un colegio salen todos por la misma dirección: el tope es para robots, no para un grupo.
        // Un usuario ya ocupado gasta de otra cuenta, así equivocarse de nombre no deja afuera a los demás.
        if (fila('SELECT 1 FROM usuarios WHERE usuario = ?', [$usuario])) {
            limitar("ocupado|$ip", 150, 3600);
            fallar(409, 'Ese usuario ya está en uso. Prueba con otro');
        }
        $clave = claveNueva($e, 'clave');
        limitar("registro|$ip", 80, 3600);
        // La app pide elegir correo o código. Aquí no se exige: las versiones ya instaladas no lo preguntan.
        $codigo = empty($e['rescate']) ? null : nuevoRescate();
        try {
            correr('INSERT INTO usuarios (usuario, nombre, clave, correo, rescate, creado, terminos) VALUES (?, ?, ?, ?, ?, ?, ?)', [$usuario, $nombre, $clave, $correo, $codigo ? huellaRescate($codigo) : null, time(), TERMINOS]);
        } catch (PDOException $x) {
            if ($x->getCode() === '23000') fallar(409, 'Ese usuario ya está en uso. Prueba con otro');
            throw $x;
        }
        $u = fila('SELECT * FROM usuarios WHERE usuario = ?', [$usuario]);
        if ($correo) confirmarDespues($u['id']);
        return abrirSesion($u) + ($codigo ? ['codigo' => $codigo] : []);
    }
    if ($accion === 'entrar') {
        $usuario = usuarioOCorreo($e);
        limitar("entrar|$ip", 60, 900);
        limitar("entrar|$usuario", 10, 900);
        $clave = is_string($e['clave'] ?? null) ? $e['clave'] : '';
        // Se verifica siempre algo, para que el tiempo no diga si el usuario existe.
        $nadie = ['clave' => '$2y$12$abcdefghijklmnopqrstuuWm9Zp0Zt0oZr8Qe0o1mX8p5m1Q0n9lK'];
        $u = null;
        foreach (cuentasDe($usuario) ?: [$nadie] as $c) if (password_verify($clave, $c['clave']) && isset($c['id'])) { $u = $c; break; }
        if (!$u) fallar(403, 'El usuario o la contraseña no coinciden');
        if ($u['suspendido']) fallar(403, 'Esta cuenta está suspendida. Escribe a hola@rollobiblia.com');
        correr('DELETE FROM intentos WHERE clave = ?', ["entrar|$usuario"]);
        // Entrar bien no cuenta: solo suman los intentos fallidos.
        correr('DELETE FROM intentos WHERE rowid = (SELECT MAX(rowid) FROM intentos WHERE clave = ?)', ["entrar|$ip"]);
        return abrirSesion($u);
    }

    if ($accion === 'recuperar') {
        $usuario = usuarioOCorreo($e);
        limitar("recuperar|$ip", 10, 3600);
        limitar("recuperar|$usuario", 3, 3600);
        foreach (cuentasDe($usuario) as $u) {
            if (!$u['correo']) continue;
            $codigo = bin2hex(random_bytes(32));
            correr('DELETE FROM recuperos WHERE usuario_id = ? OR vence < ?', [$u['id'], time()]);
            correr('INSERT INTO recuperos VALUES (?, ?, ?)', [hash('sha256', $codigo), $u['id'], time() + 3600]);
            mandarCorreo($u['correo'], 'Tu nueva contraseña de Rollo Biblia', 'Elige una contraseña nueva',
                ["Pediste una contraseña nueva para @{$u['usuario']}.", 'El enlace sirve durante una hora.'],
                ['Elegir mi contraseña', "https://rollobiblia.com/#clave=$codigo"], 'Si no lo pediste tú, ignora este correo: tu contraseña sigue igual.');
        }
        return [];
    }
    if ($accion === 'restablecer') {
        limitar("restablecer|$ip", 20, 3600);
        $hash = hash('sha256', is_string($e['codigo'] ?? null) ? $e['codigo'] : '');
        $u = fila('SELECT u.* FROM recuperos r JOIN usuarios u ON u.id = r.usuario_id WHERE r.hash = ? AND r.vence > ? AND u.suspendido = 0', [$hash, time()]);
        if (!$u) fallar(410, 'Ese enlace ya no sirve. Pide otro desde Olvidé mi contraseña');
        // El enlace llegó a su correo: queda confirmado.
        correr('UPDATE usuarios SET clave = ?, confirmado = 1 WHERE id = ?', [claveNueva($e, 'nueva'), $u['id']]);
        return entrarDeNuevo($u['id']);
    }
    if ($accion === 'usarRescate') {
        $usuario = usuarioOCorreo($e);
        limitar("rescate|$ip", 30, 3600);
        limitar("rescate|$usuario", 10, 3600);
        $huella = huellaRescate(campo($e, 'codigo', 40));
        $u = null;
        foreach (cuentasDe($usuario) as $c) if ($c['rescate'] !== null && !$c['suspendido'] && hash_equals($c['rescate'], $huella)) { $u = $c; break; }
        if (!$u) fallar(403, 'El usuario o el código no coinciden');
        // Sirve una sola vez.
        if (!correr('UPDATE usuarios SET clave = ?, rescate = NULL WHERE id = ? AND rescate = ?', [claveNueva($e, 'nueva'), $u['id'], $huella])->rowCount()) fallar(403, 'El usuario o el código no coinciden');
        correr('DELETE FROM intentos WHERE clave = ?', ["rescate|$usuario"]);
        return entrarDeNuevo($u['id']);
    }
    if ($accion === 'confirmarCorreo') {
        // Sin sesión: el enlace puede abrirse en otro navegador. Abrirlo dos veces da lo mismo.
        limitar("confirmarCorreo|$ip", 60, 3600);
        $c = fila('SELECT usuario FROM confirmaciones WHERE hash = ? AND vence > ?', [hash('sha256', is_string($e['codigo'] ?? null) ? $e['codigo'] : ''), time()]);
        if (!$c) fallar(410, 'Ese enlace ya no sirve. Pide otro en «Cuenta y avisos»');
        correr('UPDATE usuarios SET confirmado = 1 WHERE id = ? AND correo IS NOT NULL', [$c['usuario']]);
        return [];
    }

    $yo = quien($e);
    $id = $yo['id'];
    switch ($accion) {
        case 'salir':
            correr('DELETE FROM sesiones WHERE hash = ?', [$yo['hash']]);
            return [];
        case 'sincronizar':
            // Cada fila es lo último que se hizo con un pasaje: guardarlo o quitarlo. Gana lo más nuevo.
            $cambios = $e['cambios'] ?? null;
            if (!is_array($cambios) || count($cambios) > 300) fallar(400, 'Datos incompletos');
            limitar("sincronizar|$id", 300, 600);
            $tope = (time() + 60) * 1000; // un reloj adelantado no gana para siempre
            bd()->beginTransaction();
            foreach ($cambios as $c) {
                if (!is_array($c) || !is_string($c['ref'] ?? null) || !preg_match(REF, $c['ref']) || !is_int($c['t'] ?? null) || $c['t'] < 0) { bd()->rollBack(); fallar(400, 'Datos incompletos'); }
                correr('INSERT INTO guardados VALUES (?, ?, ?, ?) ON CONFLICT (usuario, ref) DO UPDATE SET t = excluded.t, si = excluded.si WHERE excluded.t > guardados.t',
                    [$id, $c['ref'], min($c['t'], $tope), (int) !empty($c['si'])]);
            }
            $n = fila('SELECT COUNT(*) n FROM guardados WHERE usuario = ?', [$id])['n'];
            if ($n > 20000) { bd()->rollBack(); fallar(400, 'Llegaste al máximo de guardados'); }
            bd()->commit();
            return ['sigue' => seguir($id, $e['sigue'] ?? null, $tope), 'leidos' => leidos($id, $e['leidos'] ?? null), 'dias' => dias($id, $e['dias'] ?? null), 'notas' => (bool) $yo['notas'], 'guardados' => array_map(fn ($g) => [...$g, 'si' => (bool) $g['si']], correr('SELECT ref, t, si FROM guardados WHERE usuario = ?', [$id])->fetchAll())];
        case 'guardarNotas':
            // Al apagarlo se borran de aquí; cada dispositivo conserva las suyas.
            limitar("guardarNotas|$id", 30, 3600);
            $si = !empty($e['si']);
            correr('UPDATE usuarios SET notas = ? WHERE id = ?', [(int) $si, $id]);
            if (!$si) correr('DELETE FROM notas WHERE usuario = ?', [$id]);
            return ['notas' => $si];
        case 'sincronizarNotas':
            // "n" es el número de cada cambio y nunca baja. "base" es el último que vio quien escribe:
            // si la nota cambió desde entonces en otro dispositivo, quedan los dos textos.
            [$cambios, $desde] = [$e['cambios'] ?? null, $e['desde'] ?? 0];
            if (!is_array($cambios) || count($cambios) > 100 || !is_int($desde)) fallar(400, 'Datos incompletos');
            foreach ($cambios as $c) {
                if (!is_array($c) || !is_string($c['ref'] ?? null) || !preg_match(REF, $c['ref']) || !is_int($c['base'] ?? null)
                    || !is_string($c['texto'] ?? null) || !mb_check_encoding($c['texto'], 'UTF-8') || mb_strlen($c['texto']) > 40000) fallar(400, 'Datos incompletos');
            }
            limitar("sincronizarNotas|$id", 300, 600);
            bd()->exec('BEGIN IMMEDIATE');
            try {
                $activas = (bool) fila('SELECT notas FROM usuarios WHERE id = ?', [$id])['notas'];
                $n = max((int) (microtime(true) * 1e6), (int) fila('SELECT MAX(n) n FROM notas WHERE usuario = ?', [$id])['n']);
                foreach ($activas ? $cambios : [] as $c) {
                    $hay = fila('SELECT texto, n FROM notas WHERE usuario = ? AND ref = ?', [$id, $c['ref']]);
                    correr('INSERT INTO notas VALUES (?, ?, ?, ?) ON CONFLICT (usuario, ref) DO UPDATE SET texto = excluded.texto, n = excluded.n',
                        [$id, $c['ref'], $hay && $hay['n'] !== $c['base'] ? juntarNotas($hay['texto'], $c['texto']) : $c['texto'], ++$n]);
                }
                if (fila('SELECT COUNT(*) n FROM notas WHERE usuario = ?', [$id])['n'] > 5000) fallar(400, 'Llegaste al máximo de notas');
                $filas = $activas ? correr('SELECT ref, texto, n FROM notas WHERE usuario = ? AND n > ? ORDER BY n', [$id, $desde])->fetchAll() : [];
                bd()->exec('COMMIT');
            } catch (Throwable $x) { bd()->exec('ROLLBACK'); throw $x; }
            return ['activas' => $activas, 'notas' => $filas];
        case 'llaveAvisos':
            return ['llave' => b64(punto(llaveAvisos())), 'apple' => hayApple()];
        case 'recibirAvisos':
            [$destino, $publica, $secreto] = [campo($e, 'destino', 1000), campo($e, 'publica', 100), campo($e, 'secreto', 40)];
            if (hayApple() && preg_match(DE_APPLE, $destino)) [$publica, $secreto] = ['', '']; // Apple no los usa
            elseif (!destinoValido($destino) || strlen(deB64($publica)) !== 65 || strlen(deB64($secreto)) !== 16) fallar(400, 'Este navegador no puede recibir avisos');
            limitar("avisos|$id", 60, 3600);
            $version = campo($e, 'version', 10) ?: null;
            $suyo = fila('SELECT s.usuario_id FROM avisos a JOIN sesiones s ON s.hash = a.sesion WHERE a.destino = ?', [$destino]);
            if ($suyo && $suyo['usuario_id'] !== $id) correr('DELETE FROM avisos WHERE destino = ?', [$destino]); // el teléfono cambió de dueño
            correr('INSERT INTO avisos (destino, sesion, publica, secreto, version, detalle) VALUES (?, ?, ?, ?, ?, 1)
                ON CONFLICT (destino) DO UPDATE SET sesion = excluded.sesion, publica = excluded.publica, secreto = excluded.secreto, version = excluded.version',
                [$destino, $yo['hash'], $publica, $secreto, $version]);
            return fila('SELECT detalle, hora FROM avisos WHERE destino = ?', [$destino]);
        case 'preferirAvisos':
            $hora = $e['hora'] ?? null;
            $zona = campo($e, 'zona', 60);
            if ($hora !== null && (!is_int($hora) || $hora < 0 || $hora > 1439 || !in_array($zona, timezone_identifiers_list(DateTimeZone::ALL_WITH_BC), true))) fallar(400, 'Elige una hora');
            limitar("avisos|$id", 60, 3600);
            // Si la hora de hoy ya pasó, empieza mañana.
            $hoy = $hora === null ? null : new DateTimeImmutable('now', new DateTimeZone($zona));
            $paso = $hoy && (int) $hoy->format('G') * 60 + (int) $hoy->format('i') >= $hora;
            correr('UPDATE avisos SET detalle = ?, hora = ?, zona = ?, ultimo = ? WHERE sesion = ?', [(int) !empty($e['detalle']), $hora, $hora === null ? null : $zona, $paso ? $hoy->format('Y-m-d') : null, $yo['hash']]);
            return ['detalle' => (int) !empty($e['detalle']), 'hora' => $hora];
        case 'quitarAvisos':
            correr('DELETE FROM avisos WHERE sesion = ?', [$yo['hash']]);
            return [];
        case 'editarPerfil':
            $nombre = campo($e, 'nombre', 40);
            if ($nombre === '') fallar(400, 'Escribe tu nombre');
            $bio = preg_replace('/\s*\R\s*/u', "\n", campo($e, 'bio', 140));
            limpio($nombre, $bio);
            limitar("perfil|$id", 40, 3600);
            $cambiaFoto = array_key_exists('foto', $e);
            $foto = $cambiaFoto && is_string($e['foto']) ? fotoLimpia($e['foto'], 360, 360, 30000) : null;
            $cambiaPortada = array_key_exists('portada', $e);
            $portada = $cambiaPortada && is_string($e['portada']) ? fotoLimpia($e['portada'], 1080, 468, 90000) : null;
            $color = $e['color'] ?? $yo['color'];
            if ($color !== null && (!is_int($color) || $color < 0 || $color >= COLORES)) fallar(400, 'Ese color no está');
            bd()->beginTransaction();
            correr('UPDATE usuarios SET nombre = ?, bio = ?, color = ? WHERE id = ?', [$nombre, $bio, $color, $id]);
            if ($cambiaFoto) ponerImagen('fotos', 'foto', $id, $foto);
            if ($cambiaPortada) ponerImagen('portadas', 'portada', $id, $portada);
            bd()->commit();
            return ['yo' => propio(fila('SELECT * FROM usuarios WHERE id = ?', [$id]))];
        case 'cambiarClave':
            comprobar($e, $yo);
            correr('UPDATE usuarios SET clave = ? WHERE id = ?', [claveNueva($e, 'nueva'), $id]);
            correr('DELETE FROM sesiones WHERE usuario_id = ? AND hash <> ?', [$id, $yo['hash']]);
            correr('DELETE FROM recuperos WHERE usuario_id = ?', [$id]);
            return [];
        case 'cambiarCorreo':
            comprobar($e, $yo);
            $correo = correo($e);
            if ($correo !== $yo['correo']) {
                correr('UPDATE usuarios SET correo = ?, confirmado = 0 WHERE id = ?', [$correo, $id]);
                correr('DELETE FROM recuperos WHERE usuario_id = ?', [$id]);
                correr('DELETE FROM confirmaciones WHERE usuario = ?', [$id]);
                if ($correo) confirmarDespues($id);
            }
            return ['yo' => propio(fila('SELECT * FROM usuarios WHERE id = ?', [$id]))];
        case 'pedirConfirmacion':
            if (!$yo['correo']) fallar(400, 'Tu cuenta no tiene un correo');
            if (!$yo['confirmado']) mandarConfirmacion($yo);
            return ['yo' => propio($yo)];
        case 'crearRescate':
            comprobar($e, $yo);
            $codigo = nuevoRescate();
            correr('UPDATE usuarios SET rescate = ? WHERE id = ?', [huellaRescate($codigo), $id]);
            return ['codigo' => $codigo, 'yo' => propio(fila('SELECT * FROM usuarios WHERE id = ?', [$id]))];
        case 'borrarCuenta':
            comprobar($e, $yo);
            correr('DELETE FROM usuarios WHERE id = ?', [$id]);
            ordenarGrupos();
            // El número puede volver a usarse: que la próxima persona no herede estos límites.
            correr("DELETE FROM intentos WHERE clave LIKE '%|' || ? AND clave NOT LIKE 'entrar|%' AND clave NOT LIKE 'recuperar|%'", [$id]);
            return [];
        case 'buscar':
            limitar("buscar|$id", 40, 600);
            $o = otro($e, $yo);
            $estado = estado(acepta($id, $o['id']), acepta($o['id'], $id));
            return ['persona' => visto($o, $estado), 'estado' => $estado, 'nota' => notaPara($o['id'], $id), 'otraVez' => otraVez($id, $o['id']), 'bloqueado' => bloqueado($id, $o['id'])];
        case 'invitar':
            // Dice «quiero ser tu amigo» y quién es. Queda pendiente hasta que la otra persona acepte.
            limitar("invitar|$id", 60, 600);
            $o = otro($e, $yo);
            $nota = notaDe($e);
            if (bloqueado($id, $o['id'])) fallar(403, 'Tienes bloqueada a esta persona');
            // Si la rechazaron, aquí se sigue viendo pendiente. Se puede mandar una vez más, a los 30 días.
            if (acepta($id, $o['id']) && !otraVez($id, $o['id'])) return ['estado' => estado(true, acepta($o['id'], $id))];
            // La app de antes no manda la nota: sus invitaciones siguen saliendo.
            if (isset($e['nota']) && !acepta($o['id'], $id) && preg_match_all('/\p{L}/u', $nota) < 3) fallar(400, 'Escribe quién eres, para que te reconozca');
            if (bloqueado($o['id'], $id)) {
                // En la lista de un grupo, decir que no contaría el bloqueo: queda como enviada y no le llega.
                if (is_int($e['grupo'] ?? null) && fila("SELECT COUNT(*) n FROM miembros WHERE grupo = ? AND usuario IN (?, ?) AND estado <> 'fuera'", [$e['grupo'], $id, $o['id']])['n'] === 2) {
                    mandarInvitacion($id, $o['id'], $nota);
                    return ['estado' => 'enviada'];
                }
                fallar(403, 'No puedes invitar a esta persona');
            }
            // Ya me había invitado: con esto alcanza.
            if (acepta($o['id'], $id)) { hacerseAmigos($yo, $o); return ['estado' => 'amigos']; }
            // El aviso no dice quién es: el nombre y la nota los escribió alguien que todavía no conoce.
            if (mandarInvitacion($id, $o['id'], $nota)) $GLOBALS['despues'] = fn () => notificar($o['id'], ['con' => $yo['usuario'], 'titulo' => 'Tienes una invitación', 'texto' => 'Alguien quiere conectar contigo. Mira quién es']);
            return ['estado' => 'enviada'];
        case 'codigo':
            limitar("codigos|$id", 60, 3600);
            return nuevoCodigo($id, CODIGO, false);
        case 'conectar':
            limitar("invitar|$id", 60, 600);
            $o = otro($e, $yo);
            if (bloqueado($id, $o['id'])) fallar(403, 'Tienes bloqueada a esta persona');
            if (bloqueado($o['id'], $id)) fallar(403, 'No puedes invitar a esta persona');
            $vale = correr('DELETE FROM codigos WHERE hash = ? AND usuario = ? AND pase = 1 AND vence > ?', [hash('sha256', campo($e, 'pase', 40)), $o['id'], time()])->rowCount() > 0;
            $eran = acepta($id, $o['id']) && acepta($o['id'], $id);
            if ($vale && !$eran) conectar($yo, $o);
            return ['estado' => estado(acepta($id, $o['id']), acepta($o['id'], $id)), 'vencido' => !$vale && !$eran];
        case 'quitarAmigo':
            // Como si hubiera rechazado su invitación: la otra persona no se entera, y buscándola se puede volver atrás.
            $o = otro($e, $yo);
            if (!acepta($id, $o['id']) || !acepta($o['id'], $id)) fallar(404, 'Ya no son amigos');
            correr('DELETE FROM aceptados WHERE de = ? AND a = ?', [$id, $o['id']]);
            correr('INSERT OR IGNORE INTO separados VALUES (?, ?)', [$id, $o['id']]);
            correr('INSERT INTO invitaciones (de, a, t, leida, rechazada, rechazos, recordada) VALUES (:otro, :yo, :t, 1, :t, 1, 1)
                ON CONFLICT DO UPDATE SET t = :t, leida = 1, segunda = 0, rechazada = :t, rechazos = 1, recordada = 1, nota = \'\'', ['otro' => $o['id'], 'yo' => $id, 't' => time()]);
            correr('UPDATE mensajes SET leido = 1 WHERE de = ? AND para = ?', [$o['id'], $id]);
            return [];
        case 'cancelarInvitacion':
            limitar("invitar|$id", 60, 600);
            $o = otro($e, $yo);
            // Si justo la aceptó, ya son amigos y no hay nada que cancelar.
            if (correr('DELETE FROM aceptados WHERE de = :yo AND a = :otro AND NOT EXISTS (SELECT 1 FROM aceptados WHERE de = :otro AND a = :yo)', ['yo' => $id, 'otro' => $o['id']])->rowCount()) {
                correr("UPDATE invitaciones SET nota = '' WHERE de = ? AND a = ?", [$id, $o['id']]);
                // El pasaje con el que invitaban las versiones anteriores de la app.
                correr("DELETE FROM mensajes WHERE de = :yo AND para = :otro AND texto = '' AND NOT EXISTS (SELECT 1 FROM mensajes WHERE de = :otro AND para = :yo)", ['yo' => $id, 'otro' => $o['id']]);
            }
            return ['estado' => estado(acepta($id, $o['id']), acepta($o['id'], $id))];
        case 'chats':
            $ayer = time() - 86400;
            $mias = correr('SELECT ref, vista, t, frase FROM historias WHERE usuario = ? AND t > ? ORDER BY t', [$id, $ayer])->fetchAll();
            foreach ($mias as &$h) {
                $h['respuestas'] = correr('SELECT m.id, m.texto, m.leido, u.usuario, u.nombre, u.foto, u.color FROM mensajes m JOIN usuarios u ON u.id = m.de
                    WHERE m.para = :yo AND m.hoy = 1 AND m.historia = :t AND EXISTS (SELECT 1 FROM aceptados WHERE de = :yo AND a = m.de) ORDER BY m.id DESC LIMIT 50',
                    ['yo' => $id, 't' => $h['t']])->fetchAll();
            }
            unset($h);
            // Las de los amigos, cada una con la reacción que le dejé.
            $suyas = [];
            foreach (correr('SELECT u.usuario, h.ref, h.vista, h.t, h.frase,
                    (SELECT texto FROM mensajes r WHERE r.de = :yo AND r.para = h.usuario AND r.hoy = 1 AND r.historia = h.t AND LENGTH(r.texto) <= 8 AND r.texto NOT GLOB \'*[a-zA-Z0-9]*\' ORDER BY r.id DESC LIMIT 1) AS mia
                FROM historias h JOIN usuarios u ON u.id = h.usuario JOIN aceptados x ON x.de = :yo AND x.a = h.usuario JOIN aceptados y ON y.de = h.usuario AND y.a = :yo
                WHERE h.t > :ayer ORDER BY h.t', ['yo' => $id, 'ayer' => $ayer])->fetchAll() as $h) $suyas[$h['usuario']][] = array_diff_key($h, ['usuario' => 1]);
            // Lecturas de a dos sin terminar, para retomarlas sin buscarlas en el chat.
            $lecturas = array_values(array_filter(array_map(function ($l) {
                $l['total'] = PLANES[$l['plan']] ?? 0;
                return $l;
            }, correr('SELECT l.id, l.plan, u.usuario, u.nombre, (SELECT COUNT(*) FROM avances WHERE lectura = l.id AND usuario = :yo) AS mias, (SELECT COUNT(*) FROM avances WHERE lectura = l.id AND usuario = u.id) AS suyas
                FROM lecturas l JOIN usuarios u ON u.id = CASE WHEN l.a = :yo THEN l.b ELSE l.a END
                WHERE (l.a = :yo OR l.b = :yo) AND l.t > :desde AND EXISTS (SELECT 1 FROM aceptados WHERE de = :yo AND a = u.id) AND EXISTS (SELECT 1 FROM aceptados WHERE de = u.id AND a = :yo)
                ORDER BY l.id DESC LIMIT 30', ['yo' => $id, 'desde' => time() - 90 * 86400])->fetchAll()), fn ($l) => $l['mias'] < $l['total']));
            // Del pasaje de hoy: si ya respondí y quiénes respondieron. Las versiones anteriores de la app no lo piden.
            $eco = null;
            if (isset($e['dia'])) {
                try { $eco = ecos($id, ...pasajeDe($e)); } catch (Fallo) { /* otra fecha en el teléfono */ }
                if ($eco) $eco = ['mio' => (bool) $eco['mio'], 'quienes' => array_map(fn ($h) => array_intersect_key($h, ['usuario' => 1, 'nombre' => 1, 'foto' => 1, 'color' => 1]), $eco['ecos'])];
            }
            return ['yo' => propio($yo), 'eco' => $eco, 'hoy' => end($mias) ?: null, 'historias' => $mias, 'lecturas' => $lecturas, 'grupos' => gruposDe($id), 'chats' => array_values(array_filter(array_map(function ($c) use ($suyas) {
                $c['estado'] = estado((bool) $c['mia'], (bool) $c['suya']);
                if ($c['estado'] === 'recibida') $c['oculto'] = $c['rechazada'];
                $c['nota'] = $c['estado'] === 'recibida' && $c['nota'] ? $c['nota'] : null;
                $c['otraVez'] = $c['estado'] === 'enviada' && $c['otraVez'];
                $c['acepto'] = $c['estado'] === 'amigos' && $c['acepto'];
                if ($c['estado'] !== 'amigos') $c['foto'] = $c['color'] = null;
                $c['historias'] = $c['estado'] === 'amigos' ? $suyas[$c['usuario']] ?? [] : [];
                $c['hoy'] = end($c['historias']) ?: null; // la última: la usan las versiones de la app que mostraban una sola
                foreach (['oculto', 'hablo', 'deHoy', 'pide'] as $k) $c[$k] = (bool) $c[$k];
                // Todavía no hay mensajes, solo la invitación. El texto es lo que muestra la lista, también en las versiones anteriores de la app.
                if ($c['texto'] === null) $c = ['texto' => $c['acepto'] ? 'Te aceptó. Escríbele' : ($c['estado'] === 'amigos' ? 'Ya pueden escribirse' : ''), 'oracion' => 0, 'mio' => $c['estado'] === 'enviada'] + $c;
                $c['mio'] = (bool) $c['mio'];
                $c['lectura'] = $c['lectura'] ? ['id' => $c['lectura'], 'plan' => $c['plan']] : null;
                unset($c['mia'], $c['suya'], $c['plan'], $c['rechazada']);
                return $c;
            }, correr('
                SELECT u.usuario, u.nombre, u.foto, u.color, m.texto, m.ref, m.lectura, (SELECT plan FROM lecturas WHERE id = m.lectura) AS plan, m.oracion, m.hoy AS deHoy, m.avance,
                    COALESCE(m.t, (SELECT MAX(t) FROM invitaciones WHERE (de = :yo AND a = u.id) OR (de = u.id AND a = :yo)), 0) AS t, m.de = :yo AS mio,
                    EXISTS (SELECT 1 FROM mensajes r WHERE r.de = u.id AND r.para = :yo) AS hablo,
                    EXISTS (SELECT 1 FROM ocultos WHERE de = :yo AND a = u.id AND hasta >= COALESCE(m.id, 0)) AS oculto,
                    EXISTS (SELECT 1 FROM invitaciones i WHERE i.de = u.id AND i.a = :yo AND ' . rechazada() . ') AS rechazada,
                    (SELECT nota FROM invitaciones WHERE de = u.id AND a = :yo) AS nota,
                    EXISTS (SELECT 1 FROM invitaciones WHERE de = :yo AND a = u.id AND segunda = 0 AND t <= :espera) AS otraVez,
                    EXISTS (SELECT 1 FROM invitaciones WHERE de = :yo AND a = u.id AND aceptada = 1) AS acepto,
                    EXISTS (SELECT 1 FROM mensajes r WHERE r.de = u.id AND r.para = :yo AND r.oracion = 1 AND r.t > :mes) AS pide,
                    (SELECT MAX(r.t) FROM mensajes r WHERE r.de = u.id AND r.para = :yo AND r.oracion = 1 AND r.leido = 0) AS pideT, -- sin abrir: hasta entonces va primero
                    EXISTS (SELECT 1 FROM aceptados WHERE de = :yo AND a = u.id) AS mia, EXISTS (SELECT 1 FROM aceptados WHERE de = u.id AND a = :yo) AS suya,
                    (SELECT COUNT(*) FROM mensajes n WHERE n.de = u.id AND n.para = :yo AND n.leido = 0)
                        + EXISTS (SELECT 1 FROM invitaciones i JOIN aceptados x ON x.de = i.de AND x.a = i.a WHERE i.de = u.id AND i.a = :yo AND i.leida = 0) AS nuevos
                FROM (SELECT MAX(id) id, CASE WHEN de = :yo THEN para ELSE de END AS otro FROM mensajes WHERE de = :yo OR para = :yo GROUP BY otro
                    UNION ALL SELECT NULL, otro FROM (SELECT a AS otro FROM aceptados WHERE de = :yo UNION SELECT de FROM aceptados WHERE a = :yo) p
                        WHERE NOT EXISTS (SELECT 1 FROM mensajes WHERE (de = :yo AND para = otro) OR (de = otro AND para = :yo))) x
                JOIN usuarios u ON u.id = x.otro LEFT JOIN mensajes m ON m.id = x.id
                WHERE u.suspendido = 0 AND NOT EXISTS (SELECT 1 FROM bloqueos WHERE de = :yo AND a = u.id)
                ORDER BY t DESC, m.id DESC LIMIT 200', ['yo' => $id, 'mes' => time() - 30 * 86400, 'espera' => time() - ESPERA])->fetchAll()),
                // Quitar una conversación no quita al amigo: sigue en las historias y al compartir.
                fn ($c) => !$c['oculto'] || $c['estado'] === 'amigos'))];
        case 'chat':
            $o = otro($e, $yo);
            $desde = is_int($e['desde'] ?? null) ? $e['desde'] : 0;
            $estado = estado(acepta($id, $o['id']), acepta($o['id'], $id));
            if ($estado === 'nueva') limitar("buscar|$id", 40, 600); // mirar perfiles uno por uno también es buscar
            $oculto = fila('SELECT hasta FROM ocultos WHERE de = ? AND a = ?', [$id, $o['id']])['hasta'] ?? 0;
            $desde = max($desde, $oculto);
            // «antes» trae los anteriores a ese mensaje; «primero» es el más viejo que ya tiene quien pregunta.
            $antes = is_int($e['antes'] ?? null) ? $e['antes'] : PHP_INT_MAX;
            $primero = is_int($e['primero'] ?? null) && $e['primero'] > 0 ? $e['primero'] : null;
            $ms = correr('SELECT m.id, m.texto, m.ref, m.t, m.clave, m.de = :yo AS mio, m.vista, m.oracion, m.hoy, m.avance, m.lectura, l.plan, m.responde, c.texto AS cTexto, c.ref AS cRef, c.de = :yo AS cMio,
                c.oracion AS cOracion, c.hoy AS cHoy, c.avance AS cAvance, c.lectura AS cLectura, cl.plan AS cPlan,
                EXISTS (SELECT 1 FROM avances v WHERE v.lectura = m.lectura AND v.usuario = m.de AND v.dia = m.avance - 1 AND LENGTH(v.frase) > 0) AS conFrase
                FROM mensajes m LEFT JOIN mensajes c ON c.id = m.responde LEFT JOIN lecturas l ON l.id = m.lectura LEFT JOIN lecturas cl ON cl.id = c.lectura
                WHERE m.id > :desde AND m.id < :antes AND ((m.de = :yo AND m.para = :otro) OR (m.de = :otro AND m.para = :yo)) ORDER BY m.id DESC LIMIT 201',
                ['yo' => $id, 'otro' => $o['id'], 'desde' => $desde, 'antes' => $antes])->fetchAll();
            $hayMas = count($ms) > 200;
            $ms = array_slice($ms, 0, 200);
            // Corazones, oraciones y frases: de todo lo que esa persona tiene a la vista, o de lo último.
            if ($antes < PHP_INT_MAX && $ms) $primero = min($primero ?? $antes, end($ms)['id']);
            [$tramo, $tope] = $primero ? [$primero, 100000] : [0, 200];
            // Los corazones van enteros cada vez: pueden caer sobre mensajes ya leídos.
            $corazones = correr('SELECT c.mensaje, c.usuario = :yo AS mio FROM corazones c JOIN mensajes m ON m.id = c.mensaje
                WHERE m.id >= :tramo AND ((m.de = :yo AND m.para = :otro) OR (m.de = :otro AND m.para = :yo)) ORDER BY c.mensaje DESC LIMIT ' . 2 * $tope, ['yo' => $id, 'otro' => $o['id'], 'tramo' => $tramo])->fetchAll();
            correr('UPDATE mensajes SET leido = 1, visto = ? WHERE de = ? AND para = ? AND leido = 0 AND id <= ?', [$yo['visto'] ? time() : null, $o['id'], $id, $ms[0]['id'] ?? 0]);
            correr('UPDATE invitaciones SET leida = 1 WHERE de = ? AND a = ? AND leida = 0', [$o['id'], $id]);
            correr('UPDATE invitaciones SET aceptada = 0 WHERE de = ? AND a = ? AND aceptada = 1', [$id, $o['id']]);
            // «Visto» y «escribiendo» son de ida y vuelta: quien lo apaga tampoco ve lo de los demás.
            $seMuestran = $estado === 'amigos' && $yo['visto'] && $o['visto'] && !bloqueado($o['id'], $id) && !bloqueado($id, $o['id']);
            return ['persona' => visto($o, bloqueado($o['id'], $id) ? 'nueva' : $estado), 'estado' => $estado, 'nota' => notaPara($o['id'], $id), 'otraVez' => otraVez($id, $o['id']), 'bloqueado' => bloqueado($id, $o['id']), 'hayMas' => $hayMas,
                'visto' => $seMuestran ? fila('SELECT MAX(id) id FROM mensajes WHERE de = ? AND para = ? AND visto IS NOT NULL', [$id, $o['id']])['id'] ?? 0 : 0,
                'escribe' => $seMuestran && fila('SELECT 1 FROM escribiendo WHERE de = ? AND a = ? AND hasta > ?', [$o['id'], $id, time()]),
                'orados' => correr('SELECT id FROM mensajes WHERE oracion = 2 AND id >= :tramo AND ((de = :yo AND para = :otro) OR (de = :otro AND para = :yo)) ORDER BY id DESC LIMIT ' . $tope, ['yo' => $id, 'otro' => $o['id'], 'tramo' => $tramo])->fetchAll(PDO::FETCH_COLUMN),
                // Lo que cada uno dejó en un capítulo se ve cuando quien mira también lo leyó. Va entero: puede tocar un mensaje viejo.
                'frases' => correr('SELECT m.id, v.frase FROM mensajes m JOIN avances v ON v.lectura = m.lectura AND v.usuario = m.de AND v.dia = m.avance - 1
                    WHERE m.id > :oculto AND m.id >= :tramo AND LENGTH(v.frase) > 0 AND ((m.de = :yo AND m.para = :otro) OR (m.de = :otro AND m.para = :yo))
                    AND (m.de = :yo OR EXISTS (SELECT 1 FROM avances x WHERE x.lectura = m.lectura AND x.usuario = :yo AND x.dia = v.dia)) ORDER BY m.id DESC LIMIT ' . $tope,
                    ['yo' => $id, 'otro' => $o['id'], 'oculto' => $oculto, 'tramo' => $tramo])->fetchAll(),
                'corazones' => array_map(fn ($c) => ['id' => $c['mensaje'], 'mio' => (bool) $c['mio']], $corazones),
                'mensajes' => array_map(fn ($m) => ['id' => $m['id'], 'texto' => $m['texto'], 'ref' => $m['ref'], 'vista' => $m['vista'], 'oracion' => $m['oracion'], 'hoy' => (bool) $m['hoy'], 'avance' => $m['avance'], 'conFrase' => (bool) $m['conFrase'], 'lectura' => $m['lectura'] ? ['id' => $m['lectura'], 'plan' => $m['plan']] : null, 't' => $m['t'], 'mio' => (bool) $m['mio']] + ($m['mio'] && $m['clave'] ? ['clave' => $m['clave']] : []) + [
                    'responde' => $m['responde'] ? ['id' => $m['responde'], 'texto' => $m['cTexto'], 'ref' => $m['cRef'], 'mio' => (bool) $m['cMio'],
                        'oracion' => $m['cOracion'], 'hoy' => (bool) $m['cHoy'], 'avance' => $m['cAvance'], 'lectura' => $m['cLectura'] ? ['id' => $m['cLectura'], 'plan' => $m['cPlan']] : null] : null], array_reverse($ms))];
        case 'corazon':
            $m = is_int($e['id'] ?? null) ? fila('SELECT id, CASE WHEN de = :yo THEN para ELSE de END AS otro FROM mensajes WHERE id = :id AND (de = :yo OR para = :yo)', ['yo' => $id, 'id' => $e['id']]) : null;
            if (!$m) fallar(404, 'Ese mensaje ya no está');
            if (bloqueado($m['otro'], $id) || bloqueado($id, $m['otro'])) fallar(403, 'No puedes reaccionar en esta conversación');
            if (!acepta($id, $m['otro']) || !acepta($m['otro'], $id)) fallar(403, 'Primero hay que aceptar la conversación');
            limitar("corazon|$id", 120, 300);
            correr(!empty($e['valor']) ? 'INSERT OR IGNORE INTO corazones VALUES (?, ?)' : 'DELETE FROM corazones WHERE mensaje = ? AND usuario = ?', [$m['id'], $id]);
            return [];
        case 'escribiendo':
            $o = otro($e, $yo);
            if (!$yo['visto'] || !acepta($id, $o['id']) || !acepta($o['id'], $id) || bloqueado($id, $o['id']) || bloqueado($o['id'], $id)) return [];
            limitar("escribiendo|$id", 150, 300);
            correr('INSERT OR REPLACE INTO escribiendo VALUES (?, ?, ?)', [$id, $o['id'], time() + 6]);
            return [];
        case 'enviar':
            $o = otro($e, $yo);
            $clave = campo($e, 'clave', 36) ?: null;
            if ($clave && !preg_match('/^[0-9a-f-]{36}$/D', $clave)) fallar(400, 'Datos incompletos');
            // Ya había llegado y se perdió la respuesta.
            $repetido = fn () => $clave ? fila('SELECT id FROM mensajes WHERE de = ? AND clave = ?', [$id, $clave]) : null;
            if ($ya = $repetido()) return $ya;
            $texto = campo($e, 'texto', TEXTO);
            $ref = campo($e, 'ref', 30) ?: null;
            if ($texto === '' && !$ref) fallar(400, 'Escribe un mensaje');
            limpio($texto);
            if ($ref && !enviable($ref)) fallar(400, 'Ese pasaje no existe');
            $vista = $ref ? (campo($e, 'vista', 420) ?: null) : null;
            if ($vista && !preg_match(VISTA, $vista)) fallar(400, 'Datos incompletos');
            vistaLimpia($vista);
            if (bloqueado($o['id'], $id)) fallar(403, 'No puedes escribirle a esta persona');
            if (bloqueado($id, $o['id'])) fallar(403, 'Tienes bloqueada a esta persona');
            $oracion = !empty($e['oracion']);
            if ($oracion && $texto === '') fallar(400, 'Escribe por qué quieres que ore');
            $responde = $e['responde'] ?? null;
            if ($responde !== null && (!is_int($responde) || !fila('SELECT 1 FROM mensajes WHERE id = :m AND ((de = :yo AND para = :otro) OR (de = :otro AND para = :yo))', ['m' => $responde, 'yo' => $id, 'otro' => $o['id']]))) {
                fallar(404, 'El mensaje que respondes ya no está');
            }
            limitar("enviar|$id", 60, 300);
            // Las versiones anteriores de la app conectan así: a quien no te aceptó le llega un pasaje, uno solo y sin palabras. Ahora es 'invitar'.
            $solicitud = !acepta($o['id'], $id);
            if ($solicitud) {
                if (acepta($id, $o['id'])) fallar(403, 'Ya le enviaste una invitación. Podrás escribirle cuando te acepte');
                if ($texto !== '' || !$ref) fallar(403, 'La primera vez le llega solo un pasaje. Podrás escribirle cuando te acepte');
                $avisa = mandarInvitacion($id, $o['id']);
            } elseif (!acepta($id, $o['id'])) {
                // Contestarle a quien me invitó es aceptarlo.
                aceptar($id, $o['id']);
                juntarse($id, $o['id']);
                correr('UPDATE invitaciones SET leida = 1, rechazada = NULL, rechazos = 0, nota = \'\' WHERE de = ? AND a = ?', [$o['id'], $id]);
            }
            // El pasaje de una solicitud entra leído: lo nuevo es la invitación, que ya se cuenta.
            $entro = correr('INSERT INTO mensajes (de, para, texto, ref, t, responde, vista, oracion, clave, leido) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING', [$id, $o['id'], $texto, $ref, time(), $responde, $vista, (int) $oracion, $clave, (int) $solicitud])->rowCount();
            if (!$entro) return $repetido() ?? fallar(500, 'Algo falló en el servidor. Prueba en un momento');
            $nuevo = (int) bd()->lastInsertId();
            correr('DELETE FROM escribiendo WHERE de = ? AND a = ?', [$id, $o['id']]);
            $de = ['con' => $yo['usuario'], 'titulo' => $yo['nombre']];
            if (!$solicitud || $avisa) $GLOBALS['despues'] = fn () => notificar($o['id'], match (true) {
                $solicitud => ['titulo' => 'Quieren conectar contigo', 'texto' => 'Te comparten', 'ref' => $ref, 'version' => versionDe($vista)],
                $oracion => $de + ['texto' => '🙏 Te pide que ores por algo'],
                (bool) $ref => $de + ['texto' => 'Te envió', 'ref' => $ref, 'version' => versionDe($vista)] + ($texto === '' || esSticker($texto) ? [] : ['dice' => $texto]),
                esSticker($texto) => $de + ['texto' => 'Te mandó un sticker'],
                (bool) preg_match('/^:juego-camino(?:-([1-9]\d?))?:$/D', $texto, $juego) => $de + ['texto' => 'Te invita a jugar Camino a casa' . (isset($juego[1]) ? ". Ya llegó al final del camino $juego[1]" : '')], // src/datos/juegos.js
                default => $de + ['texto' => 'Te escribió', 'dice' => $texto, 'solo' => true],
            });
            return ['id' => $nuevo];
        case 'bloquear':
            $o = otro($e, $yo);
            if (!empty($e['valor'])) bloquear($id, $o['id']);
            else {
                $aceptaba = fila('SELECT aceptaba FROM bloqueos WHERE de = ? AND a = ?', [$id, $o['id']])['aceptaba'] ?? 0;
                correr('DELETE FROM bloqueos WHERE de = ? AND a = ?', [$id, $o['id']]);
                // Los bloqueos de antes no lo anotaban: si le había escrito, lo tenía aceptado.
                if ($aceptaba || fila('SELECT 1 FROM mensajes WHERE de = ? AND para = ?', [$id, $o['id']])) {
                    aceptar($id, $o['id']);
                    correr('INSERT OR IGNORE INTO invitaciones (de, a, t, leida) VALUES (?, ?, ?, 1)', [$id, $o['id'], time()]);
                }
            }
            return ['bloqueado' => !empty($e['valor'])];
        case 'aceptarTerminos':
            correr('UPDATE usuarios SET terminos = ? WHERE id = ?', [TERMINOS, $id]);
            return ['yo' => propio(fila('SELECT * FROM usuarios WHERE id = ?', [$id]))];
        case 'sobre':
            $v = [];
            foreach (SOBRE as $k => $validos) {
                $x = campo($e, $k, 10);
                if ($x !== '' && !in_array($x, $validos, true)) fallar(400, 'Datos incompletos');
                $v[$k] = $x === '' ? null : $x;
            }
            limitar("sobre|$id", 40, 3600);
            if (array_filter($v, fn ($x) => $x !== null)) correr('INSERT OR REPLACE INTO sobre VALUES (?, ?, ?, ?)', [$id, $v['pais'], $v['edad'], $v['genero']]);
            else correr('DELETE FROM sobre WHERE usuario = ?', [$id]);
            return ['yo' => propio($yo)];
        case 'panel':
            // Números, y de las cuentas nuevas solo nombre, usuario y fecha. Nada de correos ni mensajes; de las denuncias, fecha y motivo.
            if (!$yo['admin']) fallar(403, 'Esto es solo para quien administra');
            try { $zona = new DateTimeZone(campo($e, 'zona', 60) ?: 'UTC'); } catch (Exception) { $zona = new DateTimeZone('UTC'); }
            $n = fn (string $sql, array $d = []) => (int) correr($sql, $d)->fetchColumn();
            $hace7 = time() - 7 * 86400;
            $dias = [];
            for ($i = 29; $i >= 0; $i--) $dias[(new DateTimeImmutable('today', $zona))->modify("-$i days")->format('Y-m-d')] = 0;
            foreach (correr('SELECT creado FROM usuarios WHERE creado > ?', [time() - 32 * 86400])->fetchAll() as $u) {
                $dia = (new DateTimeImmutable("@{$u['creado']}"))->setTimezone($zona)->format('Y-m-d');
                if (isset($dias[$dia])) $dias[$dia]++;
            }
            $cuenta = array_values($dias);
            $leyeron = array_column(correr('SELECT dia, COUNT(*) n FROM dias WHERE dia >= ? GROUP BY dia', [array_key_first($dias)])->fetchAll(), 'n', 'dia');
            // Las visitas se anotan con el día de Greenwich: se muestran con esos mismos días.
            $llegaron = array_column(correr('SELECT dia, SUM(CASE WHEN vuelve = 0 THEN n ELSE 0 END) nuevas, SUM(CASE WHEN vuelve = 1 THEN n ELSE 0 END) vuelven FROM visitas WHERE dia > ? GROUP BY dia', [gmdate('Y-m-d', time() - 30 * 86400)])->fetchAll(), null, 'dia');
            return [
                'total' => $n('SELECT COUNT(*) FROM usuarios'), 'hoy' => end($cuenta),
                'semana' => array_sum(array_slice($cuenta, -7)), 'anterior' => array_sum(array_slice($cuenta, -14, 7)),
                'dias' => array_map(fn ($d, $c) => ['dia' => $d, 'n' => $c], array_keys($dias), $cuenta),
                'activos' => $n('SELECT COUNT(DISTINCT usuario_id) FROM sesiones WHERE vista > ?', [$hace7]),
                'conAmigos' => $n('SELECT COUNT(DISTINCT x.de) FROM aceptados x JOIN aceptados y ON y.de = x.a AND y.a = x.de'),
                'escriben' => $n('SELECT COUNT(DISTINCT de) FROM mensajes WHERE t > ?', [$hace7]),
                'guardan' => $n('SELECT COUNT(DISTINCT usuario) FROM guardados WHERE si = 1'),
                'leen' => $n('SELECT COUNT(DISTINCT usuario) FROM leidos'),
                'activosMes' => $n('SELECT COUNT(DISTINCT usuario_id) FROM sesiones WHERE vista > ?', [time() - 30 * 86400]),
                'mensajes' => $n('SELECT COUNT(*) FROM mensajes WHERE t > ?', [$hace7]),
                'mensajesAntes' => $n('SELECT COUNT(*) FROM mensajes WHERE t > ? AND t <= ?', [$hace7 - 7 * 86400, $hace7]),
                'lectores' => array_map(fn ($d) => ['dia' => $d, 'n' => $leyeron[$d] ?? 0], array_keys($dias)),
                'visitasDias' => array_map(fn ($i) => $llegaron[$d = gmdate('Y-m-d', time() - $i * 86400)] ?? ['dia' => $d, 'nuevas' => 0, 'vuelven' => 0], range(29, 0)),
                'avisos' => $n('SELECT COUNT(DISTINCT s.usuario_id) FROM avisos a JOIN sesiones s ON s.hash = a.sesion'),
                'denuncias' => $n('SELECT COUNT(*) FROM denuncias WHERE resuelta = 0'),
                'pendientes' => correr('SELECT t, motivo FROM denuncias WHERE resuelta = 0 ORDER BY id LIMIT 10')->fetchAll(),
                'visitas' => correr('SELECT red, SUM(CASE WHEN vuelve = 0 AND dia > :semana THEN n ELSE 0 END) nuevas, SUM(CASE WHEN vuelve = 1 AND dia > :semana THEN n ELSE 0 END) vuelven,
                    SUM(CASE WHEN vuelve = 0 THEN n ELSE 0 END) seis FROM visitas WHERE dia > :seis GROUP BY red ORDER BY seis DESC, red', ['semana' => gmdate('Y-m-d', $hace7), 'seis' => gmdate('Y-m-d', time() - 42 * 86400)])->fetchAll(),
                'minimo' => MINIMO,
                'sobre' => array_map(function ($k) {
                    $filas = correr("SELECT $k v, COUNT(*) n FROM sobre WHERE $k IS NOT NULL GROUP BY $k ORDER BY n DESC, v")->fetchAll();
                    $son = array_sum(array_column($filas, 'n'));
                    return ['que' => $k, 'son' => $son, 'filas' => $son >= MINIMO ? $filas : []];
                }, array_keys(SOBRE)),
                'ultimos' => correr('SELECT nombre, usuario, creado AS t FROM usuarios ORDER BY id DESC LIMIT 20')->fetchAll(),
            ];
        case 'denunciar':
            $o = otro($e, $yo);
            $motivo = $e['motivo'] ?? '';
            if (!in_array($motivo, ['acoso', 'sexual', 'suplantacion', 'otro'], true)) fallar(400, 'Elige un motivo');
            $detalle = campo($e, 'detalle', 500);
            limitar("denunciar|$id", 10, 86400);
            // La copia no depende de las cuentas: sigue aunque la persona denunciada borre la suya.
            $charla = correr('SELECT de = :otro AS suyo, texto, ref, t FROM mensajes WHERE (de = :yo AND para = :otro) OR (de = :otro AND para = :yo) ORDER BY id DESC LIMIT 60', ['yo' => $id, 'otro' => $o['id']])->fetchAll();
            $copia = ['nombre' => $o['nombre'], 'bio' => $o['bio'], 'nota' => notaPara($o['id'], $id), 'mensajes' => array_reverse($charla),
                'historias' => acepta($id, $o['id']) && acepta($o['id'], $id) ? correr("SELECT t, ref, frase FROM historias WHERE usuario = :o AND t > :ayer UNION ALL SELECT t, ref, marca || ' / ' || frase FROM ecos WHERE usuario = :o ORDER BY t", ['o' => $o['id'], 'ayer' => time() - 86400])->fetchAll() : []];
            correr('INSERT INTO denuncias (t, quien, contra, motivo, detalle, copia) VALUES (?, ?, ?, ?, ?, ?)',
                [time(), $yo['usuario'], $o['usuario'], $motivo, $detalle, json_encode($copia, JSON_UNESCAPED_UNICODE)]);
            $d = ['id' => (int) bd()->lastInsertId(), 'quien' => $yo['usuario'], 'contra' => $o['usuario'], 'motivo' => $motivo];
            bloquear($id, $o['id']);
            // Si el correo no sale, diario.php lo vuelve a intentar.
            $GLOBALS['despues'] = fn () => avisarDenuncia($d);
            return [];
        case 'orar':
            // Lo marca quien recibió el pedido, una vez. Quien pidió se entera.
            $m = is_int($e['id'] ?? null) ? fila('SELECT id, de, oracion FROM mensajes WHERE id = ? AND para = ? AND oracion > 0', [$e['id'], $id]) : null;
            if (!$m || !acepta($id, $m['de']) || !acepta($m['de'], $id)) fallar(404, 'Ese pedido ya no está');
            if ($m['oracion'] === 1) {
                correr('UPDATE mensajes SET oracion = 2 WHERE id = ?', [$m['id']]);
                $GLOBALS['despues'] = fn () => notificar($m['de'], ['con' => $yo['usuario'], 'titulo' => $yo['nombre'], 'texto' => 'Está orando por ti']);
            }
            return [];
        case 'perfilDe':
            // El perfil de un amigo: sus versículos y, si no lo apagó, lo que guardó. Nunca sus notas.
            limitar("perfilDe|$id", 120, 600);
            $o = otro($e, $yo);
            if (!acepta($id, $o['id']) || !acepta($o['id'], $id) || bloqueado($id, $o['id']) || bloqueado($o['id'], $id)) fallar(403, 'Solo puedes ver el perfil de tus amigos');
            return ['persona' => visto($o, 'amigos'), 'guardados' => $o['abierto']
                ? correr('SELECT ref FROM guardados WHERE usuario = ? AND si = 1 ORDER BY t DESC LIMIT 300', [$o['id']])->fetchAll(PDO::FETCH_COLUMN) : null];
        case 'mostrarGuardados':
            limitar("perfil|$id", 40, 3600);
            correr('UPDATE usuarios SET abierto = ? WHERE id = ?', [(int) !empty($e['si']), $id]);
            return ['yo' => propio(fila('SELECT * FROM usuarios WHERE id = ?', [$id]))];
        case 'mostrarVisto':
            limitar("perfil|$id", 40, 3600);
            correr('UPDATE usuarios SET visto = ? WHERE id = ?', [(int) !empty($e['si']), $id]);
            return ['yo' => propio(fila('SELECT * FROM usuarios WHERE id = ?', [$id]))];
        case 'fijar':
            $lista = $e['fijados'] ?? null;
            if (!is_array($lista) || count($lista) > 3) fallar(400, 'Puedes fijar hasta tres versículos');
            $fijados = [];
            foreach ($lista as $f) {
                $ref = is_array($f) ? campo($f, 'ref', 30) : '';
                $vista = is_array($f) ? campo($f, 'vista', 420) : '';
                if (!preg_match(REF, $ref) || ($vista !== '' && !preg_match(VISTA, $vista))) fallar(400, 'Ese pasaje no existe');
                vistaLimpia($vista);
                $fijados[$ref] = ['ref' => $ref, 'vista' => $vista ?: null];
            }
            limitar("perfil|$id", 40, 3600);
            correr('UPDATE usuarios SET fijados = ? WHERE id = ?', [json_encode(array_values($fijados)), $id]);
            return ['yo' => propio(fila('SELECT * FROM usuarios WHERE id = ?', [$id]))];
        case 'ponerHoy':
            // Hasta diez a la vez. Las ven sus amigos durante un día y después se borran.
            $ref = campo($e, 'ref', 30);
            $vista = campo($e, 'vista', 420) ?: null;
            if ($vista && preg_match(VISTA, $vista)) vistaLimpia($vista);
            $frase = preg_replace('/\s+/u', ' ', campo($e, 'frase', 120));
            if ($ref === '') { correr('DELETE FROM historias WHERE usuario = ?', [$id]); return []; } // las versiones anteriores quitan así
            if (!preg_match(REF, $ref) || ($vista && !preg_match(VISTA, $vista))) fallar(400, 'Ese pasaje no existe');
            limitar("hoy|$id", 40, 3600);
            limpio($frase);
            correr('DELETE FROM historias WHERE t <= ?', [time() - 86400]);
            $van = fila('SELECT COUNT(*) n, MAX(t) t FROM historias WHERE usuario = ?', [$id]);
            if ($van['n'] >= HISTORIAS) fallar(400, 'Ya tienes ' . HISTORIAS . ' historias. Quita una para subir otra');
            // La hora la distingue de las demás: dos no pueden tener la misma.
            $t = max(time(), ($van['t'] ?? 0) + 1);
            correr('INSERT INTO historias (usuario, t, ref, vista, frase) VALUES (?, ?, ?, ?, ?)', [$id, $t, $ref, $vista, $frase]);
            // Se avisa una vez por día, aunque suba varias.
            if (!fila('SELECT 1 FROM intentos WHERE clave = ? AND t > ?', ["historia|$id", time() - 20 * 3600])) {
                correr('INSERT INTO intentos VALUES (?, ?)', ["historia|$id", time()]);
                $amigos = correr('SELECT x.a FROM aceptados x JOIN aceptados y ON y.de = x.a AND y.a = x.de WHERE x.de = ? LIMIT 200', [$id])->fetchAll(PDO::FETCH_COLUMN);
                $GLOBALS['despues'] = function () use ($amigos, $yo, $ref, $vista) {
                    foreach ($amigos as $a) notificar($a, ['hoy' => $yo['usuario'], 'titulo' => $yo['nombre'], 'texto' => 'Subió a su historia', 'ref' => $ref, 'version' => versionDe($vista)]);
                };
            }
            return [];
        case 'quitarHistoria':
            correr('DELETE FROM historias WHERE usuario = ? AND t = ?', [$id, is_int($e['t'] ?? null) ? $e['t'] : 0]);
            return [];
        case 'responderHoy':
            // Reaccionar o contestar: llega como un mensaje, citando el versículo que tenía puesto.
            $o = otro($e, $yo);
            $texto = campo($e, 'texto', TEXTO);
            limpio($texto);
            if ($texto === '') fallar(400, 'Escribe un mensaje');
            if (!acepta($id, $o['id']) || !acepta($o['id'], $id)) fallar(403, 'Primero hay que aceptar la conversación');
            // Sin decir cuál, es la última.
            $cual = is_int($e['t'] ?? null) ? $e['t'] : null;
            $h = fila('SELECT ref, vista, t FROM historias WHERE usuario = ? AND t > ? AND (? IS NULL OR t = ?) ORDER BY t DESC LIMIT 1', [$o['id'], time() - 86400, $cual, $cual]);
            if (!$h) fallar(404, 'Esa historia ya no se ve');
            limitar("enviar|$id", 60, 300);
            // Una reacción por historia: otra la reemplaza.
            $esReaccion = (bool) preg_match('/^[^\p{L}\p{N}]{1,8}$/u', $texto);
            if ($esReaccion) {
                foreach (correr('SELECT id, texto FROM mensajes WHERE de = ? AND para = ? AND hoy = 1 AND historia = ?', [$id, $o['id'], $h['t']])->fetchAll() as $m) {
                    if (!preg_match('/^[^\p{L}\p{N}]{1,8}$/u', $m['texto'])) continue;
                    correr('UPDATE mensajes SET texto = ? WHERE id = ?', [$texto, $m['id']]);
                    return ['id' => $m['id']];
                }
            }
            correr('INSERT INTO mensajes (de, para, texto, ref, vista, t, hoy, historia) VALUES (?, ?, ?, ?, ?, ?, 1, ?)', [$id, $o['id'], $texto, $h['ref'], $h['vista'], time(), $h['t']]);
            $n = (int) bd()->lastInsertId();
            $GLOBALS['despues'] = fn () => notificar($o['id'], ['con' => $yo['usuario'], 'mia' => $h['t'], 'titulo' => $yo['nombre']] + ($esReaccion ? ['texto' => "Reaccionó $texto a tu historia:", 'ref' => $h['ref'], 'version' => versionDe($h['vista'])]
                : (esSticker($texto) ? ['texto' => 'Respondió a tu historia con un sticker'] : ['texto' => 'Respondió a tu historia', 'dice' => $texto])));
            return ['id' => $n];
        case 'ecos':
            return ecos($id, ...pasajeDe($e));
        case 'eco':
            [$dia, $ref] = pasajeDe($e);
            $marca = campo($e, 'marca', 300);
            $frase = preg_replace('/\s+/u', ' ', campo($e, 'frase', 200));
            limpio($marca, $frase);
            if ($marca === '') fallar(400, 'Toca una parte del pasaje');
            limitar("eco|$id", 30, 3600);
            $primera = !fila('SELECT 1 FROM ecos WHERE usuario = ? AND dia = ?', [$id, $dia]);
            correr('INSERT INTO ecos VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (usuario, dia) DO UPDATE SET ref = excluded.ref, marca = excluded.marca, frase = excluded.frase', [$id, $dia, $ref, $marca, $frase, time()]);
            // Un aviso por día como mucho: solo a quien había respondido y seguía solo.
            if ($primera) $GLOBALS['despues'] = function () use ($id, $yo, $dia, $ref) {
                foreach (ecosDe($id, $dia, $ref) as $a) {
                    if (count(ecosDe($a['id'], $dia, $ref)) === 1) notificar($a['id'], ['eco' => true, 'titulo' => $yo['nombre'], 'texto' => 'También respondió al pasaje de hoy']);
                }
            };
            return ecos($id, $dia, $ref);
        case 'quitarEco':
            [$dia, $ref] = pasajeDe($e);
            correr('DELETE FROM ecos WHERE usuario = ? AND dia = ?', [$id, $dia]);
            return ecos($id, $dia, $ref);
        case 'gesto':
            [$dia, $ref] = pasajeDe($e);
            $o = otro($e, $yo);
            $gesto = campo($e, 'texto', 8);
            if (!preg_match('/^[^\p{L}\p{N}\s]{1,8}$/u', $gesto)) fallar(400, 'Elige una reacción');
            if (!fila('SELECT 1 FROM ecos WHERE usuario = ? AND dia = ? AND ref = ?', [$id, $dia, $ref]) || !array_filter(ecosDe($id, $dia, $ref), fn ($h) => $h['id'] === $o['id'])) fallar(404, 'Esa respuesta ya no se ve');
            limitar("gesto|$id", 60, 300);
            $primera = !fila('SELECT 1 FROM gestos WHERE a = ? AND dia = ? AND de = ?', [$o['id'], $dia, $id]);
            correr('INSERT OR REPLACE INTO gestos (de, a, dia, gesto) VALUES (?, ?, ?, ?)', [$id, $o['id'], $dia, $gesto]);
            if ($primera) $GLOBALS['despues'] = fn () => notificar($o['id'], ['eco' => true, 'titulo' => $yo['nombre'], 'texto' => "Reaccionó $gesto a tu respuesta del pasaje de hoy"]);
            return [];
        case 'leerJuntos':
            $o = otro($e, $yo);
            $plan = campo($e, 'plan', 20);
            if (!isset(PLANES[$plan])) fallar(400, 'Elige una lectura');
            if (!acepta($id, $o['id']) || !acepta($o['id'], $id)) fallar(403, 'Primero hay que aceptar la conversación');
            // Si ya la empezaron hace poco, se sigue esa.
            $l = fila('SELECT id FROM lecturas WHERE plan = :plan AND t > :t AND ((a = :yo AND b = :otro) OR (a = :otro AND b = :yo)) ORDER BY id DESC', ['plan' => $plan, 't' => time() - 30 * 86400, 'yo' => $id, 'otro' => $o['id']]);
            if ($l) return ['id' => $l['id']];
            limitar("juntos|$id", 20, 86400);
            correr('INSERT INTO lecturas (a, b, plan, t) VALUES (?, ?, ?, ?)', [$id, $o['id'], $plan, time()]);
            $n = (int) bd()->lastInsertId();
            correr("INSERT INTO mensajes (de, para, texto, t, lectura) VALUES (?, ?, '', ?, ?)", [$id, $o['id'], time(), $n]);
            $GLOBALS['despues'] = fn () => notificar($o['id'], ['con' => $yo['usuario'], 'titulo' => $yo['nombre'], 'texto' => 'Te invita a leer ' . NOMBRES[$plan] . ' de a dos']);
            return ['id' => $n];
        case 'lectura':
            return lectura($e, $id);
        case 'avance':
            [$l, $o] = lecturaDe($e, $id);
            $dia = $e['dia'] ?? null;
            if (!is_int($dia) || $dia < 0 || $dia >= PLANES[$l['plan']]) fallar(400, 'Ese capítulo no está en la lectura');
            $frase = campo($e, 'frase', 280);
            limpio($frase);
            limitar("avance|$id", 60, 3600);
            $primera = !fila('SELECT 1 FROM avances WHERE lectura = ? AND usuario = ? AND dia = ?', [$l['id'], $id, $dia]);
            correr('INSERT OR REPLACE INTO avances VALUES (?, ?, ?, ?, ?)', [$l['id'], $id, $dia, $frase, time()]);
            if ($primera) correr("INSERT INTO mensajes (de, para, texto, t, lectura, avance) VALUES (?, ?, '', ?, ?, ?)", [$id, $o['id'], time(), $l['id'], $dia + 1]);
            if ($primera) $GLOBALS['despues'] = fn () => notificar($o['id'], ['con' => $yo['usuario'], 'titulo' => $yo['nombre'], 'texto' => 'Leyó el capítulo ' . ($dia + 1) . ' de ' . NOMBRES[$l['plan']] . ($frase === '' ? '' : ' y te dejó una frase')]);
            return lectura($e, $id);
        case 'crearGrupo':
            $nombre = nombreGrupo($e);
            $amigos = amigosPara($e, $id);
            limitar("grupo|$id", 10, 86400, 'Ya creaste muchos grupos hoy. Prueba mañana');
            bd()->beginTransaction();
            try {
                correr('INSERT INTO grupos (nombre, dueno, t) VALUES (?, ?, ?)', [$nombre, $id, time()]);
                $g = (int) bd()->lastInsertId();
                correr("INSERT INTO miembros (grupo, usuario, estado, t) VALUES (?, ?, 'dentro', ?)", [$g, $id, time()]);
                invitarAGrupo($g, $yo, $amigos);
                bd()->commit();
            } catch (Throwable $x) { bd()->rollBack(); throw $x; }
            return ['id' => $g];
        case 'invitarAGrupo':
            return ['no' => invitarAGrupo(grupoMio($e, $id)['id'], $yo, amigosPara($e, $id))];
        case 'grupo':
            // Lo mismo antes y después de aceptar: el nombre y quiénes están. De cada uno, solo usuario y nombre.
            $g = grupo($e, $id, true);
            correr('UPDATE miembros SET visto = 1 WHERE grupo = ? AND usuario = ?', [$g['id'], $id]);
            return ['id' => $g['id'], 'nombre' => $g['nombre'], 'estado' => $g['estado'], 'silencio' => (bool) $g['silencio'], 'mio' => $g['dueno'] === $id, 'personas' => array_map(fn ($p) => [
                'usuario' => $p['usuario'], 'nombre' => $p['nombre'], 'dentro' => $p['estado'] === 'dentro', 'creador' => $p['id'] === $g['dueno'], 'yo' => $p['id'] === $id,
                'estado' => match (true) {
                    $p['id'] === $id => null,
                    bloqueado($id, $p['id']) => 'bloqueado',
                    (bool) fila('SELECT 1 FROM separados WHERE de = ? AND a = ?', [$id, $p['id']]) => 'separado',
                    default => estado(acepta($id, $p['id']), acepta($p['id'], $id)),
                },
            ], correr("SELECT u.id, u.usuario, u.nombre, m.estado FROM miembros m JOIN usuarios u ON u.id = m.usuario WHERE m.grupo = ? AND m.estado <> 'fuera' AND u.suspendido = 0
                ORDER BY u.id = ? DESC, m.estado, m.t, u.id", [$g['id'], $g['dueno'] ?? 0])->fetchAll())];
        case 'responderGrupo':
            $g = grupo($e, $id, true);
            if ($g['estado'] === 'dentro') return [];
            if (empty($e['si'])) { dejarGrupo($g, $id); return []; }
            // Lo que se dijo antes de entrar no se ve.
            $hasta = fila('SELECT COALESCE(MAX(id), 0) id FROM dichos WHERE grupo = ?', [$g['id']])['id'];
            correr("UPDATE miembros SET estado = 'dentro', t = ?, desde = ?, leido = ?, rechazos = 0, rechazada = NULL WHERE grupo = ? AND usuario = ?", [time(), $hasta, $hasta, $g['id'], $id]);
            return [];
        case 'salirDeGrupo':
            dejarGrupo(grupo($e, $id), $id);
            return [];
        case 'quitarDeGrupo':
            $g = grupoMio($e, $id);
            $o = fila('SELECT id FROM usuarios WHERE usuario = ?', [nombreUsuario($e, 'con')]);
            if (!$o || $o['id'] === $id) fallar(404, 'Esa persona ya no está en el grupo');
            correr("UPDATE miembros SET estado = 'fuera' WHERE grupo = ? AND usuario = ?", [$g['id'], $o['id']]);
            return [];
        case 'editarGrupo':
            $g = grupoMio($e, $id);
            $nombre = nombreGrupo($e);
            limitar("grupoNombre|$id", 20, 3600);
            correr('UPDATE grupos SET nombre = ? WHERE id = ?', [$nombre, $g['id']]);
            return ['nombre' => $nombre];
        case 'silenciarGrupo':
            correr('UPDATE miembros SET silencio = ? WHERE grupo = ? AND usuario = ?', [(int) !empty($e['valor']), grupo($e, $id)['id'], $id]);
            return [];
        case 'chatGrupo':
            $g = grupo($e, $id);
            $desde = max($g['desde'], is_int($e['desde'] ?? null) ? $e['desde'] : 0);
            $antes = is_int($e['antes'] ?? null) ? $e['antes'] : PHP_INT_MAX;
            $ms = correr('SELECT d.id, d.texto, d.ref, d.vista, d.t, d.de, d.clave, d.responde, u.usuario, u.nombre FROM dichos d JOIN usuarios u ON u.id = d.de
                WHERE d.grupo = ? AND d.id > ? AND d.id < ? AND u.suspendido = 0 AND NOT ' . seOcultan($id, 'd.de') . ' ORDER BY d.id DESC LIMIT 201', [$g['id'], $desde, $antes])->fetchAll();
            $hayMas = count($ms) > 200;
            $ms = array_slice($ms, 0, 200);
            $tramo = max($g['desde'] + 1, min(is_int($e['primero'] ?? null) ? $e['primero'] : PHP_INT_MAX, $ms ? end($ms)['id'] : PHP_INT_MAX));
            if ($ms) correr('UPDATE miembros SET leido = MAX(leido, ?) WHERE grupo = ? AND usuario = ?', [$ms[0]['id'], $g['id'], $id]);
            return ['nombre' => $g['nombre'], 'silencio' => (bool) $g['silencio'], 'mio' => $g['dueno'] === $id, 'hayMas' => $hayMas,
                'cuantos' => fila("SELECT COUNT(*) n FROM miembros m JOIN usuarios u ON u.id = m.usuario WHERE m.grupo = ? AND m.estado = 'dentro' AND u.suspendido = 0", [$g['id']])['n'],
                'corazones' => array_map(fn ($c) => ['mio' => (bool) $c['mio']] + $c, correr('SELECT c.mensaje AS id, MAX(c.usuario = ?) AS mio, COUNT(*) AS n FROM amores c JOIN dichos d ON d.id = c.mensaje
                    WHERE d.grupo = ? AND d.id >= ? AND NOT ' . seOcultan($id, 'c.usuario') . ' GROUP BY c.mensaje ORDER BY c.mensaje DESC LIMIT 2000', [$id, $g['id'], $tramo])->fetchAll()),
                'mensajes' => array_map(function ($m) use ($g, $id) {
                    // Lo citado puede ser de antes de que entrara, o de alguien con quien no se ve.
                    $c = $m['responde'] ? dicho($g, $id, $m['responde']) : null;
                    return ['id' => $m['id'], 'texto' => $m['texto'], 'ref' => $m['ref'], 'vista' => $m['vista'], 't' => $m['t'], 'mio' => $m['de'] === $id, 'de' => ['usuario' => $m['usuario'], 'nombre' => $m['nombre']],
                        'responde' => $c ? ['id' => $c['id'], 'texto' => $c['texto'], 'ref' => $c['ref'], 'mio' => $c['de'] === $id, 'quien' => $c['nombre']] : null] + ($m['de'] === $id && $m['clave'] ? ['clave' => $m['clave']] : []);
                }, array_reverse($ms))];
        case 'enviarGrupo':
            $clave = campo($e, 'clave', 36) ?: null;
            if ($clave && !preg_match('/^[0-9a-f-]{36}$/D', $clave)) fallar(400, 'Datos incompletos');
            $repetido = fn () => $clave ? fila('SELECT id FROM dichos WHERE de = ? AND clave = ?', [$id, $clave]) : null;
            if ($ya = $repetido()) return $ya;
            $g = grupo($e, $id);
            $texto = campo($e, 'texto', TEXTO);
            $ref = campo($e, 'ref', 30) ?: null;
            if ($texto === '' && !$ref) fallar(400, 'Escribe un mensaje');
            limpio($texto);
            if ($ref && !enviable($ref)) fallar(400, 'Ese pasaje no existe');
            $vista = $ref ? (campo($e, 'vista', 420) ?: null) : null;
            if ($vista && !preg_match(VISTA, $vista)) fallar(400, 'Datos incompletos');
            vistaLimpia($vista);
            $responde = $e['responde'] ?? null;
            if ($responde !== null && !dicho($g, $id, $responde)) fallar(404, 'El mensaje que respondes ya no está');
            limitar("enviar|$id", 60, 300);
            if (!correr('INSERT INTO dichos (grupo, de, texto, ref, vista, t, responde, clave) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING', [$g['id'], $id, $texto, $ref, $vista, time(), $responde, $clave])->rowCount()) {
                return $repetido() ?? fallar(500, 'Algo falló en el servidor. Prueba en un momento');
            }
            $nuevo = (int) bd()->lastInsertId();
            $aviso = ['grupo' => $g['id'], 'titulo' => $g['nombre']] + match (true) {
                (bool) $ref => ['texto' => "{$yo['nombre']} envió", 'ref' => $ref, 'version' => versionDe($vista)] + ($texto === '' || esSticker($texto) ? [] : ['dice' => $texto]),
                esSticker($texto) => ['texto' => "{$yo['nombre']} mandó un sticker"],
                default => ['texto' => "{$yo['nombre']} escribió", 'dice' => "{$yo['nombre']}: $texto", 'solo' => true],
            };
            $GLOBALS['despues'] = function () use ($g, $id, $aviso) {
                foreach (correr("SELECT m.usuario FROM miembros m WHERE m.grupo = ? AND m.estado = 'dentro' AND m.silencio = 0 AND m.usuario <> ? AND NOT " . seOcultan($id, 'm.usuario'), [$g['id'], $id])->fetchAll(PDO::FETCH_COLUMN) as $a) notificar($a, $aviso);
            };
            return ['id' => $nuevo];
        case 'corazonGrupo':
            $g = grupo($e, $id);
            $m = dicho($g, $id, $e['mensaje'] ?? null) ?? fallar(404, 'Ese mensaje ya no está');
            limitar("corazon|$id", 120, 300);
            correr(!empty($e['valor']) ? 'INSERT OR IGNORE INTO amores VALUES (?, ?)' : 'DELETE FROM amores WHERE mensaje = ? AND usuario = ?', [$m['id'], $id]);
            return [];
        case 'denunciarGrupo':
            // Un mensaje es contra quien lo escribió, y se bloquea. El grupo entero, contra quien lo administra, y se sale.
            $g = grupo($e, $id, true);
            $motivo = $e['motivo'] ?? '';
            if (!in_array($motivo, ['acoso', 'sexual', 'suplantacion', 'otro'], true)) fallar(400, 'Elige un motivo');
            $detalle = campo($e, 'detalle', 500);
            $m = isset($e['mensaje']) ? (($g['estado'] === 'dentro' ? dicho($g, $id, $e['mensaje']) : null) ?? fallar(404, 'Ese mensaje ya no está')) : null;
            $o = fila('SELECT * FROM usuarios WHERE id = ?', [$m ? $m['de'] : $g['dueno']]);
            if (!$o || $o['id'] === $id) fallar(400, $m ? 'Ese mensaje es tuyo' : 'Este grupo lo administras tú. Puedes denunciar un mensaje');
            limitar("denunciar|$id", 10, 86400);
            $charla = $g['estado'] === 'dentro' ? correr('SELECT u.usuario AS de, d.de = ? AS suyo, d.texto, d.ref, d.t FROM dichos d JOIN usuarios u ON u.id = d.de WHERE d.grupo = ? AND d.id > ? AND NOT ' . seOcultan($id, 'd.de') . ' ORDER BY d.id DESC LIMIT 60', [$o['id'], $g['id'], $g['desde']])->fetchAll() : [];
            $copia = ['nombre' => $o['nombre'], 'bio' => $o['bio'], 'grupo' => $g['nombre'], 'denunciado' => $m ? array_intersect_key($m, ['texto' => 1, 'ref' => 1, 't' => 1]) : null, 'mensajes' => array_reverse($charla)];
            correr('INSERT INTO denuncias (t, quien, contra, motivo, detalle, copia) VALUES (?, ?, ?, ?, ?, ?)', [time(), $yo['usuario'], $o['usuario'], $motivo, $detalle, json_encode($copia, JSON_UNESCAPED_UNICODE)]);
            $d = ['id' => (int) bd()->lastInsertId(), 'quien' => $yo['usuario'], 'contra' => $o['usuario'], 'motivo' => $motivo];
            if ($m) bloquear($id, $o['id']);
            else dejarGrupo($g, $id);
            $GLOBALS['despues'] = fn () => avisarDenuncia($d);
            return [];
        case 'bloqueados':
            return ['personas' => correr('SELECT u.usuario, u.nombre FROM bloqueos b JOIN usuarios u ON u.id = b.a WHERE b.de = ? ORDER BY u.nombre', [$id])->fetchAll()];
        case 'aceptar':
            $o = otro($e, $yo);
            if (bloqueado($o['id'], $id) || !acepta($o['id'], $id)) fallar(404, 'Esa invitación ya no está');
            if (bloqueado($id, $o['id'])) fallar(403, 'Tienes bloqueada a esta persona');
            hacerseAmigos($yo, $o);
            return [];
        case 'ocultar':
            // Rechazar una invitación o quitar un chat: deja de verse aquí. La otra persona no se entera.
            $o = otro($e, $yo);
            $hasta = fila('SELECT MAX(id) id FROM mensajes WHERE (de = :yo AND para = :otro) OR (de = :otro AND para = :yo)', ['yo' => $id, 'otro' => $o['id']])['id'];
            // Rechazarla dos veces seguidas, o cuando ya no se ve, cuenta una sola.
            if (acepta($o['id'], $id) && !acepta($id, $o['id']) && llego($o['id'], $id)) correr('UPDATE invitaciones SET rechazada = ?, rechazos = 1 + segunda, nota = \'\' WHERE de = ? AND a = ?', [time(), $o['id'], $id]);
            // Sin mensajes, se oculta la invitación sola.
            if ($hasta || acepta($id, $o['id']) || acepta($o['id'], $id)) {
                correr('INSERT OR REPLACE INTO ocultos VALUES (?, ?, ?)', [$id, $o['id'], $hasta ?? 0]);
                correr('UPDATE mensajes SET leido = 1 WHERE de = ? AND para = ?', [$o['id'], $id]);
                correr('UPDATE invitaciones SET leida = 1 WHERE de = ? AND a = ?', [$o['id'], $id]);
            }
            return [];
    }
    fallar(404, 'Acción desconocida');
}

if (defined('SOLO_FUNCIONES')) return; // lo usa diario.php

$origenes = explode(',', getenv('ROLLO_ORIGENES') ?: 'https://rollobiblia.com');
if (in_array($_SERVER['HTTP_ORIGIN'] ?? '', $origenes, true)) header('Access-Control-Allow-Origin: ' . $_SERVER['HTTP_ORIGIN']);
header('Vary: Origin');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && preg_match('/^[0-9a-f]{32}$/D', is_string($_GET['foto'] ?? null) ? $_GET['foto'] : '')) {
        $f = fila('SELECT datos FROM fotos WHERE id = ? UNION ALL SELECT datos FROM portadas WHERE id = ?', [$_GET['foto'], $_GET['foto']]);
        if (!$f) fallar(404, 'Esa foto ya no está');
        header('Content-Type: image/' . (str_starts_with($f['datos'], 'RIFF') ? 'webp' : 'jpeg')); // las de antes son JPEG
        header('Cache-Control: private, max-age=31536000, immutable');
        header('Cross-Origin-Resource-Policy: cross-origin');
        exit($f['datos']);
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') fallar(405, 'Rollo');
    $cuerpo = file_get_contents('php://input', length: 700001);
    $entrada = strlen($cuerpo) > 700000 ? null : json_decode($cuerpo, true, 5);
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
if ($despues) {
    if (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
    try { $despues(); } catch (Throwable $x) { error_log((string) $x); }
}
