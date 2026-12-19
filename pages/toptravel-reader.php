<?php
$editionRegistry = require __DIR__ . '/../includes/toptravel-editions.php';
$requestedEdition = $_GET['edition'] ?? $editionRegistry['active'];
$edition = is_string($requestedEdition)
    ? ($editionRegistry['editions'][$requestedEdition] ?? null)
    : null;
$editionPublished = $edition && ($edition['status'] ?? '') === 'published';
$pdfPath = $editionPublished ? __DIR__ . '/../' . $edition['pdf'] : '';
$pdfAvailable = $editionPublished && is_file($pdfPath) && is_readable($pdfPath);
$editionName = $pdfAvailable
    ? $edition['title'] . ' — ' . $edition['edition']
    : 'Edición no disponible';
$editionLabel = $editionPublished ? $edition['edition'] : 'REVISTA DIGITAL';
$pdfUrl = $pdfAvailable
    ? 'api/toptravel-pdf.php?edition=' . rawurlencode($edition['id'])
    : '';
$downloadUrl = $pdfAvailable
    ? implode('/', array_map('rawurlencode', explode('/', $edition['pdf'])))
    : '';
?>

<section class="flipbook-reader" aria-labelledby="flipbook-title">
    <div class="flipbook-reader__header">
        <a class="flipbook-reader__back" href="index.php?page=toptravel">← <span>Volver a Top Travel</span></a>
        <div>
            <p class="flipbook-reader__eyebrow">REVISTA DIGITAL · <?= htmlspecialchars($editionLabel, ENT_QUOTES, 'UTF-8') ?></p>
            <h1 id="flipbook-title"><?= htmlspecialchars($editionName, ENT_QUOTES, 'UTF-8') ?></h1>
        </div>
        <?php if ($pdfAvailable): ?>
            <a class="flipbook-reader__download" href="<?= htmlspecialchars($downloadUrl, ENT_QUOTES, 'UTF-8') ?>" download>Descargar PDF</a>
        <?php endif; ?>
    </div>

    <?php if (!$pdfAvailable): ?>
        <p class="flipbook-reader__error" role="alert">La revista no está disponible en este momento. Intenta nuevamente más tarde.</p>
    <?php else: ?>
        <div
            class="flipbook"
            id="topTravelFlipbook"
            data-pdf-url="<?= htmlspecialchars($pdfUrl, ENT_QUOTES, 'UTF-8') ?>"
            data-worker-url="assets/vendor/pdfjs/pdf.worker.js"
            aria-label="Lector de la revista Top Travel, séptima edición"
        >
            <div class="flipbook__toolbar" role="toolbar" aria-label="Controles de la revista">
                <div class="flipbook__navigation">
                    <button class="flipbook__control" type="button" data-action="previous" aria-label="Página anterior" disabled>‹</button>
                    <span class="flipbook__page-count" data-page-count aria-live="polite">Cargando revista…</span>
                    <button class="flipbook__control" type="button" data-action="next" aria-label="Página siguiente" disabled>›</button>
                </div>
                <div class="flipbook__tools">
                    <button class="flipbook__control" type="button" data-action="thumbnails" aria-expanded="false" aria-controls="flipbookThumbnails">Miniaturas</button>
                    <button class="flipbook__control" type="button" data-action="zoom-out" aria-label="Reducir zoom" disabled>−</button>
                    <span class="flipbook__zoom-label" data-zoom-level>100%</span>
                    <button class="flipbook__control" type="button" data-action="zoom-in" aria-label="Ampliar zoom">+</button>
                    <button class="flipbook__control" type="button" data-action="zoom-reset" aria-label="Restablecer zoom" disabled>↺</button>
                    <button class="flipbook__control" type="button" data-action="fullscreen" aria-pressed="false">Pantalla completa</button>
                </div>
            </div>

            <p class="flipbook__status" data-status role="status" aria-live="polite">Preparando el lector…</p>
            <div class="flipbook__thumbnails" id="flipbookThumbnails" hidden>
                <div class="flipbook__thumbnail-list" data-thumbnail-list aria-label="Miniaturas de páginas"></div>
            </div>

            <div class="flipbook__stage">
                <button class="flipbook__arrow flipbook__arrow--previous" type="button" data-action="previous" aria-label="Página anterior" disabled>‹</button>
                <div class="flipbook__viewport" data-viewport>
                    <div class="flipbook__book" data-book aria-label="Páginas de la revista"></div>
                </div>
                <button class="flipbook__arrow flipbook__arrow--next" type="button" data-action="next" aria-label="Página siguiente" disabled>›</button>
            </div>
            <p class="flipbook__hint">Usa las flechas, el teclado o desliza las páginas para navegar.</p>
            <noscript><p class="flipbook-reader__error">Activa JavaScript para utilizar el lector interactivo. También puedes descargar el PDF desde el botón superior.</p></noscript>
        </div>
        <script type="module" src="assets/js/flipbook.js?v=20261219-25"></script>
    <?php endif; ?>
</section>
