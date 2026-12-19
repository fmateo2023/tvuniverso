<?php
/**
 * TV Universo - Top Travel (Revista Digital)
 */

$newsletterMessage = '';
$newsletterError = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST' && ($_POST['form_name'] ?? '') === 'newsletter') {
    if (!validateCsrf()) {
        $newsletterError = 'No pudimos validar el formulario. Intenta nuevamente.';
    } else {
        $email = filter_var(trim($_POST['email'] ?? ''), FILTER_VALIDATE_EMAIL);
        if (!$email) {
            $newsletterError = 'Ingresa un correo electrónico válido.';
        } else {
            try {
                $stmt = $pdo->prepare("INSERT INTO contacts (name, email, subject, message) VALUES (:name, :email, :subject, :message)");
                $stmt->execute([
                    ':name' => 'Suscriptor Newsletter',
                    ':email' => $email,
                    ':subject' => 'Suscripción Top Travel',
                    ':message' => 'Solicitud de suscripción a las novedades de Top Travel.',
                ]);
                $newsletterMessage = 'Tu suscripción quedó registrada.';
            } catch (PDOException $e) {
                error_log('Error newsletter Top Travel: ' . $e->getMessage());
                $newsletterError = 'No pudimos registrar tu suscripción. Intenta más tarde.';
            }
        }
    }
}

$catFilter = isset($_GET['cat']) ? (int)$_GET['cat'] : 0;
$filters = ['type' => 'toptravel'];
if ($catFilter) {
    $filters['category_id'] = $catFilter;
}

$posts = getPosts($filters, 12);
$categories = getCategories('revista');
$hero = $posts[0] ?? null;
$heroImage = $hero['image_url'] ?? 'assets/images/toptravel.jpg';
$heroTitle = $hero['title'] ?? 'Descubre el mundo con Top Travel';
$heroExcerpt = $hero['excerpt'] ?? 'Destinos, hoteles y experiencias para viajar mejor.';
$editionRegistry = require __DIR__ . '/../includes/toptravel-editions.php';
$activeEdition = $editionRegistry['editions'][$editionRegistry['active']] ?? null;
$editionAvailable = $activeEdition
    && ($activeEdition['status'] ?? '') === 'published'
    && is_file(__DIR__ . '/../' . $activeEdition['pdf']);
$editionCover = $activeEdition['cover'] ?? 'assets/images/toptravel.jpg';
$editionLabel = $activeEdition['edition'] ?? 'Edición digital';
$editionTitle = $activeEdition['title'] ?? 'Top Travel';
$editionDescription = $activeEdition['description'] ?? 'Explora destinos, hoteles y experiencias seleccionadas por el equipo de Top Travel.';
$editionReaderUrl = 'index.php?page=toptravel-reader&edition=' . rawurlencode($activeEdition['id'] ?? '');
$editionDownloadUrl = $activeEdition
    ? implode('/', array_map('rawurlencode', explode('/', $activeEdition['pdf'])))
    : '';
?>

<section class="tt-hero" aria-labelledby="top-travel-title">
    <img class="tt-hero__img" src="<?= htmlspecialchars($heroImage, ENT_QUOTES, 'UTF-8') ?>" alt="" width="1600" height="900" fetchpriority="high">
    <div class="tu-container">
        <div class="tt-hero__inner">
            <span class="tt-hero__brand">Revista Top Travel</span>
            <h1 id="top-travel-title" class="tt-hero__title"><?= htmlspecialchars($heroTitle, ENT_QUOTES, 'UTF-8') ?></h1>
            <p class="tt-hero__lead"><?= htmlspecialchars($heroExcerpt, ENT_QUOTES, 'UTF-8') ?></p>
            <?php if ($hero): ?>
                <a class="tt-btn" href="index.php?page=post&amp;id=<?= (int)$hero['id'] ?>">Ver historia</a>
            <?php else: ?>
                <a class="tt-btn" href="#tt-destinos">Explorar destinos</a>
            <?php endif; ?>
        </div>
    </div>
</section>

<div class="tu-container">
    <div class="tu-ad" role="region" aria-label="Espacio publicitario">Publicidad</div>
</div>

