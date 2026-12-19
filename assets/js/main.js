/**
 * TV Universo - JavaScript Principal
 * Animaciones y interacciones estilo VOGA
 */

document.addEventListener('DOMContentLoaded', () => {
    initNavbar();
    initScrollAnimations();
});

function initNavbar() {
    const toggle = document.querySelector('.navbar__toggle');
    const menu = document.querySelector('.navbar__menu');

    if (toggle && menu) {
        const openMenu = () => {
            menu.classList.add('active');
            document.body.classList.add('tu-menu-open');
            toggle.setAttribute('aria-expanded', 'true');
            toggle.setAttribute('aria-label', 'Cerrar menú');
            toggle.textContent = '✕';
            const firstLink = menu.querySelector('a');
            if (firstLink) firstLink.focus();
        };
        const closeMenu = () => {
            menu.classList.remove('active');
            document.body.classList.remove('tu-menu-open');
            toggle.setAttribute('aria-expanded', 'false');
            toggle.setAttribute('aria-label', 'Abrir menú');
            toggle.textContent = '☰';
        };

        toggle.addEventListener('click', () => {
            toggle.getAttribute('aria-expanded') === 'true' ? closeMenu() : openMenu();
        });

        menu.querySelectorAll('.navbar__link').forEach(link => {
            link.addEventListener('click', () => {
                closeMenu();
            });
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
                closeMenu();
                toggle.focus();
            }
            if (event.key === 'Tab' && toggle.getAttribute('aria-expanded') === 'true') {
                const links = [...menu.querySelectorAll('a')];
                const first = links[0];
                const last = links[links.length - 1];
                if (!first || !last) return;
                if (event.shiftKey && document.activeElement === toggle) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === toggle) {
                    event.preventDefault();
                    first.focus();
                } else if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    toggle.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    toggle.focus();
                }
            }
        });
    }

    window.addEventListener('scroll', () => {
        const navbar = document.querySelector('.navbar');
        const scrollBtn = document.getElementById('scrollTopBtn');
        if (!navbar) return;
        if (!navbar.closest('.tu-header')) {
            if (window.scrollY > 50) {
                navbar.style.background = 'rgba(26,26,26,0.95)';
                navbar.style.boxShadow = '0 4px 30px rgba(0,0,0,0.2)';
            } else {
                navbar.style.background = 'rgba(26,26,26,0.85)';
                navbar.style.boxShadow = 'none';
            }
        }
        if (scrollBtn) {
            scrollBtn.classList.toggle('visible', window.scrollY > 400);
        }
    });
}

function initScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry, i) => {
            if (entry.isIntersecting) {
                entry.target.style.transitionDelay = (i * 0.08) + 's';
                entry.target.classList.add('animate-in');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.08 });

    document.querySelectorAll('.card, .about-card, .stat-card, .contact-info__item, .section__title').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(24px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });
}

document.head.insertAdjacentHTML('beforeend', '<style>.animate-in{opacity:1!important;transform:translateY(0)!important}</style>');

function validateContactForm(form) {
    const name = form.querySelector('[name="name"]');
    const email = form.querySelector('[name="email"]');
    const message = form.querySelector('[name="message"]');
    let valid = true;

    form.querySelectorAll('.form-error').forEach(el => el.remove());

    if (!name.value.trim()) { showFieldError(name, 'El nombre es obligatorio'); valid = false; }
    if (!email.value.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) { showFieldError(email, 'Ingresa un email válido'); valid = false; }
    if (!message.value.trim() || message.value.trim().length < 10) { showFieldError(message, 'El mensaje debe tener al menos 10 caracteres'); valid = false; }

    return valid;
}

function showFieldError(field, msg) {
    const error = document.createElement('span');
    error.className = 'form-error';
    error.style.cssText = 'color:var(--rosa);font-size:0.8rem;display:block;margin-top:4px;';
    error.textContent = msg;
    field.parentNode.appendChild(error);
    field.style.borderColor = 'var(--rosa)';
    field.addEventListener('input', () => {
        field.style.borderColor = '';
        if (error.parentNode) error.remove();
    }, { once: true });
}
