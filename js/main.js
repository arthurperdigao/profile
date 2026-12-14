(() => {
    const translations = window.PORTFOLIO_TRANSLATIONS || {};
    let currentLang = 'pt';
    let activeProjectId = null;
    let lastFocusedEl = null;
    let toastTimer = null;

    function detectInitialLanguage() {
        try {
            const saved = localStorage.getItem('arthur-portfolio-lang');
            if (saved && translations[saved]) return saved;
        } catch (_) {
            // Ignore storage restrictions
        }
        const browserLang = (navigator.language || 'pt').toLowerCase().split('-')[0];
        return translations[browserLang] ? browserLang : 'pt';
    }

    function applyLanguage(lang, animate = false) {
        if (!translations[lang]) return;
        currentLang = lang;
        const dict = translations[lang];

        try {
            localStorage.setItem('arthur-portfolio-lang', lang);
        } catch (_) {
            // Ignore storage restrictions
        }

        const app = document.getElementById('app');
        const updateDOM = () => {
            document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en-US';
            document.title = dict.meta_title;

            const metaDesc = document.querySelector('meta[name="description"]');
            if (metaDesc && dict.meta_desc) {
                metaDesc.setAttribute('content', dict.meta_desc);
            }

            document.querySelectorAll('[data-i18n]').forEach((el) => {
                const key = el.getAttribute('data-i18n');
                if (dict[key] === undefined) return;
                if (el.getAttribute('data-i18n-html') === 'true') {
                    el.innerHTML = dict[key];
                } else {
                    el.textContent = dict[key];
                }
            });

            // Sync CV download buttons to active language
            ['nav-cv-link', 'mobile-cv-link'].forEach((id) => {
                const link = document.getElementById(id);
                if (link && dict.cv_default_href) {
                    link.setAttribute('href', dict.cv_default_href);
                    link.setAttribute('download', dict.cv_default_filename);
                }
            });

            // Sync WhatsApp pre-filled message
            const waLink = document.getElementById('whatsapp-link');
            if (waLink && dict.whatsapp_url) {
                waLink.setAttribute('href', dict.whatsapp_url);
            }

            // Update segmented toggle state
            document.querySelectorAll('.lang-btn').forEach((btn) => {
                const isSelected = btn.getAttribute('data-lang') === lang;
                btn.classList.toggle('active', isSelected);
                btn.setAttribute('aria-pressed', String(isSelected));
            });

            // Refresh open modal content if needed
            if (activeProjectId) {
                populateModal(activeProjectId);
            }
        };

        if (animate && app) {
            app.style.opacity = '0.35';
            window.setTimeout(() => {
                updateDOM();
                app.style.opacity = '1';
            }, 130);
        } else {
            updateDOM();
        }
    }

    function populateModal(projectId) {
        const dict = translations[currentLang];
        const data = dict && dict.projects ? dict.projects[projectId] : null;
        if (!data) return;

        const modalImg = document.getElementById('modal-img');
        const modalCaption = document.getElementById('modal-caption');
        const modalBadge = document.getElementById('modal-badge');
        const modalTitle = document.getElementById('modal-title');
        const modalChallenge = document.getElementById('modal-challenge');
        const modalArchitecture = document.getElementById('modal-architecture');
        const modalImpactList = document.getElementById('modal-impact-list');
        const modalTags = document.getElementById('modal-tags');
        const modalNotice = document.getElementById('modal-corp-notice');
        const modalCorpP = document.getElementById('modal-corp-p');
        const modalLink = document.getElementById('modal-link');
        const modalLinkLabel = document.getElementById('modal-link-label');

        if (modalImg) {
            modalImg.src = data.image;
            modalImg.alt = data.title;
        }
        if (modalCaption) modalCaption.textContent = data.caption;
        if (modalBadge) modalBadge.textContent = data.badge;
        if (modalTitle) modalTitle.textContent = data.title;
        if (modalChallenge) modalChallenge.textContent = data.challenge;
        if (modalArchitecture) modalArchitecture.textContent = data.architecture;

        if (modalImpactList) {
            modalImpactList.innerHTML = '';
            (data.impacts || []).forEach((item) => {
                const li = document.createElement('li');
                li.textContent = item;
                modalImpactList.appendChild(li);
            });
        }

        if (modalTags) {
            modalTags.innerHTML = '';
            (data.tags || []).forEach((tag) => {
                const span = document.createElement('span');
                span.textContent = tag;
                modalTags.appendChild(span);
            });
        }

        if (data.isCorporate) {
            if (modalNotice) modalNotice.hidden = false;
            if (modalCorpP) modalCorpP.textContent = data.corpNotice;
            if (modalLink) modalLink.hidden = true;
        } else {
            if (modalNotice) modalNotice.hidden = true;
            if (modalLink) {
                modalLink.hidden = false;
                modalLink.href = data.link;
            }
            if (modalLinkLabel) modalLinkLabel.textContent = dict.modal_github_cta;
        }
    }

    function openProjectModal(projectId, triggerEl) {
        const modal = document.getElementById('project-modal');
        if (!modal) return;
        activeProjectId = projectId;
        lastFocusedEl = triggerEl || document.activeElement;
        populateModal(projectId);

        modal.hidden = false;
        document.body.classList.add('modal-open');
        requestAnimationFrame(() => {
            modal.classList.add('active');
            const closeBtn = document.getElementById('close-modal-btn');
            if (closeBtn) closeBtn.focus();
        });
    }

    function closeProjectModal() {
        const modal = document.getElementById('project-modal');
        if (!modal || modal.hidden) return;
        modal.classList.remove('active');
        document.body.classList.remove('modal-open');
        activeProjectId = null;

        window.setTimeout(() => {
            modal.hidden = true;
            if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
                lastFocusedEl.focus();
            }
        }, 230);
    }

    function showToast(message) {
        const toast = document.getElementById('copy-toast');
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add('show');
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => {
            toast.classList.remove('show');
        }, 2800);
    }

    document.addEventListener('DOMContentLoaded', () => {
        // 1. Language initialization (zero flicker)
        applyLanguage(detectInitialLanguage(), false);

        document.querySelectorAll('.lang-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const targetLang = btn.getAttribute('data-lang');
                if (targetLang && targetLang !== currentLang) {
                    applyLanguage(targetLang, true);
                }
            });
        });

        // 2. Mobile drawer navigation
        const menuBtn = document.getElementById('mobile-menu-btn');
        const drawer = document.getElementById('mobile-drawer');

        function setDrawerOpen(open) {
            if (!menuBtn || !drawer) return;
            menuBtn.setAttribute('aria-expanded', String(open));
            drawer.hidden = !open;
            document.body.classList.toggle('menu-open', open);
        }

        if (menuBtn && drawer) {
            menuBtn.addEventListener('click', () => {
                const isOpen = menuBtn.getAttribute('aria-expanded') === 'true';
                setDrawerOpen(!isOpen);
            });

            drawer.querySelectorAll('a').forEach((link) => {
                link.addEventListener('click', () => setDrawerOpen(false));
            });

            window.addEventListener('resize', () => {
                if (window.innerWidth > 860) setDrawerOpen(false);
            }, { passive: true });
        }

        // 3. Header scroll state
        const header = document.querySelector('.site-header');
        if (header) {
            const onScroll = () => {
                header.classList.toggle('scrolled', window.scrollY > 24);
            };
            window.addEventListener('scroll', onScroll, { passive: true });
            onScroll();
        }

        // 4. ScrollSpy for desktop navbar links
        const sections = document.querySelectorAll('main section[id]');
        const navLinks = document.querySelectorAll('#desktop-nav .nav-link');
        if (sections.length && navLinks.length && 'IntersectionObserver' in window) {
            const spyObserver = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    const id = entry.target.getAttribute('id');
                    navLinks.forEach((link) => {
                        link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
                    });
                });
            }, { rootMargin: '-38% 0px -52% 0px', threshold: 0 });

            sections.forEach((sec) => spyObserver.observe(sec));
        }

        // 5. Scroll reveal animations
        const revealEls = document.querySelectorAll('.reveal');
        if ('IntersectionObserver' in window) {
            const revealObserver = new IntersectionObserver((entries, obs) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('active');
                        obs.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.08 });
            revealEls.forEach((el) => revealObserver.observe(el));
        } else {
            revealEls.forEach((el) => el.classList.add('active'));
        }

        // 6. Case study modal triggers
        document.querySelectorAll('[data-open-project]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                openProjectModal(btn.getAttribute('data-open-project'), btn);
            });
        });

        document.querySelectorAll('.case-card[data-project]').forEach((card) => {
            card.addEventListener('click', (e) => {
                if (e.target.closest('a, button')) return;
                openProjectModal(card.getAttribute('data-project'), card.querySelector('[data-open-project]'));
            });
        });

        const closeBtn = document.getElementById('close-modal-btn');
        if (closeBtn) closeBtn.addEventListener('click', closeProjectModal);

        document.querySelectorAll('[data-close-modal="true"]').forEach((el) => {
            el.addEventListener('click', closeProjectModal);
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeProjectModal();
                setDrawerOpen(false);
            }
        });

        // 7. Copy email button
        document.querySelectorAll('.copy-email-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
                const email = btn.getAttribute('data-email') || 'arthuradm2016@gmail.com';
                const copiedMsg = (translations[currentLang] && translations[currentLang].contact_copied) || 'E-mail copiado!';
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(email)
                        .then(() => showToast(copiedMsg))
                        .catch(() => { window.location.href = `mailto:${email}`; });
                } else {
                    window.location.href = `mailto:${email}`;
                }
            });
        });

    });
})();

