<?php
/**
 * TV Universo - HOME
 * Estilo VOGA: Hero animado + Tendencia + Canal 48 + Top Travel
 */
require_once __DIR__ . '/../includes/components/card.php';

$heroImage = $settings['hero_image'] ?? '';
if (
    $heroImage === ''
    || (!filter_var($heroImage, FILTER_VALIDATE_URL) && !is_file(__DIR__ . '/../' . ltrim($heroImage, '/\\')))
) {
    $heroImage = 'uploads/hero/hero_inicio.webp';
}
$featuredPosts = getPosts(['featured' => true, 'section' => 'home'], 4);
$trendingPosts = getPosts(['section' => 'tendencia'], 4);
$canal48Posts = getPosts(['type' => 'canal48'], 4);
$travelPosts = getPosts(['type' => 'toptravel'], 4);
$featuredVideos = getVideos(['featured' => true], 4);
?>

<!-- HERO -->
<section class="hero hero--canal48">
    <div class="hero__bg" style="background-image: url('<?= sanitize($heroImage) ?>')"></div>
    <div class="hero__overlay"></div>
    <div class="container">
        <div class="hero__content">
            <h1 class="tu-sr">TV Digital 48</h1>
            <div class="hero__actions fade-up">
                <a href="index.php?page=canal48" class="btn btn--canal48">
                    Canal 48
                </a>
                <a href="index.php?page=toptravel" class="btn btn--travel">
                    Top Travel
                </a>
            </div>
        </div>
    </div>
</section>

<!-- TENDENCIA -->
<?php if (!empty($trendingPosts)): ?>
<section class="section">
    <div class="container">
        <div style="text-align:center;margin-bottom:var(--space-2xl);">
            <span style="color:var(--rosa);font-size:0.8rem;letter-spacing:3px;text-transform:uppercase;font-weight:600;">Lo último</span>
            <h2 class="tu-section__title">En Tendencia</h2>
            <div style="width:60px;height:3px;background:linear-gradient(90deg,var(--rosa),var(--amarillo));margin:16px auto 0;border-radius:2px;"></div>
        </div>
        <div class="tu-rail" role="region" aria-label="Contenido en tendencia" tabindex="0">
            <?php foreach ($trendingPosts as $post):
                tu_card([
                    'title' => $post['title'],
                    'url' => 'index.php?page=post&id=' . (int)$post['id'],
                    'img' => $post['image_url'] ?? '',
                    'cat' => $post['category_name'] ?? 'Tendencia',
                    'excerpt' => $post['excerpt'] ?? '',
                    'time' => tu_reading_time($post['content'] ?? ''),
                    'badge' => 'Tendencia',
                ]);
            endforeach; ?>
        </div>
    </div>
</section>
<?php endif; ?>

<!-- EXPLORAR / DESTACADOS -->
<?php if (!empty($featuredPosts)): ?>
<section class="section section--dark">
    <div class="container">
        <div style="text-align:center;margin-bottom:var(--space-2xl);">
            <span style="color:var(--azul);font-size:0.8rem;letter-spacing:3px;text-transform:uppercase;font-weight:600;">Destacados</span>
            <h2 class="tu-section__title">Explorar</h2>
            <div style="width:60px;height:3px;background:linear-gradient(90deg,var(--azul),var(--verde));margin:16px auto 0;border-radius:2px;"></div>
        </div>
        <div class="tu-grid tu-grid--cards">
            <?php foreach ($featuredPosts as $post):
                tu_card([
                    'title' => $post['title'],
                    'url' => 'index.php?page=post&id=' . (int)$post['id'],
                    'img' => $post['image_url'] ?? '',
                    'cat' => $post['category_name'] ?? '',
                    'excerpt' => $post['excerpt'] ?? '',
                    'time' => tu_reading_time($post['content'] ?? ''),
                    'badge' => $post['type'] === 'canal48' ? 'Canal 48' : 'Top Travel',
                ]);
            endforeach; ?>
        </div>
    </div>
</section>
<?php endif; ?>

