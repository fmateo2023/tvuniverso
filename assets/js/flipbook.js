import * as pdfjs from '../vendor/pdfjs/pdf.js';

(() => {
    const root = document.getElementById('topTravelFlipbook');
    if (!root) return;

    const bookElement = root.querySelector('[data-book]');
    const status = root.querySelector('[data-status]');
    const pageCount = root.querySelector('[data-page-count]');
    const thumbnailPanel = root.querySelector('#flipbookThumbnails');
    const thumbnailList = root.querySelector('[data-thumbnail-list]');
    const zoomLabel = root.querySelector('[data-zoom-level]');
    const pdfUrl = root.dataset.pdfUrl;
    const workerUrl = root.dataset.workerUrl;
    const scriptUrls = ['assets/vendor/page-flip/page-flip.browser.min.js'];
    const smallViewport = window.matchMedia('(max-width:767px)').matches;
    const compactFullscreen = window.matchMedia(
        '(max-width:767px), (max-height:600px), (pointer:coarse)',
    ).matches;
    const pageNodes = [];
    const pagePromises = new Map();
    const pageRenderPromises = new Map();
    const renderTasks = new Map();
    const renderedPages = new Set();
    const thumbnailCache = new Map();
    let pdfDocument;
    let pageFlip;
    let totalPages = 0;
    let zoom = 1;
    let thumbnailObserver;
    let thumbnailsBuilt = false;
    let pdfReady = false;
    let renderGeneration = 0;

    const setStatus = (message, isError = false) => {
        status.textContent = message;
        status.classList.toggle('is-error', isError);
        status.hidden = !message;
    };

    const loadScript = (src) => new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.onload = resolve;
        script.onerror = () => reject(new Error(`No se pudo cargar ${src}`));
        document.head.append(script);
    });

    const getPage = (pageNumber) => {
        if (!pagePromises.has(pageNumber)) {
            pagePromises.set(pageNumber, pdfDocument.getPage(pageNumber));
        }
        return pagePromises.get(pageNumber);
    };

    const makePageNode = (pageNumber) => {
        const page = document.createElement('div');
        page.className = 'flipbook__page';
        page.dataset.page = String(pageNumber);
        page.setAttribute('role', 'img');
        page.setAttribute('aria-label', `Página ${pageNumber} de la revista`);

        const canvas = document.createElement('canvas');
        canvas.className = 'flipbook__page-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        page.append(canvas);

        const placeholder = document.createElement('span');
        placeholder.className = 'flipbook__page-placeholder';
        placeholder.setAttribute('aria-hidden', 'true');
        placeholder.textContent = `Preparando página ${pageNumber}…`;
        page.append(placeholder);

        bookElement.append(page);
        pageNodes.push(page);
        return page;
    };

    const getPageSize = (pageNode) => {
        const rect = pageNode.getBoundingClientRect();
        const stage = root.querySelector('.flipbook__stage').getBoundingClientRect();
        const portrait = pageFlip?.getOrientation() === 'portrait';
        const availableWidth = rect.width || (portrait ? stage.width - 64 : (stage.width - 128) / 2);
        const availableHeight = rect.height || stage.height - 36;
        return {
            width: Math.max(120, availableWidth - 16),
            height: Math.max(180, availableHeight - 16),
        };
    };

    const renderPage = (pageNumber) => {
        const pageNode = pageNodes[pageNumber - 1];
        if (!pageNode || renderedPages.has(pageNumber)) return Promise.resolve();
        if (pageRenderPromises.has(pageNumber)) return pageRenderPromises.get(pageNumber);

        const promise = drawPage(pageNumber).finally(() => {
            pageRenderPromises.delete(pageNumber);
        });
        pageRenderPromises.set(pageNumber, promise);
        return promise;
    };

    const drawPage = async (pageNumber) => {
        const pageNode = pageNodes[pageNumber - 1];
        try {
            const pdfPage = await getPage(pageNumber);
            const baseViewport = pdfPage.getViewport({ scale: 1 });
            const size = getPageSize(pageNode);
            const fitScale = Math.min(size.width / baseViewport.width, size.height / baseViewport.height, 1.6);
            const outputScale = Math.min(window.devicePixelRatio || 1, 1.5);
            const renderViewport = pdfPage.getViewport({ scale: fitScale * outputScale });
            const canvas = pageNode.querySelector('canvas');
            const context = canvas.getContext('2d', { alpha: false });
            canvas.width = Math.ceil(renderViewport.width);
            canvas.height = Math.ceil(renderViewport.height);
            canvas.style.width = `${Math.ceil(baseViewport.width * fitScale)}px`;
            canvas.style.height = `${Math.ceil(baseViewport.height * fitScale)}px`;

            const task = pdfPage.render({ canvasContext: context, viewport: renderViewport });
            renderTasks.set(pageNumber, task);
            await task.promise;
            renderedPages.add(pageNumber);
            delete pageNode.dataset.error;
            pageNode.dataset.ready = 'true';
        } catch (error) {
            if (error?.name !== 'RenderingCancelledException') {
                console.error(`No se pudo renderizar la página ${pageNumber}:`, error);
                pageNode.dataset.error = 'true';
                pageNode.querySelector('.flipbook__page-placeholder').textContent =
                    `No se pudo mostrar la página ${pageNumber}. Intenta volver a abrirla.`;
            } else {
                requestAnimationFrame(() => renderVisiblePages());
            }
        } finally {
            renderTasks.delete(pageNumber);
        }
    };

    const renderVisiblePages = async () => {
        if (!pageFlip || !totalPages) return;
        const generation = ++renderGeneration;
        const current = pageFlip.getCurrentPageIndex();
        const isPortrait = pageFlip.getOrientation() === 'portrait';
        const keep = new Set();
        const visiblePages = isPortrait ? 1 : (current === 0 ? 1 : 2);
        const pageAhead = visiblePages + (isPortrait ? 0 : 1);
        for (let index = current; index < Math.min(totalPages, current + pageAhead); index += 1) {
            keep.add(index + 1);
        }
        for (const [pageNumber, task] of renderTasks) {
            if (!keep.has(pageNumber)) task.cancel();
        }

        const pagesToRender = [...keep].filter((pageNumber) => !renderedPages.has(pageNumber));
        for (const pageNumber of pagesToRender) {
            await renderPage(pageNumber);
        }
        if (generation !== renderGeneration) return;

        for (const pageNumber of [...renderedPages]) {
            if (keep.has(pageNumber)) continue;
            const canvas = pageNodes[pageNumber - 1]?.querySelector('canvas');
            if (canvas) {
                canvas.width = 0;
                canvas.height = 0;
            }
            renderedPages.delete(pageNumber);
        }
    };

    const refreshPageRendering = () => {
        for (const task of renderTasks.values()) task.cancel();
        renderedPages.clear();
        pageNodes.forEach((page) => {
            const canvas = page.querySelector('canvas');
            canvas.width = 0;
            canvas.height = 0;
            page.removeAttribute('data-ready');
        });
        updatePageControls();
        renderVisiblePages();
    };

    const updatePageLayout = () => {
        const settings = pageFlip.getSettings();
        settings.minWidth = smallViewport
            ? (document.fullscreenElement === root ? settings.maxWidth : 180)
            : 300;
        pageFlip.update();
        refreshPageRendering();
    };

    const updatePageControls = () => {
        if (!pageFlip) return;
        const current = pageFlip.getCurrentPageIndex();
        const previousButtons = root.querySelectorAll('[data-action="previous"]');
        const nextButtons = root.querySelectorAll('[data-action="next"]');
        previousButtons.forEach((button) => { button.disabled = current <= 0; });
        nextButtons.forEach((button) => { button.disabled = current >= totalPages - 1; });

        const isPortrait = pageFlip.getOrientation() === 'portrait';
        const first = current + 1;
        const last = current > 0 && !isPortrait ? Math.min(totalPages, current + 2) : first;
        pageCount.textContent = first === last
            ? `Página ${first} de ${totalPages}`
            : `Páginas ${first}–${last} de ${totalPages}`;

        thumbnailList.querySelectorAll('.flipbook__thumb').forEach((button) => {
            const currentPage = Number(button.dataset.page) === first;
            if (currentPage) button.setAttribute('aria-current', 'page');
            else button.removeAttribute('aria-current');
        });
    };

    const goToPage = (pageIndex) => {
        const target = Math.max(0, Math.min(totalPages - 1, pageIndex));
        pageFlip.turnToPage(target);
    };

    const goPrevious = () => {
        pageFlip.flipPrev();
    };

    const goNext = () => {
        pageFlip.flipNext();
    };

    const trimThumbnailCache = () => {
        while (thumbnailCache.size > 18) {
            const oldestPage = thumbnailCache.keys().next().value;
            const canvas = thumbnailCache.get(oldestPage);
            if (canvas) {
                canvas.width = 0;
                canvas.height = 0;
            }
            const button = thumbnailList.querySelector(`[data-page="${oldestPage}"]`);
            if (button) delete button.dataset.ready;
            thumbnailCache.delete(oldestPage);
        }
    };

    const renderThumbnail = async (button) => {
        if (button.dataset.loading === 'true' || button.dataset.ready === 'true') return;
        button.dataset.loading = 'true';
        const pageNumber = Number(button.dataset.page);
        try {
            const pdfPage = await getPage(pageNumber);
            const baseViewport = pdfPage.getViewport({ scale: 1 });
            const scale = Math.min(94 / baseViewport.width, 116 / baseViewport.height);
            const renderViewport = pdfPage.getViewport({ scale });
            const canvas = button.querySelector('canvas');
            canvas.width = Math.ceil(renderViewport.width);
            canvas.height = Math.ceil(renderViewport.height);
            const task = pdfPage.render({
                canvasContext: canvas.getContext('2d', { alpha: false }),
                viewport: renderViewport,
            });
            await task.promise;
            button.dataset.ready = 'true';
            thumbnailCache.delete(pageNumber);
            thumbnailCache.set(pageNumber, canvas);
            trimThumbnailCache();
        } catch (error) {
            console.error(`No se pudo generar la miniatura ${pageNumber}:`, error);
            button.dataset.error = 'true';
        } finally {
            delete button.dataset.loading;
        }
    };

    const buildThumbnails = () => {
        thumbnailObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) renderThumbnail(entry.target);
            });
        }, { root: thumbnailPanel, rootMargin: '100px 120px', threshold: 0.01 });

        const fragment = document.createDocumentFragment();
        for (let pageNumber = 1; pageNumber <= totalPages; pageNumber += 1) {
            const button = document.createElement('button');
            button.className = 'flipbook__thumb';
            button.type = 'button';
            button.dataset.page = String(pageNumber);
            button.setAttribute('aria-label', `Ir a la página ${pageNumber}`);
            const canvas = document.createElement('canvas');
            canvas.setAttribute('aria-hidden', 'true');
            const label = document.createElement('span');
            label.textContent = `Página ${pageNumber}`;
            button.append(canvas, label);
            button.addEventListener('click', () => {
                goToPage(pageNumber - 1);
                thumbnailPanel.hidden = true;
                root.querySelector('[data-action="thumbnails"]').setAttribute('aria-expanded', 'false');
            });
            fragment.append(button);
        }
        thumbnailList.append(fragment);
        thumbnailList.querySelectorAll('.flipbook__thumb').forEach((button) => thumbnailObserver.observe(button));
    };

    const setZoom = (value) => {
        zoom = Math.max(1, Math.min(1.75, value));
        root.style.setProperty('--flipbook-zoom', String(zoom));
        zoomLabel.textContent = `${Math.round(zoom * 100)}%`;
        root.querySelector('[data-action="zoom-out"]').disabled = zoom <= 1;
        root.querySelector('[data-action="zoom-in"]').disabled = zoom >= 1.75;
    };

    const initialize = async () => {
        try {
            setStatus('Cargando herramientas del lector…');
            await loadScript(scriptUrls[0]);

            const StPageFlip = window.St?.PageFlip;
            if (!pdfjs || !StPageFlip) {
                throw new Error('Las bibliotecas del lector no están disponibles.');
            }

            pdfjs.GlobalWorkerOptions.workerSrc = new URL(workerUrl, document.baseURI).href;
            const loadingTask = pdfjs.getDocument({
                url: pdfUrl,
                disableStream: true,
                disableAutoFetch: true,
                rangeChunkSize: 256 * 1024,
                useSystemFonts: true,
            });
            loadingTask.onProgress = ({ loaded, total }) => {
                if (!pdfReady && total > 0) setStatus(`Cargando revista… ${Math.min(100, Math.round((loaded / total) * 100))}%`);
                else if (!pdfReady) setStatus('Cargando revista…');
            };
            pdfDocument = await loadingTask.promise;
            totalPages = pdfDocument.numPages;

            const firstPdfPage = await getPage(1);
            const firstSize = firstPdfPage.getViewport({ scale: 1 });
            const aspectRatio = firstSize.width / firstSize.height;
            const pageWidth = Math.min(500, 760 * aspectRatio);
            const pageHeight = pageWidth / aspectRatio;

            for (let pageNumber = 1; pageNumber <= totalPages; pageNumber += 1) makePageNode(pageNumber);

            pageFlip = new StPageFlip(bookElement, {
                width: pageWidth,
                height: pageHeight,
                size: 'stretch',
                minWidth: smallViewport ? 180 : 300,
                maxWidth: 600,
                minHeight: 300,
                maxHeight: 820,
                autoSize: true,
                showCover: true,
                usePortrait: true,
                mobileScrollSupport: false,
                maxShadowOpacity: 0.24,
                flippingTime: 650,
                swipeDistance: 28,
            });
            pageFlip.on('flip', () => {
                updatePageControls();
                renderVisiblePages();
            });
            pageFlip.on('changeOrientation', () => {
                updatePageControls();
                renderVisiblePages();
            });
            pageFlip.on('init', () => {
                pageFlip.update();
                updatePageControls();
                renderVisiblePages();
            });
            pageFlip.loadFromHTML(bookElement.querySelectorAll('.flipbook__page'));
            let resizeTimer;
            window.addEventListener('resize', () => {
                window.clearTimeout(resizeTimer);
                resizeTimer = window.setTimeout(() => {
                    if (pageFlip) updatePageLayout();
                }, 180);
            }, { passive: true });

            root.querySelectorAll('[data-action="previous"]').forEach((button) => {
                button.addEventListener('click', goPrevious);
            });
            root.querySelectorAll('[data-action="next"]').forEach((button) => {
                button.addEventListener('click', goNext);
            });
            root.querySelector('[data-action="thumbnails"]').addEventListener('click', (event) => {
                const button = event.currentTarget;
                const open = button.getAttribute('aria-expanded') !== 'true';
                button.setAttribute('aria-expanded', String(open));
                thumbnailPanel.hidden = !open;
                if (open && !thumbnailsBuilt) {
                    buildThumbnails();
                    thumbnailsBuilt = true;
                }
            });
            root.querySelector('[data-action="zoom-in"]').addEventListener('click', () => setZoom(zoom + 0.25));
            root.querySelector('[data-action="zoom-out"]').addEventListener('click', () => setZoom(zoom - 0.25));

            const fullscreenButton = root.querySelector('[data-action="fullscreen"]');
            if (!root.requestFullscreen) fullscreenButton.disabled = true;
            fullscreenButton.addEventListener('click', async () => {
                try {
                    if (document.fullscreenElement === root) await document.exitFullscreen();
                    else await root.requestFullscreen();
                } catch (error) {
                    console.error('No se pudo cambiar el modo de pantalla completa:', error);
                    setStatus('El modo de pantalla completa no está disponible en este navegador.', true);
                }
            });
            document.addEventListener('fullscreenchange', () => {
                const active = document.fullscreenElement === root;
                fullscreenButton.setAttribute('aria-pressed', String(active));
                fullscreenButton.textContent = active && compactFullscreen ? 'Salir'
                    : active ? 'Salir de pantalla completa' : 'Pantalla completa';
                fullscreenButton.setAttribute('aria-label', active
                    ? 'Salir de pantalla completa'
                    : 'Pantalla completa');
                requestAnimationFrame(() => {
                    updatePageLayout();
                });
            });
            document.addEventListener('keydown', (event) => {
                if (event.key === 'Escape' && document.fullscreenElement === root) {
                    document.exitFullscreen();
                    return;
                }
                if (event.altKey || event.ctrlKey || event.metaKey
                    || (event.target instanceof Element && event.target.closest('button, input, textarea, select'))) return;
                if (event.key === 'ArrowLeft') {
                    event.preventDefault();
                    goPrevious();
                } else if (event.key === 'ArrowRight') {
                    event.preventDefault();
                    goNext();
                }
            });

            pdfReady = true;
            setZoom(1);
            setStatus('');
            updatePageControls();
            renderVisiblePages();
        } catch (error) {
            console.error('No se pudo iniciar el lector Top Travel:', error);
            setStatus('No se pudo cargar la revista. Verifica tu conexión o descarga el PDF para abrirlo directamente.', true);
            root.querySelectorAll('[data-action="previous"], [data-action="next"]').forEach((button) => {
                button.disabled = true;
            });
        }
    };

    window.addEventListener('pagehide', () => {
        renderTasks.forEach((task) => task.cancel());
        thumbnailObserver?.disconnect();
        pageFlip?.destroy();
        pdfDocument?.destroy();
    }, { once: true });

    initialize();
})();
