<?php
/**
 * TV Universo - Lo Más Top
 * Contenido más visto y videos virales
 */
require_once __DIR__ . '/../includes/components/card.php';

$topPosts = getPosts(['section' => 'top'], 8);
$topVideos = getVideos(['section' => 'top'], 6);
?>

<!-- Header -->
<div class="page-header">
    <div class="container">
        <span style="color:var(--verde);font-size:0.8rem;letter-spacing:3px;text-transform:uppercase;font-weight:600;">Destacados</span>
        <h1 class="page-header__title" style="margin-top:8px;">Lo Más <span>Top</span></h1>
        <div style="width:60px;height:3px;background:linear-gradient(90deg,var(--verde),var(--azul));margin-top:16px;border-radius:2px;"></div>
        <p class="page-header__desc" style="margin-top:12px;">El contenido más visto, los videos virales y lo que todos están hablando.</p>
    </div>
</div>

<!-- Contenido más visto -->
<section class="section">
    <div class="container">
        <h2 class="section__title">🔥 Contenido más visto</h2>
        <?php if (!empty($topPosts)): ?>
        <div class="tu-grid tu-grid--cards">
            <?php foreach ($topPosts as $i => $post): ?>
                <?php tu_card([
                    'title' => $post['title'],
                    'url' => 'index.php?page=post&id=' . (int)$post['id'],
                    'img' => $post['image_url'] ?? '',
                    'cat' => $post['category_name'] ?? '',
                    'excerpt' => $post['excerpt'] ?? '',
                    'time' => tu_reading_time($post['content'] ?? ''),
                    'badge' => '#' . ($i + 1) . ' Top',
                    'views' => (int)$post['views'],
                ]); ?>
            <?php endforeach; ?>
        </div>
        <?php else: ?>
        <p style="color:var(--text-secondary);text-align:center;padding:var(--space-2xl);">Próximamente contenido trending.</p>
        <?php endif; ?>
    </div>
</section>

<!-- Videos virales -->
<?php if (!empty($topVideos)): ?>
<section class="section section--dark">
    <div class="container">
        <h2 class="section__title">🎬 Videos virales</h2>
        <div class="tu-rail" role="region" aria-label="Videos virales" tabindex="0">
            <?php foreach ($topVideos as $video):
                tu_card([
                    'title' => $video['title'],
                    'url' => 'index.php?page=video&id=' . (int)$video['id'],
                    'img' => $video['thumbnail'] ?? '',
                    'cat' => $video['category_name'] ?? '',
                    'video' => 'Ver video',
                    'badge' => 'Viral',
                    'views' => (int)$video['views'],
                ]);
            endforeach; ?>
        </div>
    </div>
</section>
<?php endif; ?>
