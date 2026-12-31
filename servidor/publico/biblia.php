<?php
// Capítulos de las versiones con derechos, que se piden a API.Bible: biblia.php?v=ntv&c=JHN.3
// Se guardan en su propia base, fuera de los respaldos y del repositorio, y se renuevan antes de los 30 días que piden sus términos.
declare(strict_types=1);

const BIBLIAS = ['nvi' => '01c25b8715dbb632-01', 'ntv' => '826f63861180e056-01', 'nbla' => 'ce11b813f9a27e20-01']; // id en API.Bible
const CAPITULOS = ['GEN' => 50, 'EXO' => 40, 'LEV' => 27, 'NUM' => 36, 'DEU' => 34, 'JOS' => 24, 'JDG' => 21, 'RUT' => 4, '1SA' => 31, '2SA' => 24, '1KI' => 22, '2KI' => 25, '1CH' => 29, '2CH' => 36,
    'EZR' => 10, 'NEH' => 13, 'EST' => 10, 'JOB' => 42, 'PSA' => 150, 'PRO' => 31, 'ECC' => 12, 'SNG' => 8, 'ISA' => 66, 'JER' => 52, 'LAM' => 5, 'EZK' => 48, 'DAN' => 12, 'HOS' => 14, 'JOL' => 3, 'AMO' => 9,
    'OBA' => 1, 'JON' => 4, 'MIC' => 7, 'NAM' => 3, 'HAB' => 3, 'ZEP' => 3, 'HAG' => 2, 'ZEC' => 14, 'MAL' => 4, 'MAT' => 28, 'MRK' => 16, 'LUK' => 24, 'JHN' => 21, 'ACT' => 28, 'ROM' => 16, '1CO' => 16,
    '2CO' => 13, 'GAL' => 6, 'EPH' => 6, 'PHP' => 4, 'COL' => 4, '1TH' => 5, '2TH' => 3, '1TI' => 6, '2TI' => 4, 'TIT' => 3, 'PHM' => 1, 'HEB' => 13, 'JAS' => 5, '1PE' => 5, '2PE' => 3, '1JN' => 5,
    '2JN' => 1, '3JN' => 1, 'JUD' => 1, 'REV' => 22];
const DIA = 86400;
const RENOVAR = 20 * DIA;
const VENCE = 22 * DIA; // más los 7 que puede quedar en el teléfono: siempre menos de 30
const TOPE = 4800; // pedidos cada 31 días; el plan gratis permite 5.000 por mes
// Por conexión y por hora. Una iglesia entera sale por la misma: lo ya guardado no cuesta nada y va holgado;
// lo que hay que ir a buscar gasta la cuota de todos.
const POR_HORA = 3000;
const NUEVOS = 300;
// Si API.Bible anda lenta o se cae, que no se lleve los procesos con los que también anda el chat.
const A_LA_VEZ = 8; // pedidos en curso; el servidor tiene 20 procesos
const TURNO = 2; // segundos que se espera un lugar
const FALLOS = 3; // en el último minuto: desde ahí no se le pide nada hasta que pase

final class Falta extends Exception {}
final class Frenado extends Exception {}

