<?php
/**
 * TV Universo - Navbar
 * Estilo glass + gradient bar inspirado en PAGINA WEB.html
 */
$currentPage = $page ?? 'home';
?>
<header class="tu-header">
<nav class="navbar tu-header__bar tu-container" aria-label="Navegación principal">
    <div class="container navbar__inner">
        <a href="index.php" class="navbar__logo tu-header__logo" aria-label="TV Universo - Inicio">
            <img src="assets/images/hero_canal48.png" alt="" width="160" height="40" loading="lazy" style="height:40px;width:auto;object-fit:contain;">
        </a>

        <div class="navbar__menu tu-header__nav" id="primaryMenu">
            <a href="index.php" class="navbar__link <?= $currentPage === 'home' ? 'navbar__link--active' : '' ?>" <?= $currentPage === 'home' ? 'aria-current="page"' : '' ?>>Inicio</a>
            <a href="index.php?page=canal48" class="navbar__link <?= $currentPage === 'canal48' ? 'navbar__link--active' : '' ?>" <?= $currentPage === 'canal48' ? 'aria-current="page"' : '' ?>>Canal 48</a>
            <a href="index.php?page=top" class="navbar__link <?= $currentPage === 'top' ? 'navbar__link--active' : '' ?>" <?= $currentPage === 'top' ? 'aria-current="page"' : '' ?>>Lo +Top</a>
            <a href="index.php?page=toptravel" class="navbar__link <?= $currentPage === 'toptravel' ? 'navbar__link--active' : '' ?>" <?= $currentPage === 'toptravel' ? 'aria-current="page"' : '' ?>>Top Travel</a>
            <a href="index.php?page=nosotros" class="navbar__link <?= $currentPage === 'nosotros' ? 'navbar__link--active' : '' ?>" <?= $currentPage === 'nosotros' ? 'aria-current="page"' : '' ?>>Nosotros</a>
            <a href="index.php?page=contacto" class="navbar__link <?= $currentPage === 'contacto' ? 'navbar__link--active' : '' ?>" <?= $currentPage === 'contacto' ? 'aria-current="page"' : '' ?>>Contacto</a>
        </div>

        <button class="navbar__toggle tu-header__burger" type="button" aria-label="Abrir menú" aria-expanded="false" aria-controls="primaryMenu">☰</button>
    </div>
</nav>
<nav class="tu-channel-bar" aria-label="Secciones de contenido">
    <div class="tu-container">
        <a href="index.php?page=canal48" class="<?= $currentPage === 'canal48' ? 'is-active' : '' ?>">Canal 48</a>
        <a href="index.php?page=toptravel" class="<?= $currentPage === 'toptravel' ? 'is-active' : '' ?>">Top Travel</a>
        <a href="index.php?page=top" class="<?= $currentPage === 'top' ? 'is-active' : '' ?>">Lo + Top</a>
        <a href="index.php?page=nosotros">Nosotros</a>
        <a href="index.php?page=contacto">Contacto</a>
    </div>
</nav>
</header>