<section class="tu-section" id="tt-destinos" aria-labelledby="tt-destinos-title">
    <div class="tu-container">
        <h2 id="tt-destinos-title" class="tu-section__title">Destinos destacados</h2>
        <div class="tabs" aria-label="Filtrar por categoría">
            <a href="index.php?page=toptravel" class="tab <?= !$catFilter ? 'tab--active' : '' ?>">Todos</a>
            <?php foreach ($categories as $cat): ?>
                <a href="index.php?page=toptravel&amp;cat=<?= (int)$cat['id'] ?>" class="tab <?= $catFilter === (int)$cat['id'] ? 'tab--active' : '' ?>">
                    <?= htmlspecialchars($cat['name'], ENT_QUOTES, 'UTF-8') ?>
                </a>
            <?php endforeach; ?>
        </div>

        <?php if (!empty($posts)): ?>
            <?php include __DIR__ . '/../includes/components/section-toptravel.php'; ?>
        <?php else: ?>
            <p class="tu-card__excerpt">No hay artículos en esta categoría.</p>
        <?php endif; ?>
    </div>
</section>

<?php if (!empty($posts)): ?>
<section class="tu-section" aria-labelledby="tt-month-title">
    <div class="tu-container">
        <h2 id="tt-month-title" class="tu-section__title">Destinos del mes</h2>
        <div class="tu-rail" role="region" aria-label="Carrusel de destinos del mes" tabindex="0">
            <?php foreach (array_slice($posts, 0, 8) as $post):
                tu_card([
                    'title' => $post['title'],
                    'url' => 'index.php?page=post&amp;id=' . (int)$post['id'],
                    'img' => $post['image_url'] ?? '',
                    'alt' => $post['title'],
                    'cat' => $post['category_name'] ?? 'Top Travel',
                    'excerpt' => $post['excerpt'] ?? '',
                    'time' => tu_reading_time($post['content'] ?? ''),
                ]);
            endforeach; ?>
        </div>
    </div>
</section>
<?php endif; ?>

<section class="tu-section" aria-labelledby="tt-issue-title">
    <div class="tu-container">
        <div class="tt-issue tt-issue--edition">
            <div class="tt-issue__visual">
                <img class="tt-issue__cover" src="<?= htmlspecialchars($editionCover, ENT_QUOTES, 'UTF-8') ?>" alt="Portada de <?= htmlspecialchars($editionTitle, ENT_QUOTES, 'UTF-8') ?>" width="480" height="640" loading="lazy">
                <span class="tt-issue__edition-tag"><?= htmlspecialchars($editionLabel, ENT_QUOTES, 'UTF-8') ?></span>
            </div>
            <div class="tt-issue__copy">
                <h2 id="tt-issue-title" class="tu-section__title">Edición digital</h2>
                <p class="tt-issue__eyebrow"><?= htmlspecialchars($editionTitle . ' · ' . $editionLabel, ENT_QUOTES, 'UTF-8') ?></p>
                <h3>Una nueva forma de explorar el mundo</h3>
                <p><?= htmlspecialchars($editionDescription, ENT_QUOTES, 'UTF-8') ?> Disfruta la revista con una experiencia interactiva: hojea sus páginas y amplía los detalles.</p>
                <?php if ($editionAvailable): ?>
                    <a class="tt-btn tt-btn--solid" href="<?= htmlspecialchars($editionReaderUrl, ENT_QUOTES, 'UTF-8') ?>">Leer revista</a>
                    <a class="tt-issue__download" href="<?= htmlspecialchars($editionDownloadUrl, ENT_QUOTES, 'UTF-8') ?>" download>Descargar PDF</a>
                <?php else: ?>
                    <p class="flipbook-reader__error" role="status">Esta edición no está disponible en este momento.</p>
                <?php endif; ?>
            </div>
        </div>
    </div>
</section>

<section class="tu-section" aria-labelledby="tt-news-title">
    <div class="tu-container">
        <div class="tt-news">
            <div>
                <h2 id="tt-news-title">Recibe inspiración de viaje</h2>
                <p>Suscríbete para recibir las novedades de Top Travel.</p>
            </div>
            <?php if ($newsletterMessage): ?>
                <p role="status"><?= htmlspecialchars($newsletterMessage, ENT_QUOTES, 'UTF-8') ?></p>
            <?php elseif ($newsletterError): ?>
                <p role="alert"><?= htmlspecialchars($newsletterError, ENT_QUOTES, 'UTF-8') ?></p>
            <?php endif; ?>
            <form method="POST" action="index.php?page=toptravel">
                <?= csrfField() ?>
                <input type="hidden" name="form_name" value="newsletter">
                <label class="tu-sr" for="tt-news-email">Correo electrónico</label>
                <input id="tt-news-email" name="email" type="email" autocomplete="email" required placeholder="tu@email.com">
                <button class="tt-btn tt-btn--solid" type="submit">Suscribirme</button>
            </form>
        </div>
    </div>
</section>
