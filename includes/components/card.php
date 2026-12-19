<?php
/**
 * Tarjeta de nota/video reutilizable.
 * Uso: tu_card(['title'=>'','url'=>'','img'=>'','cat'=>'','time'=>'1 min','excerpt'=>'','video'=>'0:45']);
 */
function tu_e(?string $s): string { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }

function tu_reading_time(string $content): string {
    $words = preg_split('/\s+/u', trim(strip_tags($content)), -1, PREG_SPLIT_NO_EMPTY);
    $minutes = max(1, (int) ceil(count($words ?: []) / 200));
    return $minutes . ' min de lectura';
}

function tu_card(array $i, bool $eager = false): void { ?>
  <article class="tu-card">
    <a href="<?= tu_e($i['url'] ?? '#') ?>" class="tu-card__media-link" aria-label="<?= tu_e($i['title'] ?? '') ?>">
      <div class="tu-card__media">
      <img src="<?= tu_e($i['img'] ?? '') ?>" alt="<?= tu_e($i['alt'] ?? $i['title'] ?? '') ?>"
           width="640" height="360" <?= $eager ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"' ?>>
      <?php if (!empty($i['video'])): ?><span class="tu-play" aria-label="Video: <?= tu_e($i['video']) ?>">▶ <span><?= tu_e($i['video']) ?></span></span><?php endif; ?>
      <?php if (!empty($i['badge'])): ?><span class="tu-card__badge"><?= tu_e($i['badge']) ?></span><?php endif; ?>
      </div>
    </a>
    <div class="tu-card__body">
      <h3 class="tu-card__title"><a href="<?= tu_e($i['url'] ?? '#') ?>"><?= tu_e($i['title'] ?? '') ?></a></h3>
      <?php if (!empty($i['excerpt'])): ?><p class="tu-card__excerpt"><?= tu_e($i['excerpt']) ?></p><?php endif; ?>
      <div class="tu-card__meta">
        <?php if (!empty($i['cat'])): ?><span class="tu-card__cat"><?= tu_e($i['cat']) ?></span><?php endif; ?>
        <?php if (!empty($i['time'])): ?><span><?= tu_e($i['time']) ?></span><?php endif; ?>
        <?php if (isset($i['views'])): ?><span><?= (int)$i['views'] ?> vistas</span><?php endif; ?>
      </div>
    </div>
  </article>
<?php }