<!-- SECCIÓN CANAL 48 -->
<?php if (!empty($canal48Posts)): ?>
<section class="section">
    <div class="container">
        <div style="text-align:center;margin-bottom:var(--space-2xl);">
            <img src="assets/images/canal48.jpg" alt="Canal 48" width="80" height="80" loading="lazy" style="width:80px;height:80px;border-radius:var(--radius-lg);object-fit:cover;margin:0 auto var(--space-md);box-shadow:var(--shadow-card);">
            <span style="color:var(--azul);font-size:0.8rem;letter-spacing:3px;text-transform:uppercase;font-weight:600;display:block;">Televisión</span>
            <h2 class="tu-section__title">Canal 48</h2>
            <div style="width:60px;height:3px;background:linear-gradient(90deg,var(--azul),var(--rosa));margin:16px auto 0;border-radius:2px;"></div>
        </div>
        <div class="tu-rail" role="region" aria-label="Noticias recientes de Canal 48" tabindex="0">
            <?php foreach ($canal48Posts as $post):
                tu_card([
                    'title' => $post['title'],
                    'url' => 'index.php?page=post&id=' . (int)$post['id'],
                    'img' => $post['image_url'] ?? '',
                    'cat' => $post['category_name'] ?? 'Canal 48',
                    'excerpt' => $post['excerpt'] ?? '',
                    'time' => tu_reading_time($post['content'] ?? ''),
                    'badge' => 'Canal 48',
                ]);
            endforeach; ?>
        </div>
        <div style="text-align:center;margin-top:var(--space-xl);">
            <a href="index.php?page=canal48" class="btn btn--primary btn--small">Ver todo Canal 48</a>
        </div>
    </div>
</section>
<?php endif; ?>

<!-- VIDEOS -->
<?php if (!empty($featuredVideos)): ?>
<section class="section section--dark">
    <div class="container">
        <div style="text-align:center;margin-bottom:var(--space-2xl);">
            <span style="color:var(--amarillo);font-size:0.8rem;letter-spacing:3px;text-transform:uppercase;font-weight:600;">Multimedia</span>
            <h2 class="tu-section__title">🎥 Videos</h2>
            <div style="width:60px;height:3px;background:linear-gradient(90deg,var(--amarillo),var(--rosa));margin:16px auto 0;border-radius:2px;"></div>
        </div>
        <div class="tu-rail" role="region" aria-label="Videos destacados" tabindex="0">
            <?php foreach ($featuredVideos as $video):
                tu_card([
                    'title' => $video['title'],
                    'url' => 'index.php?page=video&id=' . (int)$video['id'],
                    'img' => $video['thumbnail'] ?? '',
                    'cat' => $video['category_name'] ?? '',
                    'video' => 'Ver video',
                ]);
            endforeach; ?>
        </div>
    </div>
</section>
<?php endif; ?>

<!-- SECCIÓN TOP TRAVEL -->
<?php if (!empty($travelPosts)): ?>
<section class="section">
    <div class="container">
        <div style="text-align:center;margin-bottom:var(--space-2xl);">
            <img src="assets/images/toptravel.jpg" alt="Top Travel" width="80" height="80" loading="lazy" style="width:80px;height:80px;border-radius:var(--radius-lg);object-fit:cover;margin:0 auto var(--space-md);box-shadow:var(--shadow-card);">
            <span style="color:var(--cafe);font-size:0.8rem;letter-spacing:3px;text-transform:uppercase;font-weight:600;display:block;">Revista Digital</span>
            <h2 class="tu-section__title">Top Travel</h2>
            <div style="width:60px;height:3px;background:linear-gradient(90deg,var(--cafe),var(--verde));margin:16px auto 0;border-radius:2px;"></div>
        </div>
        <div class="tu-rail" role="region" aria-label="Artículos de Top Travel" tabindex="0">
            <?php foreach ($travelPosts as $post):
                tu_card([
                    'title' => $post['title'],
                    'url' => 'index.php?page=post&id=' . (int)$post['id'],
                    'img' => $post['image_url'] ?? '',
                    'cat' => $post['category_name'] ?? 'Top Travel',
                    'excerpt' => $post['excerpt'] ?? '',
                    'time' => tu_reading_time($post['content'] ?? ''),
                    'badge' => 'Top Travel',
                ]);
            endforeach; ?>
        </div>
        <div style="text-align:center;margin-top:var(--space-xl);">
            <a href="index.php?page=toptravel" class="btn btn--outline btn--small">Ver Top Travel</a>
        </div>
    </div>
</section>
<?php endif; ?>

<!-- CONOCE MÁS -->
<section class="section section--dark">
    <div class="container" style="text-align:center;max-width:700px;">
        <span style="color:var(--verde);font-size:0.8rem;letter-spacing:3px;text-transform:uppercase;font-weight:600;">Descubre</span>
        <h2 class="tu-section__title">Conoce más</h2>
        <div style="width:60px;height:3px;background:linear-gradient(90deg,var(--verde),var(--azul));margin:0 auto 24px;border-radius:2px;"></div>
        <p style="color:var(--text-secondary);margin-bottom:var(--space-xl);font-size:1.05rem;font-family:var(--font-heading);font-style:italic;">
            TV Universo integra lo mejor del periodismo, el entretenimiento y los viajes. Dos marcas, una sola plataforma.
        </p>
        <div style="display:flex;gap:var(--space-md);justify-content:center;flex-wrap:wrap;">
            <a href="index.php?page=nosotros" class="btn btn--outline">Sobre nosotros</a>
            <a href="index.php?page=contacto" class="btn btn--primary">Contáctanos</a>
        </div>
    </div>
</section>
