<?php
/**
 * TV Universo - Canal 48
 * Noticias, videos, en vivo y categorías
 */
require_once __DIR__ . '/../includes/components/card.php';

$catFilter = isset($_GET['cat']) ? (int)$_GET['cat'] : 0;
$filters = ['type' => 'canal48'];
if ($catFilter) $filters['category_id'] = $catFilter;

$posts = getPosts($filters, 12);
$videos = getVideos(['section' => 'canal48'], 6);
$categories = getCategories('noticias');
?>

<!-- Header -->
<div class="page-header">
    <div class="container">
        <img src="assets/images/canal48_logo.png" alt="Canal 48" width="220" height="55" loading="lazy" style="height:55px;width:auto;object-fit:contain;margin-bottom:var(--space-md);">
        <span style="color:var(--azul);font-size:0.8rem;letter-spacing:3px;text-transform:uppercase;font-weight:600;">Televisión</span>
        <h1 class="page-header__title" style="margin-top:8px;"><span>Canal 48</span></h1>
        <div style="width:60px;height:3px;background:linear-gradient(90deg,var(--azul),var(--rosa));margin-top:16px;border-radius:2px;"></div>
        <p class="page-header__desc" style="margin-top:12px;">Noticias, videos y contenido en vivo. Tu fuente de información confiable.</p>
    </div>
</div>

<!-- En Vivo -->
<section class="section">
    <div class="container">
        <div class="live-banner">
            <div class="live-banner__info">
                <div class="live-dot"></div>
                <div>
                    <strong style="font-size:1.1rem;">Señal en vivo</strong>
                    <p style="color:var(--text-secondary);font-size:0.9rem;">Canal 48 transmitiendo las 24 horas</p>
                </div>
            </div>
            <span class="badge badge--live">● EN VIVO</span>
        </div>

        <!-- Placeholder de video en vivo -->
        <div style="background:var(--bg-block);border-radius:var(--radius-md);aspect-ratio:16/9;max-height:500px;display:flex;align-items:center;justify-content:center;margin-bottom:var(--space-2xl);">
            <div style="text-align:center;color:var(--text-muted);">
                <div style="font-size:3rem;margin-bottom:var(--space-md);">📺</div>
                <p style="font-size:1.1rem;font-weight:600;">Señal en vivo - Canal 48</p>
                <p style="font-size:0.9rem;">La transmisión estará disponible próximamente</p>
            </div>
        </div>
    </div>
</section>

<!-- Filtro por categorías -->
<section class="section section--dark">
    <div class="container">
        <h2 class="section__title">Noticias</h2>

        <div class="tabs">
            <a href="index.php?page=canal48" class="tab <?= !$catFilter ? 'tab--active' : '' ?>">Todas</a>
            <?php foreach ($categories as $cat): ?>
            <a href="index.php?page=canal48&cat=<?= $cat['id'] ?>" class="tab <?= $catFilter === (int)$cat['id'] ? 'tab--active' : '' ?>">
                <?= sanitize($cat['name']) ?>
            </a>
            <?php endforeach; ?>
        </div>

        <?php if (!empty($posts)): ?>
        <div class="tu-grid tu-grid--cards">
            <?php foreach ($posts as $post):
                tu_card([
                    'title' => $post['title'],
                    'url' => 'index.php?page=post&id=' . (int)$post['id'],
                    'img' => $post['image_url'] ?? '',
                    'cat' => $post['category_name'] ?? 'Canal 48',
                    'excerpt' => $post['excerpt'] ?? '',
                    'time' => tu_reading_time($post['content'] ?? ''),
                    'views' => (int)$post['views'],
                ]);
            endforeach; ?>
        </div>
        <?php else: ?>
        <p style="color:var(--text-secondary);text-align:center;padding:var(--space-2xl);">No hay noticias en esta categoría.</p>
        <?php endif; ?>
    </div>
</section>

<!-- Videos Canal 48 -->
<?php if (!empty($videos)): ?>
<section class="section">
    <div class="container">
        <h2 class="section__title">🎥 Videos</h2>
        <div class="tu-rail" role="region" aria-label="Videos de Canal 48" tabindex="0">
            <?php foreach ($videos as $video):
                tu_card([
                    'title' => $video['title'],
                    'url' => 'index.php?page=video&id=' . (int)$video['id'],
                    'img' => $video['thumbnail'] ?? '',
                    'cat' => $video['category_name'] ?? 'Canal 48',
                    'video' => 'Ver video',
                    'views' => (int)$video['views'],
                ]);
            endforeach; ?>
        </div>
    </div>
</section>
<?php endif; ?>