function base(): PDO {
    static $bd;
    if ($bd) return $bd;
    $bd = new PDO('sqlite:' . (getenv('ROLLO_BIBLIAS') ?: __DIR__ . '/../../datos/biblias.sqlite'), null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_TIMEOUT => 5]);
    $bd->exec('CREATE TABLE IF NOT EXISTS capitulos (id TEXT PRIMARY KEY, datos TEXT NOT NULL, t INTEGER NOT NULL) WITHOUT ROWID;
        CREATE TABLE IF NOT EXISTS pedidos (t INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS fallos (t INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS lectores (quien TEXT NOT NULL, hora INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (quien, hora)) WITHOUT ROWID;');
    return $bd;
}
function hacer(string $sql, array $v = []): PDOStatement { $s = base()->prepare($sql); $s->execute($v); return $s; }

// El contenido llega como un árbol de párrafos. Sale como la app guarda un capítulo: una lista de versículos,
// con 0 en los que la traducción une al anterior y '' en los que no trae.
function leerCapitulo(array $contenido): array {
    $versos = []; $notas = []; $titulo = ''; $v = 0;
    $texto = function (array $nodo) use (&$texto): string {
        if (($nodo['attrs']['style'] ?? '') === 'fr') return ''; // «3:16», ya se sabe
        return ($nodo['text'] ?? '') . implode('', array_map($texto, $nodo['items'] ?? []));
    };
    $andar = function (array $nodo) use (&$andar, &$versos, &$notas, &$titulo, &$v, $texto): void {
        $estilo = $nodo['attrs']['style'] ?? '';
        $nombre = $nodo['name'] ?? '';
        if ($nombre === 'verse') {
            if (!preg_match('/^(\d+)[a-z]?(?:\s*[-–,]\s*(\d+))?/u', (string) ($nodo['attrs']['number'] ?? ''), $m)) return;
            $v = (int) $m[1];
            $versos[$v] ??= '';
            for ($i = $v + 1; $i <= (int) ($m[2] ?? 0); $i++) $versos[$i] = 0;
            return;
        }
        if ($nombre === 'note') {
            $n = trim(preg_replace('/\s+/u', ' ', $texto($nodo)));
            if ($n !== '' && $v && !str_starts_with($estilo, 'x')) $notas[$v][] = $n;
            return;
        }
        if ($nombre === 'para' && $estilo === 'd') { $titulo = trim($titulo . ' ' . sinNotas($nodo)); return; }
        // Títulos de sección, referencias paralelas y encabezados no son texto bíblico.
        if ($nombre === 'para' && preg_match('/^(?:s\d?|ms\d?|mr|r|sr|sp|sd\d?|cl|cp|cd|qa|rem|mt\d?|mte\d?|is\d?|ip|h|toc\d?)$/', $estilo)) return;
        if (in_array($nombre, ['para', 'cell', 'row'], true) && $v) $versos[$v] .= ' ';
        if (isset($nodo['text']) && $v) $versos[$v] .= $nodo['text'];
        foreach ($nodo['items'] ?? [] as $x) $andar($x);
    };
    foreach ($contenido as $nodo) $andar($nodo);
    if (!$versos) throw new Falta('capítulo sin versículos');
    $lista = [];
    for ($i = 1; $i <= max(array_keys($versos)); $i++) {
        $x = $versos[$i] ?? '';
        $lista[] = is_int($x) ? 0 : trim(preg_replace('/[\s¶]+/u', ' ', $x)); // la NBLA trae ¶ donde empieza un párrafo
    }
    return ['versos' => $lista, 'notas' => (object) $notas] + ($titulo === '' ? [] : ['titulo' => $titulo]);
}
function sinNotas(array $nodo): string {
    if (in_array($nodo['name'] ?? '', ['note', 'verse'], true)) return '';
    return trim(preg_replace('/\s+/u', ' ', ($nodo['text'] ?? '') . implode('', array_map(fn ($x) => sinNotas($x) . (str_ends_with($x['text'] ?? '', ' ') ? ' ' : ''), $nodo['items'] ?? []))));
}

// Uno de los lugares para pedir. Se libera al soltarlo, y también si el proceso se corta.
function lugar() {
    $carpeta = dirname(getenv('ROLLO_BIBLIAS') ?: __DIR__ . '/../../datos/biblias.sqlite');
    for ($hasta = microtime(true) + TURNO; ; usleep(50000)) {
        for ($i = 0; $i < A_LA_VEZ; $i++) {
            $f = fopen("$carpeta/biblia-$i.turno", 'c');
            if ($f && flock($f, LOCK_EX | LOCK_NB)) return $f;
        }
        if (microtime(true) > $hasta) throw new Falta('demasiados pedidos a la vez');
    }
}
function enPausa(): bool { return hacer('SELECT COUNT(*) FROM fallos WHERE t > ?', [time() - 60])->fetchColumn() >= FALLOS; }

function pedirCapitulo(string $version, string $cap): array {
    $llave = getenv('ROLLO_APIBIBLE') ?: trim((string) @file_get_contents(__DIR__ . '/../../datos/apibible.clave'));
    if ($llave === '') throw new Falta('sin clave');
    if (enPausa()) throw new Falta('en pausa: API.Bible está fallando');
    $lugar = lugar();
    if (enPausa()) throw new Falta('en pausa: API.Bible está fallando'); // pudo caerse mientras esperaba
    hacer('DELETE FROM pedidos WHERE t < ?', [time() - 31 * DIA]);
    if (hacer('SELECT COUNT(*) FROM pedidos')->fetchColumn() >= TOPE) throw new Falta('se llegó al tope del mes');
    // Se anota antes de pedir, para que varios juntos no se pasen del tope, y se borra si falla.
    hacer('INSERT INTO pedidos VALUES (?)', [time()]);
    $anotado = base()->lastInsertId();
    $q = http_build_query(['content-type' => 'json', 'include-notes' => 'true', 'include-titles' => 'true', 'include-chapter-numbers' => 'false', 'include-verse-numbers' => 'true', 'include-verse-spans' => 'false']);
    $r = @file_get_contents((getenv('ROLLO_APIBIBLE_URL') ?: 'https://rest.api.bible/v1') . '/bibles/' . BIBLIAS[$version] . "/chapters/$cap?$q", false,
        stream_context_create(['http' => ['header' => "api-key: $llave\r\nAccept: application/json", 'timeout' => 6, 'ignore_errors' => true, 'follow_location' => 0]]));
    $estado = (int) (explode(' ', http_get_last_response_headers()[0] ?? '')[1] ?? 0);
    $d = json_decode((string) $r, true);
    fclose($lugar);
    if ($estado !== 200) hacer('DELETE FROM pedidos WHERE rowid = ?', [$anotado]);
    if ($estado === 200) hacer('DELETE FROM fallos');
    elseif ($estado !== 404) hacer('INSERT INTO fallos VALUES (?)', [time()]); // 404: falta ese capítulo, no se cayó
    if ($estado !== 200 || !is_array($d['data']['content'] ?? null)) throw new Falta("API.Bible respondió $estado");
    return leerCapitulo($d['data']['content']) + ['fums' => $d['meta']['fumsToken'] ?? $d['meta']['fumsId'] ?? null];
}

function capitulo(string $version, string $cap, ?callable $alPedir = null): string {
    $id = "$version/$cap";
    $hay = hacer('SELECT datos, t FROM capitulos WHERE id = ? AND t > ?', [$id, time() - VENCE])->fetch();
    if ($hay) {
        // Lo que ya toca renovar se muestra igual y se renueva después de responder.
        if ($hay['t'] <= time() - RENOVAR) $GLOBALS['despues'] = fn () => traer($version, $cap);
        return $hay['datos'];
    }
    if ($alPedir) $alPedir();
    return traer($version, $cap);
}
function traer(string $version, string $cap): string {
    $id = "$version/$cap";
    try {
        $datos = json_encode(pedirCapitulo($version, $cap), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
    } catch (Falta $x) {
        error_log("Biblia $id: {$x->getMessage()}");
        throw $x;
    }
    hacer('DELETE FROM capitulos WHERE t < ?', [time() - VENCE]);
    hacer('INSERT OR REPLACE INTO capitulos VALUES (?, ?, ?)', [$id, $datos, time()]);
    return $datos;
}
$despues = null;

if (defined('SOLO_FUNCIONES')) return;

$origenes = explode(',', getenv('ROLLO_ORIGENES') ?: 'https://rollobiblia.com');
if (in_array($_SERVER['HTTP_ORIGIN'] ?? '', $origenes, true)) header('Access-Control-Allow-Origin: ' . $_SERVER['HTTP_ORIGIN']);
header('Vary: Origin');
header('Access-Control-Expose-Headers: Date');
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
$v = is_string($_GET['v'] ?? null) ? $_GET['v'] : '';
$c = is_string($_GET['c'] ?? null) ? $_GET['c'] : '';
if (!isset(BIBLIAS[$v]) || !preg_match('/^([A-Z0-9]{3})\.([1-9]\d{0,2})$/D', $c, $m) || $m[2] > (CAPITULOS[$m[1]] ?? 0)) { http_response_code(404); exit('{"error":"Ese capítulo no existe"}'); }
try {
    // Nadie necesita la Biblia entera en una hora: así no se puede copiar de corrido.
    $hora = intdiv(time(), 3600);
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    if ($ip === '127.0.0.1') $ip = $_SERVER['HTTP_X_REAL_IP'] ?? $ip;
    $quien = hash('sha256', "$hora $ip");
    hacer('DELETE FROM lectores WHERE hora < ?', [$hora]);
    $contar = function (string $quien, int $max) use ($hora): void {
        hacer('INSERT INTO lectores VALUES (?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1', [$quien, $hora]);
        if (hacer('SELECT n FROM lectores WHERE quien = ?', [$quien])->fetchColumn() > $max) throw new Frenado();
    };
    $contar($quien, POR_HORA);
    $datos = capitulo($v, $c, fn () => $contar("$quien nuevos", NUEVOS));
    header('Cache-Control: private, max-age=' . 7 * DIA);
    echo $datos;
    if ($despues) {
        if (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
        try { $despues(); } catch (Falta) {} // queda anotado; mientras no venza, sirve la copia
    }
} catch (Frenado) {
    http_response_code(429);
    echo '{"error":"Espera un rato y vuelve a probar"}';
} catch (Falta) {
    http_response_code(503);
    echo '{"error":"Esta versión no está disponible ahora"}';
} catch (Throwable $x) {
    error_log((string) $x);
    http_response_code(500);
    echo '{"error":"Algo falló en el servidor"}';
}
