document.addEventListener('DOMContentLoaded', () => {
    /* --- 1. MOBILE MENU TOGGLE --- */
    const mobileMenuBtn = document.getElementById('mobile-menu-toggle');
    const mobileMenu = document.getElementById('mobile-menu');
    const hamburgerIcon = document.getElementById('hamburger-icon');
    const closeIcon = document.getElementById('close-icon');
    const mobileLinks = document.querySelectorAll('.mobile-link');

    function closeMobileMenu(restoreFocus) {
        if (!mobileMenu || mobileMenu.classList.contains('hidden')) return;
        mobileMenu.classList.add('hidden');
        if (hamburgerIcon) hamburgerIcon.classList.remove('hidden');
        if (closeIcon) closeIcon.classList.add('hidden');
        if (mobileMenuBtn) {
            mobileMenuBtn.setAttribute('aria-expanded', 'false');
            if (restoreFocus && typeof mobileMenuBtn.focus === 'function') {
                mobileMenuBtn.focus();
            }
        }
    }

    function toggleMobileMenu() {
        if (!mobileMenu) return;
        const isClosed = mobileMenu.classList.contains('hidden');
        if (isClosed) {
            mobileMenu.classList.remove('hidden');
            if (hamburgerIcon) hamburgerIcon.classList.add('hidden');
            if (closeIcon) closeIcon.classList.remove('hidden');
            if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', 'true');
        } else {
            closeMobileMenu(false);
        }
    }

    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', toggleMobileMenu);
    }

    mobileLinks.forEach((link) => {
        link.addEventListener('click', () => closeMobileMenu(false));
    });

    document.addEventListener('click', (e) => {
        if (!mobileMenu || mobileMenu.classList.contains('hidden')) return;
        const target = e.target;
        const insideMenu = mobileMenu.contains(target);
        const insideBtn = mobileMenuBtn && mobileMenuBtn.contains(target);
        if (!insideMenu && !insideBtn) {
            closeMobileMenu(false);
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && mobileMenu && !mobileMenu.classList.contains('hidden')) {
            closeMobileMenu(true);
        }
    });

    /* --- 2. SERVICE DETAILS MODAL (SEO-Crawlable HTML Panes) --- */
    const modal = document.getElementById('serviceModal');
    const modalContainer = document.getElementById('modalContainer');
    const modalTitle = document.getElementById('modalTitle');
    const modalClose = document.getElementById('modalClose');
    const modalDismiss = document.getElementById('modalDismiss');
    const serviceTriggers = document.querySelectorAll('.service-modal-trigger');
    const servicePanes = document.querySelectorAll('.service-detail-pane');
    let modalOpenTimer = null;
    let modalCloseTimer = null;
    let lastFocusedTrigger = null;

    function setBackgroundInert(isInert) {
        document.querySelectorAll('body > header, body > main, body > footer').forEach((el) => {
            el.inert = isInert;
        });
    }

    function getModalFocusable() {
        if (!modal) return [];
        const candidates = modal.querySelectorAll(
            'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        return Array.from(candidates).filter((el) => !el.closest('.hidden'));
    }

    function openModal(serviceKey, customTitle, triggerEl) {
        if (!modal || !modalContainer) return;

        let found = false;
        servicePanes.forEach((pane) => {
            const isMatch = pane.getAttribute('data-service-pane') === serviceKey;
            pane.classList.toggle('hidden', !isMatch);
            if (isMatch) found = true;
        });

        if (!found) return;

        clearTimeout(modalOpenTimer);
        clearTimeout(modalCloseTimer);
        modalOpenTimer = null;
        modalCloseTimer = null;

        lastFocusedTrigger = triggerEl || document.activeElement;

        if (modalTitle) modalTitle.textContent = customTitle || 'Service Overview';
        modal.classList.remove('hidden');
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        setBackgroundInert(true);

        const focusables = getModalFocusable();
        const initialFocus = modalClose || focusables[0];
        if (initialFocus && typeof initialFocus.focus === 'function') {
            initialFocus.focus();
        }

        modalOpenTimer = setTimeout(() => {
            modalOpenTimer = null;
            modalContainer.classList.remove('scale-95', 'opacity-0');
            modalContainer.classList.add('scale-100', 'opacity-100');
        }, 10);
    }

    function closeModal() {
        if (!modal || !modalContainer || modal.classList.contains('hidden')) return;

        clearTimeout(modalOpenTimer);
        clearTimeout(modalCloseTimer);
        modalOpenTimer = null;
        modalCloseTimer = null;

        modalContainer.classList.remove('scale-100', 'opacity-100');
        modalContainer.classList.add('scale-95', 'opacity-0');

        modalCloseTimer = setTimeout(() => {
            modalCloseTimer = null;
            modal.classList.add('hidden');
            modal.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
            setBackgroundInert(false);

            if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function') {
                lastFocusedTrigger.focus();
            }
            lastFocusedTrigger = null;
        }, 200);
    }

    serviceTriggers.forEach((btn) => {
        btn.addEventListener('click', (e) => {
            const key = e.currentTarget.getAttribute('data-service');
            const title = e.currentTarget.getAttribute('data-service-title');
            openModal(key, title, e.currentTarget);
        });
    });

    if (modalClose) modalClose.addEventListener('click', closeModal);
    if (modalDismiss) modalDismiss.addEventListener('click', closeModal);

    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeModal();
        });
    }

    document.addEventListener('keydown', (e) => {
        if (!modal || modal.classList.contains('hidden')) return;

        if (e.key === 'Escape') {
            closeModal();
            return;
        }

        if (e.key === 'Tab') {
            const focusables = getModalFocusable();
            if (focusables.length === 0) {
                e.preventDefault();
                return;
            }
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            const active = document.activeElement;

            if (e.shiftKey) {
                if (active === first || !focusables.includes(active)) {
                    e.preventDefault();
                    last.focus();
                }
            } else if (active === last || !focusables.includes(active)) {
                e.preventDefault();
                first.focus();
            }
        }
    });

    /* --- 3. INTERACTIVE LIMASSOL VECTOR MAP (PAN, ZOOM, LAZY LIVE MAP, FULLSCREEN) --- */
    const mapViewport = document.getElementById('map-viewport');
    const vectorMapView = document.getElementById('vector-map-view');
    const liveMapView = document.getElementById('live-map-view');
    const osmIframe = document.getElementById('osm-iframe');
    const btnVectorMap = document.getElementById('btn-vector-map');
    const btnLiveMap = document.getElementById('btn-live-map');
    const zoomInBtn = document.getElementById('map-zoom-in');
    const zoomOutBtn = document.getElementById('map-zoom-out');
    const fullscreenBtn = document.getElementById('map-fullscreen');
    const mapParent = document.getElementById('map-parent');
    const mapHqBadge = document.getElementById('map-hq-badge');

    let scale = 1;
    let translateX = 0;
    let translateY = 0;
    let isDragging = false;
    let startX = 0;
    let startY = 0;

    function clampPan() {
        const maxX = 350 * scale;
        const maxY = 220 * scale;
        translateX = Math.max(-maxX, Math.min(maxX, translateX));
        translateY = Math.max(-maxY, Math.min(maxY, translateY));
    }

    function updateMapTransform() {
        clampPan();
        if (mapViewport) {
            mapViewport.setAttribute(
                'transform',
                `translate(${500 + translateX}, ${300 + translateY}) scale(${scale}) translate(-500, -300)`
            );
        }
    }

    function setLiveMapMode(isLive) {
        if (vectorMapView) vectorMapView.classList.toggle('hidden', isLive);
        if (liveMapView) liveMapView.classList.toggle('hidden', !isLive);
        if (zoomInBtn) zoomInBtn.classList.toggle('hidden', isLive);
        if (zoomOutBtn) zoomOutBtn.classList.toggle('hidden', isLive);
        if (mapHqBadge) mapHqBadge.classList.toggle('hidden', isLive);

        if (btnVectorMap) {
            btnVectorMap.classList.toggle('bg-gold', !isLive);
            btnVectorMap.classList.toggle('!text-black', !isLive);
            btnVectorMap.classList.toggle('border-gold', !isLive);
            btnVectorMap.setAttribute('aria-pressed', String(!isLive));
        }
        if (btnLiveMap) {
            btnLiveMap.classList.toggle('bg-gold', isLive);
            btnLiveMap.classList.toggle('!text-black', isLive);
            btnLiveMap.classList.toggle('border-gold', isLive);
            btnLiveMap.setAttribute('aria-pressed', String(isLive));
        }
    }

    if (btnVectorMap && btnLiveMap) {
        btnVectorMap.addEventListener('click', () => {
            setLiveMapMode(false);
        });

        btnLiveMap.addEventListener('click', () => {
            if (osmIframe && !osmIframe.getAttribute('src') && osmIframe.dataset.src) {
                osmIframe.setAttribute('src', osmIframe.dataset.src);
            }
            setLiveMapMode(true);
        });
    }

    if (vectorMapView) {
        vectorMapView.addEventListener('mousedown', (e) => {
            isDragging = true;
            startX = e.clientX - translateX;
            startY = e.clientY - translateY;
        });

        window.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            translateX = e.clientX - startX;
            translateY = e.clientY - startY;
            updateMapTransform();
        });

        window.addEventListener('mouseup', () => {
            isDragging = false;
        });

        vectorMapView.addEventListener('touchstart', (e) => {
            if (e.touches.length === 1) {
                isDragging = true;
                startX = e.touches[0].clientX - translateX;
                startY = e.touches[0].clientY - translateY;
            }
        }, { passive: true });

        vectorMapView.addEventListener('touchmove', (e) => {
            if (isDragging && e.touches.length === 1) {
                translateX = e.touches[0].clientX - startX;
                translateY = e.touches[0].clientY - startY;
                updateMapTransform();
            }
        }, { passive: true });

        vectorMapView.addEventListener('touchend', () => {
            isDragging = false;
        });
    }

    if (zoomInBtn) {
        zoomInBtn.addEventListener('click', () => {
            if (scale < 3) {
                scale += 0.25;
                updateMapTransform();
            }
        });
    }

    if (zoomOutBtn) {
        zoomOutBtn.addEventListener('click', () => {
            if (scale > 0.6) {
                scale -= 0.25;
                updateMapTransform();
            }
        });
    }

    function updateFullscreenButton() {
        if (!fullscreenBtn) return;
        const isFullscreen = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
        const label = fullscreenBtn.querySelector('span') || fullscreenBtn;
        label.textContent = isFullscreen ? 'Exit Fullscreen' : 'Fullscreen';
        fullscreenBtn.setAttribute('aria-pressed', String(isFullscreen));
    }

    if (fullscreenBtn && mapParent) {
        fullscreenBtn.addEventListener('click', () => {
            const isFullscreen = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
            if (!isFullscreen) {
                const enter = mapParent.requestFullscreen
                    ? mapParent.requestFullscreen()
                    : (mapParent.webkitRequestFullscreen ? mapParent.webkitRequestFullscreen() : null);
                Promise.resolve(enter).catch((err) => {
                    console.warn('Fullscreen toggle failed:', err);
                });
            } else {
                const exit = document.exitFullscreen
                    ? document.exitFullscreen()
                    : (document.webkitExitFullscreen ? document.webkitExitFullscreen() : null);
                Promise.resolve(exit).catch((err) => {
                    console.warn('Fullscreen toggle failed:', err);
                });
            }
        });

        document.addEventListener('fullscreenchange', updateFullscreenButton);
        document.addEventListener('webkitfullscreenchange', updateFullscreenButton);
    }

    /* --- 4. TESTIMONIAL AVATAR FALLBACK --- */
    const avatarFallbackSrc =
        'data:image/svg+xml,' +
        encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
                '<circle cx="50" cy="50" r="50" fill="#222222"/>' +
                '<circle cx="50" cy="40" r="20" fill="#f5c518"/>' +
                '<path d="M20 85 C20 65, 80 65, 80 85" fill="#f5c518"/>' +
            '</svg>'
        );

    function applyAvatarFallback(img) {
        if (img.dataset && img.dataset.fallbackApplied) return;
        if (img.dataset) img.dataset.fallbackApplied = 'true';
        img.src = avatarFallbackSrc;
    }

    document.querySelectorAll('.testimonial-avatar').forEach((img) => {
        img.addEventListener('error', () => applyAvatarFallback(img));
        if (img.complete && img.naturalWidth === 0) {
            applyAvatarFallback(img);
        }
    });

    /* --- 5. INQUIRY FORM SUBMISSION --- */
    const inquiryForm = document.getElementById('inquiry-form');
    const inquirySubmit = document.getElementById('inquiry-submit');
    const inquiryStatus = document.getElementById('inquiry-status');
    const inquiryCompany = document.getElementById('inquiry-company');
    const inquiryWebsite = document.getElementById('inquiry-website');
    const inquiryContact = document.getElementById('inquiry-contact');
    const inquiryRequest = document.getElementById('inquiry-request');
    const inquiryConsent = document.getElementById('inquiry-consent');

    function setInquiryStatus(type, message, mailtoUrl) {
        if (!inquiryStatus) return;
        inquiryStatus.classList.remove(
            'hidden',
            'border-red-500/40',
            'bg-red-500/10',
            'text-red-200',
            'border-emerald-500/40',
            'bg-emerald-500/10',
            'text-emerald-200'
        );
        if (type === 'error') {
            inquiryStatus.classList.add('border-red-500/40', 'bg-red-500/10', 'text-red-200');
        } else {
            inquiryStatus.classList.add('border-emerald-500/40', 'bg-emerald-500/10', 'text-emerald-200');
        }

        inquiryStatus.textContent = message;
        if (mailtoUrl) {
            const space = document.createTextNode(' ');
            const fallbackLink = document.createElement('a');
            fallbackLink.setAttribute('href', mailtoUrl);
            fallbackLink.className = 'underline font-semibold text-gold hover:text-gold-hover';
            fallbackLink.textContent = 'Send via email instead';
            inquiryStatus.appendChild(space);
            inquiryStatus.appendChild(fallbackLink);
        }
    }

    function buildMailtoUrl(payload) {
        const subject = encodeURIComponent(`Hiring inquiry from ${payload.company_name}`);
        const lines = [
            `Company Name: ${payload.company_name}`,
            `Company Website: ${payload.company_website || 'Not provided'}`,
            `Contact Info: ${payload.contact_info}`,
            '',
            'Request:',
            payload.message,
        ];
        const body = encodeURIComponent(lines.join('\n'));
        return `mailto:info@gotalent.agency?subject=${subject}&body=${body}`;
    }

    if (inquiryForm && inquirySubmit) {
        const submitLabel = inquirySubmit.querySelector('span') || inquirySubmit;
        const subjectInput = inquiryForm.querySelector('input[name="_subject"]');
        const gotchaInput = inquiryForm.querySelector('input[name="_gotcha"]');

        inquiryForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const companyName = inquiryCompany ? inquiryCompany.value.trim() : '';
            const companyWebsite = inquiryWebsite ? inquiryWebsite.value.trim() : '';
            const contactInfo = inquiryContact ? inquiryContact.value.trim() : '';
            const message = inquiryRequest ? inquiryRequest.value.trim() : '';

            if (!companyName) {
                setInquiryStatus('error', 'Please enter your company name.');
                if (inquiryCompany) inquiryCompany.focus();
                return;
            }
            if (!contactInfo) {
                setInquiryStatus('error', 'Please provide your email, Telegram, or LinkedIn.');
                if (inquiryContact) inquiryContact.focus();
                return;
            }
            if (!message) {
                setInquiryStatus('error', 'Please briefly describe your hiring or advisory needs.');
                if (inquiryRequest) inquiryRequest.focus();
                return;
            }
            if (inquiryConsent && !inquiryConsent.checked) {
                setInquiryStatus('error', 'Please agree to the privacy policy before submitting.');
                inquiryConsent.focus();
                return;
            }

            if (gotchaInput && gotchaInput.value.trim() !== '') {
                setInquiryStatus('success', 'Thanks — your request has been sent. We typically respond within 24 hours.');
                inquiryForm.reset();
                return;
            }

            const action = inquiryForm.getAttribute('action') || '';
            const payload = {
                company_name: companyName,
                company_website: companyWebsite,
                contact_info: contactInfo,
                message,
                _subject: subjectInput ? subjectInput.value : 'New hiring inquiry — GoTalent.agency',
            };
            if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactInfo)) {
                payload.email = contactInfo;
            }

            inquirySubmit.disabled = true;
            submitLabel.textContent = 'Sending...';

            try {
                const res = await fetch(action, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                    },
                    body: JSON.stringify(payload),
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok || data.ok === false) {
                    const errMsg = Array.isArray(data.errors)
                        ? data.errors.map((err) => err.message).filter(Boolean).join(', ')
                        : '';
                    throw new Error(errMsg || data.error || `HTTP ${res.status}`);
                }
                setInquiryStatus('success', 'Thanks — your request has been sent. We typically respond within 24 hours.');
                inquiryForm.reset();
            } catch (err) {
                console.warn('Inquiry form submission failed:', err);
                setInquiryStatus(
                    'error',
                    'Could not send right now. Please try again or email us directly:',
                    buildMailtoUrl(payload)
                );
            } finally {
                inquirySubmit.disabled = false;
                submitLabel.textContent = 'Submit';
            }
        });
    }
});