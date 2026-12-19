<?php
if (!in_array($_SERVER['REQUEST_METHOD'] ?? 'GET', ['GET', 'HEAD'], true)) {
    http_response_code(405);
    header('Allow: GET, HEAD');
    exit;
}

$editionRegistry = require __DIR__ . '/../includes/toptravel-editions.php';
$requestedEdition = $_GET['edition'] ?? $editionRegistry['active'];
$edition = is_string($requestedEdition)
    ? ($editionRegistry['editions'][$requestedEdition] ?? null)
    : null;
$relativePdf = $edition['pdf'] ?? '';
$uploadsRoot = realpath(__DIR__ . '/../uploads');
$resolvedPdf = $relativePdf !== '' ? realpath(__DIR__ . '/../' . $relativePdf) : false;
$pdfAllowed = $edition
    && ($edition['status'] ?? '') === 'published'
    && str_ends_with(strtolower($relativePdf), '.pdf')
    && $uploadsRoot !== false
    && $resolvedPdf !== false
    && str_starts_with($resolvedPdf, $uploadsRoot . DIRECTORY_SEPARATOR)
    && is_readable($resolvedPdf);

if (!$pdfAllowed) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=UTF-8');
    exit('Revista no disponible.');
}

$pdfPath = $resolvedPdf;
$fileSize = filesize($pdfPath);
$handle = fopen($pdfPath, 'rb');
if ($fileSize === false || $handle === false) {
    if ($handle !== false) {
        fclose($handle);
    }
    error_log('No se pudo abrir el PDF de Top Travel.');
    http_response_code(500);
    header('Content-Type: text/plain; charset=UTF-8');
    exit('No se pudo abrir la revista.');
}

$start = 0;
$end = $fileSize - 1;
$statusCode = 200;
$rangeHeader = trim($_SERVER['HTTP_RANGE'] ?? '');

if ($rangeHeader !== '') {
    if (str_contains($rangeHeader, ',') || !preg_match('/^bytes=(\d*)-(\d*)$/D', $rangeHeader, $matches)) {
        fclose($handle);
        http_response_code(416);
        header('Content-Range: bytes */' . $fileSize);
        exit;
    }

    if ($matches[1] === '') {
        $suffixLength = (int)$matches[2];
        if ($suffixLength <= 0) {
            fclose($handle);
            http_response_code(416);
            header('Content-Range: bytes */' . $fileSize);
            exit;
        }
        $start = max(0, $fileSize - $suffixLength);
    } else {
        $start = (int)$matches[1];
        if ($start >= $fileSize) {
            fclose($handle);
            http_response_code(416);
            header('Content-Range: bytes */' . $fileSize);
            exit;
        }
        if ($matches[2] !== '') {
            $end = min((int)$matches[2], $fileSize - 1);
        }
    }

    if ($end < $start) {
        fclose($handle);
        http_response_code(416);
        header('Content-Range: bytes */' . $fileSize);
        exit;
    }
    $statusCode = 206;
}

if (fseek($handle, $start) !== 0) {
    fclose($handle);
    error_log('No se pudo posicionar el archivo PDF de Top Travel.');
    http_response_code(500);
    header('Content-Type: text/plain; charset=UTF-8');
    exit('No se pudo leer la revista.');
}

while (ob_get_level() > 0) {
    ob_end_clean();
}
ini_set('zlib.output_compression', '0');
http_response_code($statusCode);
header('Content-Type: application/pdf');
header('X-Content-Type-Options: nosniff');
header('Accept-Ranges: bytes');
header('Cache-Control: public, max-age=86400');
header('Content-Length: ' . ($end - $start + 1));
if ($statusCode === 206) {
    header("Content-Range: bytes {$start}-{$end}/{$fileSize}");
}
header('Content-Disposition: inline; filename="TOP-TRAVEL.pdf"');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'HEAD') {
    $remaining = $end - $start + 1;
    while ($remaining > 0 && !feof($handle)) {
        $chunk = fread($handle, min(1024 * 1024, $remaining));
        if ($chunk === false || $chunk === '') {
            if ($remaining > 0) {
                error_log('Lectura incompleta del PDF de Top Travel.');
            }
            break;
        }
        echo $chunk;
        $remaining -= strlen($chunk);
        flush();
        if (connection_aborted()) {
            break;
        }
    }
}

fclose($handle);
