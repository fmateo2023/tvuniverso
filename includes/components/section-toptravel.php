<?php
/**
 * Grid editorial asimétrico para Top Travel.
 *
 * @var array $posts
 */
require_once __DIR__ . '/card.php';
?>
<div class="tt-grid">
    <?php foreach (array_slice($posts, 0, 5) as $post):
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
