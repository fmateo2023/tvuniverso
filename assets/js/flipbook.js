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
    const pageNodes = [];
    const pagePromises = new Map();
    const pageRenderPromises = new Map();
    const renderTasks = new Map();
    const renderedPages = new Set();
    const thumbnailCache = new Map();
    const thumbnailQueue = [];
    const activePointers = new Map();
    let pdfDocument;
    let pageFlip;
    let totalPages = 0;
    let preferredPageIndex = 0;
    let isApplyingPageLayout = false;
    let zoom = 1;
    let panX = 0;
    let panY = 0;
    let activeThumbnailRenders = 0;
    let thumbnailObserver;
    let thumbnailsBuilt = false;
    let pdfReady = false;
    let renderGeneration = 0;
    let layoutGeneration = 0;
    let zoomRenderTimer;
    let layoutResizeObserver;
    let layoutTimer;
    let lastLayoutKey = '';
    let layoutChangePending = false;
    let pendingPageIndex = 0;
    let touchGesture;
    let lastTap;

    const getViewport = () => ({
        width: window.visualViewport?.width || window.innerWidth,
        height: window.visualViewport?.height || window.innerHeight,
    });

    const isPhoneViewport = () => {
        const { width, height } = getViewport();
        return width <= 767
            || (Math.max(width, height) <= 950
                && (window.matchMedia('(pointer:coarse)').matches || height <= 500));
    };

    const isFullscreen = () => document.fullscreenElement === root
        || root.classList.contains('is-expanded');

    const shouldUseSinglePage = () => {
        const { width, height } = getViewport();
        return (isPhoneViewport() && (width <= 767 || height >= width))
            || (isPhoneViewport() && isFullscreen());
    };

    const getLayoutKey = () => {
        const viewport = root.querySelector('.flipbook__viewport').getBoundingClientRect();
        return [
            Math.round(viewport.width),
            Math.round(viewport.height),
            shouldUseSinglePage(),
            isFullscreen(),
        ].join(':');
    };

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
        canvas.width = 0;
        canvas.height = 0;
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
        const viewport = root.querySelector('.flipbook__viewport').getBoundingClientRect();
        const portrait = pageFlip?.getOrientation() === 'portrait';
        const availableWidth = Math.min(
            rect.width || viewport.width,
            portrait ? viewport.width : viewport.width / 2,
        );
        const availableHeight = Math.min(rect.height || viewport.height, viewport.height);
        return {
            width: Math.max(1, availableWidth - 8),
            height: Math.max(1, availableHeight - 8),
        };
    };

    const renderPage = (pageNumber) => {
        const pageNode = pageNodes[pageNumber - 1];
        if (!pageNode || renderedPages.has(pageNumber)) return Promise.resolve();
        const inFlight = pageRenderPromises.get(pageNumber);
        if (inFlight) {
            return inFlight.then(() => {
                if (renderedPages.has(pageNumber)) return;
                return renderPage(pageNumber);
            });
        }

        const promise = drawPage(pageNumber).finally(() => {
            if (pageRenderPromises.get(pageNumber) === promise) {
                pageRenderPromises.delete(pageNumber);
            }
        });
        pageRenderPromises.set(pageNumber, promise);
        return promise;
    };

    const drawPage = async (pageNumber) => {
        const pageNode = pageNodes[pageNumber - 1];
        const generation = layoutGeneration;
        try {
            const pdfPage = await getPage(pageNumber);
            if (generation !== layoutGeneration) return;
            const baseViewport = pdfPage.getViewport({ scale: 1 });
            const size = getPageSize(pageNode);
            const fitScale = Math.min(size.width / baseViewport.width, size.height / baseViewport.height, 1.6);
            const { width } = getViewport();
            const desiredScale = fitScale * zoom;
            const mobileOutputScale = width <= 767 || isPhoneViewport() ? 1.25 : 1.75;
            const maxCanvasPixels = isPhoneViewport() ? 5_000_000 : 8_000_000;
            const maxPixelScale = Math.sqrt(
                maxCanvasPixels / (baseViewport.width * baseViewport.height * desiredScale ** 2),
            );
            const outputScale = Math.min(window.devicePixelRatio || 1, mobileOutputScale, maxPixelScale);
            const renderViewport = pdfPage.getViewport({ scale: desiredScale * outputScale });
            const canvas = pageNode.querySelector('canvas');
            const context = canvas.getContext('2d', { alpha: false });
            canvas.width = Math.ceil(renderViewport.width);
            canvas.height = Math.ceil(renderViewport.height);
            canvas.style.width = `${Math.ceil(baseViewport.width * fitScale)}px`;
            canvas.style.height = `${Math.ceil(baseViewport.height * fitScale)}px`;

            const task = pdfPage.render({ canvasContext: context, viewport: renderViewport });
            renderTasks.set(pageNumber, task);
            await task.promise;
            if (generation !== layoutGeneration) {
                canvas.width = 0;
                canvas.height = 0;
                return;
            }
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
        layoutGeneration += 1;
        renderGeneration += 1;
        for (const task of renderTasks.values()) task.cancel();
        renderedPages.clear();
        pageNodes.forEach((page) => {
            const canvas = page.querySelector('canvas');
            canvas.width = 0;
            canvas.height = 0;
            page.removeAttribute('data-ready');
        });
        updatePageControls();
        requestAnimationFrame(() => renderVisiblePages());
    };

    const updatePageLayout = (width, height) => {
        if (!pageFlip) return;
        const settings = pageFlip.getSettings();
        const pageToPreserve = layoutChangePending
            ? pendingPageIndex
            : preferredPageIndex;
        const singlePage = shouldUseSinglePage();
        const availableWidth = Math.max(1, Math.floor(width));
        const availableHeight = Math.max(1, Math.floor(height));
        settings.maxWidth = singlePage && isPhoneViewport()
            ? Math.min(600, availableWidth)
            : 600;
        settings.maxHeight = Math.min(820, Math.max(300, availableHeight));
        settings.minWidth = singlePage
            ? settings.maxWidth
            : isPhoneViewport() || getViewport().width <= 1024 ? 360 : 320;
        isApplyingPageLayout = true;
        try {
            pageFlip.update();
            if (pageFlip.getCurrentPageIndex() !== pageToPreserve) {
                pageFlip.turnToPage(pageToPreserve);
            }
        } finally {
            isApplyingPageLayout = false;
            layoutChangePending = false;
        }
        preferredPageIndex = pageToPreserve;
        updatePageControls();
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

    const renderThumbnailNow = async (button) => {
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

    const processThumbnailQueue = () => {
        while (activeThumbnailRenders < 2 && thumbnailQueue.length) {
            const button = thumbnailQueue.shift();
            activeThumbnailRenders += 1;
            renderThumbnailNow(button).finally(() => {
                activeThumbnailRenders -= 1;
                processThumbnailQueue();
            });
        }
    };

    const renderThumbnail = (button) => {
        if (button.dataset.loading === 'true' || button.dataset.ready === 'true') return;
        button.dataset.loading = 'true';
        thumbnailQueue.push(button);
        processThumbnailQueue();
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

    const setPan = (x, y) => {
        const canvas = pageNodes[pageFlip?.getCurrentPageIndex()]?.querySelector('canvas');
        const maxX = canvas ? canvas.clientWidth * (zoom - 1) / 2 : 0;
        const maxY = canvas ? canvas.clientHeight * (zoom - 1) / 2 : 0;
        panX = Math.max(-maxX, Math.min(maxX, x));
        panY = Math.max(-maxY, Math.min(maxY, y));
        root.style.setProperty('--flipbook-pan-x', `${panX}px`);
        root.style.setProperty('--flipbook-pan-y', `${panY}px`);
    };

    const setZoom = (value) => {
        const nextZoom = Math.max(1, Math.min(1.75, value));
        const changed = nextZoom !== zoom;
        zoom = nextZoom;
        if (zoom === 1) setPan(0, 0);
        root.classList.toggle('is-zoomed', zoom > 1);
        root.style.setProperty('--flipbook-zoom', String(zoom));
        zoomLabel.textContent = `${Math.round(zoom * 100)}%`;
        root.querySelector('[data-action="zoom-out"]').disabled = zoom <= 1;
        root.querySelector('[data-action="zoom-in"]').disabled = zoom >= 1.75;
        root.querySelector('[data-action="zoom-reset"]').disabled = zoom <= 1;
        if (!changed) return;
        window.clearTimeout(zoomRenderTimer);
        zoomRenderTimer = window.setTimeout(() => {
            if (pageFlip) refreshPageRendering();
        }, 140);
    };

    const pointerDistance = (points) => Math.hypot(
        points[0].x - points[1].x,
        points[0].y - points[1].y,
    );

    const handlePointerDown = (event) => {
        if (event.pointerType !== 'touch') return;
        activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

        if (activePointers.size > 1) {
            event.preventDefault();
            event.stopPropagation();
            const points = [...activePointers.values()];
            touchGesture = {
                type: 'pinch',
                distance: pointerDistance(points),
                zoom,
                moved: true,
            };
        } else if (zoom > 1) {
            event.preventDefault();
            event.stopPropagation();
            touchGesture = {
                type: 'pan',
                x: event.clientX,
                y: event.clientY,
                panX,
                panY,
                moved: false,
            };
        } else {
            touchGesture = {
                type: 'tap',
                x: event.clientX,
                y: event.clientY,
                time: performance.now(),
                moved: false,
            };
        }
    };

    const handlePointerMove = (event) => {
        if (!activePointers.has(event.pointerId)) return;
        activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (!touchGesture) return;

        if (touchGesture.type === 'pinch') {
            event.preventDefault();
            event.stopPropagation();
            if (activePointers.size > 1) {
                setZoom(touchGesture.zoom * pointerDistance([...activePointers.values()]) / touchGesture.distance);
            }
        } else if (touchGesture.type === 'pan' && zoom > 1) {
            event.preventDefault();
            event.stopPropagation();
            touchGesture.moved = true;
            setPan(
                touchGesture.panX + event.clientX - touchGesture.x,
                touchGesture.panY + event.clientY - touchGesture.y,
            );
        } else if (touchGesture.type === 'tap'
            && Math.hypot(event.clientX - touchGesture.x, event.clientY - touchGesture.y) > 12) {
            touchGesture.moved = true;
        }
    };

    const handlePointerUp = (event) => {
        if (!activePointers.has(event.pointerId)) return;
        const gesture = touchGesture;
        if (gesture?.type === 'pinch' || gesture?.type === 'pan') {
            event.preventDefault();
            event.stopPropagation();
        }
        activePointers.delete(event.pointerId);
        if (gesture?.type === 'tap' && !gesture.moved && performance.now() - gesture.time < 300) {
            const now = performance.now();
            if (lastTap && now - lastTap.time < 320
                && Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < 28) {
                setZoom(zoom > 1 ? 1 : 1.5);
                lastTap = undefined;
            } else {
                lastTap = { x: event.clientX, y: event.clientY, time: now };
            }
        }
        if (!activePointers.size) touchGesture = undefined;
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

            const viewportRect = root.querySelector('.flipbook__viewport').getBoundingClientRect();
            const initialMaxWidth = shouldUseSinglePage() && isPhoneViewport()
                ? Math.min(600, Math.floor(viewportRect.width))
                : 600;
            const initialMinWidth = shouldUseSinglePage()
                ? initialMaxWidth
                : isPhoneViewport() || getViewport().width <= 1024 ? 360 : 320;
            pageFlip = new StPageFlip(bookElement, {
                width: pageWidth,
                height: pageHeight,
                size: 'stretch',
                minWidth: initialMinWidth,
                maxWidth: initialMaxWidth,
                minHeight: 300,
                maxHeight: Math.min(820, Math.max(300, Math.floor(viewportRect.height))),
                autoSize: true,
                showCover: true,
                usePortrait: true,
                mobileScrollSupport: false,
                maxShadowOpacity: 0.24,
                flippingTime: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 180 : 650,
                swipeDistance: 28,
            });
            pageFlip.on('flip', () => {
                if (!isApplyingPageLayout && !layoutChangePending
                    && getLayoutKey() === lastLayoutKey) {
                    preferredPageIndex = pageFlip.getCurrentPageIndex();
                }
                updatePageControls();
                if (!isApplyingPageLayout) renderVisiblePages();
            });
            pageFlip.on('changeOrientation', () => {
                if (!isApplyingPageLayout) {
                    updatePageControls();
                    renderVisiblePages();
                }
            });
            pageFlip.on('init', () => {
                pageFlip.update();
                updatePageControls();
                renderVisiblePages();
            });
            pageFlip.loadFromHTML(bookElement.querySelectorAll('.flipbook__page'));
            const scheduleLayoutUpdate = () => {
                if (!layoutChangePending) {
                    pendingPageIndex = preferredPageIndex;
                    layoutChangePending = true;
                }
                window.clearTimeout(layoutTimer);
                layoutTimer = window.setTimeout(() => {
                    requestAnimationFrame(() => {
                        const viewport = root.querySelector('.flipbook__viewport');
                        const rect = viewport.getBoundingClientRect();
                        const layoutKey = getLayoutKey();
                        if (!pageFlip || rect.width < 1 || rect.height < 1) return;
                        if (layoutKey === lastLayoutKey) {
                            layoutChangePending = false;
                            return;
                        }
                        lastLayoutKey = layoutKey;
                        updatePageLayout(rect.width, rect.height);
                    });
                }, 80);
            };
            const viewportElement = root.querySelector('.flipbook__viewport');
            lastLayoutKey = getLayoutKey();
            if ('ResizeObserver' in window) {
                layoutResizeObserver = new ResizeObserver(scheduleLayoutUpdate);
                layoutResizeObserver.observe(viewportElement);
            }
            window.addEventListener('resize', scheduleLayoutUpdate, { capture: true, passive: true });
            window.addEventListener('orientationchange', scheduleLayoutUpdate, { capture: true, passive: true });
            window.visualViewport?.addEventListener('resize', scheduleLayoutUpdate, { passive: true });

            bookElement.addEventListener('pointerdown', handlePointerDown, true);
            bookElement.addEventListener('pointermove', handlePointerMove, true);
            bookElement.addEventListener('pointerup', handlePointerUp, true);
            bookElement.addEventListener('pointercancel', handlePointerUp, true);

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
            root.querySelector('[data-action="zoom-reset"]').addEventListener('click', () => setZoom(1));

            const fullscreenButton = root.querySelector('[data-action="fullscreen"]');
            const syncFullscreenButton = () => {
                const active = isFullscreen();
                fullscreenButton.setAttribute('aria-pressed', String(active));
                fullscreenButton.textContent = active ? 'Salir'
                    : isPhoneViewport() ? 'Full' : 'Pantalla completa';
                fullscreenButton.setAttribute('aria-label', active
                    ? 'Salir de pantalla completa'
                    : 'Pantalla completa');
            };
            syncFullscreenButton();
            window.addEventListener('resize', syncFullscreenButton, { passive: true });
            const enterExpandedMode = () => {
                root.classList.add('is-expanded');
                document.body.classList.add('flipbook-expanded-open');
                syncFullscreenButton();
                scheduleLayoutUpdate();
            };
            const exitExpandedMode = () => {
                root.classList.remove('is-expanded');
                document.body.classList.remove('flipbook-expanded-open');
                syncFullscreenButton();
                scheduleLayoutUpdate();
            };
            fullscreenButton.addEventListener('click', async () => {
                try {
                    if (isFullscreen()) {
                        if (document.fullscreenElement === root) await document.exitFullscreen();
                        else exitExpandedMode();
                    } else if (root.requestFullscreen && document.fullscreenEnabled !== false) {
                        await root.requestFullscreen();
                    } else {
                        enterExpandedMode();
                    }
                } catch (error) {
                    console.error('No se pudo cambiar el modo de pantalla completa:', error);
                    if (!isFullscreen()) {
                        enterExpandedMode();
                        setStatus('El navegador no permitió pantalla completa; se abrió la vista expandida.', true);
                    } else {
                        setStatus('No se pudo salir de pantalla completa. Usa el control del navegador para salir.', true);
                    }
                }
            });
            document.addEventListener('fullscreenchange', () => {
                syncFullscreenButton();
                scheduleLayoutUpdate();
            });
            document.addEventListener('keydown', (event) => {
                if (event.key === 'Escape' && isFullscreen()) {
                    if (document.fullscreenElement === root) document.exitFullscreen();
                    else exitExpandedMode();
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
        window.clearTimeout(zoomRenderTimer);
        window.clearTimeout(layoutTimer);
        renderTasks.forEach((task) => task.cancel());
        thumbnailObserver?.disconnect();
        layoutResizeObserver?.disconnect();
        pageFlip?.destroy();
        pdfDocument?.destroy();
    }, { once: true });

    initialize();
})();
