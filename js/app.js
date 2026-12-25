/**
 * Hemşirelik Rehberi - Main Application Controller & UI Handlers (Standard Global Script)
 */

// Global Instances & State
const carePlanBuilder = window.carePlanBuilder = new window.CarePlanBuilder();
let currentStep = 1;
let selectedDiagnosisForModal = null;

// Lightweight Debounce Helper for High Performance Input & Search
function debounce(func, wait = 150) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// NIC Autonomy Helper Function (🟢 Bağımsız, 🟡 İşbirlikli, 🔴 Bağımlı)
window.getNicAutonomyInfo = function (nicText) {
    if (!nicText) return { cleanText: '', type: 'independent', badgeHtml: '<span class="nic-autonomy-badge nic-badge-independent">🟢 Bağımsız Girişim</span>' };

    let text = String(nicText).trim();
    let type = '';

    if (text.startsWith('[Bağımsız]') || text.startsWith('🟢') || text.toLowerCase().includes('(bağımsız)')) {
        type = 'independent';
        text = text.replace(/^\[Bağımsız\]\s*/i, '').replace(/^🟢\s*/, '').replace(/\(Bağımsız\)\s*/i, '');
    } else if (text.startsWith('[İşbirlikli]') || text.startsWith('🟡') || text.toLowerCase().includes('(işbirlikli)')) {
        type = 'collaborative';
        text = text.replace(/^\[İşbirlikli\]\s*/i, '').replace(/^🟡\s*/, '').replace(/\(İşbirlikli\)\s*/i, '');
    } else if (text.startsWith('[Bağımlı]') || text.startsWith('🔴') || text.toLowerCase().includes('(bağımlı)')) {
        type = 'dependent';
        text = text.replace(/^\[Bağımlı\]\s*/i, '').replace(/^🔴\s*/, '').replace(/\(Bağımlı\)\s*/i, '');
    } else {
        // Smart keyword fallback auto-detection
        const lower = text.toLowerCase();
        if (lower.includes('hekim istem') || lower.includes('ordere') || lower.includes('orderine') || lower.includes('iv analjezik') || lower.includes('infüzyon') || lower.includes('antibiyotik') || lower.includes('reçete') || lower.includes('kan transfüzyon') || lower.includes('hekim istemine uygun') || lower.includes('hekim kontrolünde') || lower.includes('ilaç verilecek') || lower.includes('dozu ayarlanacak')) {
            type = 'dependent';
        } else if (lower.includes('diyetisyen') || lower.includes('fizyoterapist') || lower.includes('psikolog') || lower.includes('sosyal hizmet') || lower.includes('konsültasyon') || lower.includes('rom egzersiz') || lower.includes('ekip çalışması') || lower.includes('uğraş terapisti')) {
            type = 'collaborative';
        } else {
            type = 'independent';
        }
    }

    let badgeHtml = '';
    if (type === 'independent') {
        badgeHtml = `<span class="nic-autonomy-badge nic-badge-independent" title="Bağımsız Girişim: Hemşirenin kendi mesleki kararıyla yaptığı otonom uygulama">🟢 Bağımsız Girişim</span>`;
    } else if (type === 'collaborative') {
        badgeHtml = `<span class="nic-autonomy-badge nic-badge-collaborative" title="İşbirlikli Girişim: Diyetisyen, fizyoterapist vb. multidisipliner ekiple yürütülen uygulama">🟡 İşbirlikli Girişim</span>`;
    } else {
        badgeHtml = `<span class="nic-autonomy-badge nic-badge-dependent" title="Bağımlı Girişim: Hekim istemine (tıbbi reçete/order) bağlı uygulanan müdahale">🔴 Bağımlı Girişim</span>`;
    }

    return { cleanText: text, type: type, badgeHtml: badgeHtml };
};

// 2026-2027 Academic Year Splash Dismiss Function
window.dismissWelcomeSplash = function () {
    const splash = document.getElementById('welcome-splash-overlay');
    if (!splash) return;

    splash.classList.add('fade-out');
    splash.style.opacity = '0';
    splash.style.pointerEvents = 'none';
    setTimeout(() => {
        splash.style.display = 'none';
        splash.style.visibility = 'hidden';
    }, 150);
};

// Auto-dismiss splash overlay after 4.0 seconds smoothly for easy reading
setTimeout(() => {
    window.dismissWelcomeSplash();
}, 4000);

let currentActiveTab = 'home';

/* ==========================================================================
   Clean Path-Based SEO Route Registry & Helper System
   ========================================================================== */
window.APP_ROUTES = [
    { path: '/', tab: 'home' },
    { path: '/index.html', tab: 'home' },
    { path: '/hemsirelik-bakim-plani-olustur', tab: 'builder' },
    { path: '/klinik-vaka-bakim-planlari', tab: 'templates' },
    { path: '/klinik-hesaplayicilar', tab: 'calculators' },
    { path: '/nanda-hemsirelik-tanilari', tab: 'dictionary' },
    { path: '/kayitli-bakim-planlari', tab: 'saved' },

    // Blog & Rehber Rotaları
    { path: '/blog', tab: 'blog' },
    { path: '/blog/hemsirelik-bakim-plani-nedir', tab: 'blog', articleSlug: 'hemsirelik-bakim-plani-nedir' },
    { path: '/blog/nanda-hemsirelik-tanilari-nedir', tab: 'blog', articleSlug: 'nanda-hemsirelik-tanilari-nedir' },
    { path: '/blog/cerrahi-hastasinda-hemsirelik-bakim-plani-ornegi', tab: 'blog', articleSlug: 'cerrahi-hastasinda-hemsirelik-bakim-plani-ornegi' },
    { path: '/blog/diyabetik-hastada-nanda-bakim-plani-ornegi', tab: 'blog', articleSlug: 'diyabetik-hastada-nanda-bakim-plani-ornegi' },
    { path: '/blog/stajda-bakim-plani-hazirlama-ipuclari', tab: 'blog', articleSlug: 'stajda-bakim-plani-hazirlama-ipuclari' },

    // Klinik Hesaplayıcılar Özel Route Eşleşmeleri
    { path: '/gks-hesaplama', tab: 'calculators', calcId: 'gks' },
    { path: '/braden-olcegi', tab: 'calculators', calcId: 'braden' },
    { path: '/norton-olcegi', tab: 'calculators', calcId: 'norton' },
    { path: '/barthel-indeksi', tab: 'calculators', calcId: 'barthel' },
    { path: '/damla-hizi-hesaplama', tab: 'calculators', calcId: 'iv-damla' },
    { path: '/vki-hesaplama', tab: 'calculators', calcId: 'vki' },
    { path: '/sivi-dengesi-hesaplama', tab: 'calculators', calcId: 'sivi-hesabi' },
    { path: '/kan-gazi-analizi', tab: 'calculators', calcId: 'kan-gazlari' }
];

window.getPathForTab = function (targetTab, articleSlug) {
    if (targetTab === 'builder') return '/hemsirelik-bakim-plani-olustur/';
    if (targetTab === 'templates') return '/klinik-vaka-bakim-planlari/';
    if (targetTab === 'calculators') return '/klinik-hesaplayicilar/';
    if (targetTab === 'dictionary' || targetTab === 'guide') return '/nanda-hemsirelik-tanilari/';
    if (targetTab === 'saved') return '/kayitli-bakim-planlari/';
    if (targetTab === 'blog') {
        if (articleSlug) return '/blog/' + articleSlug + '/';
        return '/blog/';
    }
    return '/';
};

window.resolveRouteFromPath = function (pathname) {
    if (!pathname) return { path: '/', tab: 'home' };
    const cleanPath = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
    const match = window.APP_ROUTES.find(r => r.path === cleanPath || r.path === pathname || (r.path + '/') === pathname);
    if (match) return match;
    return { path: '/', tab: 'home' };
};

window.ROUTE_METADATA = {
    '/': {
        title: 'Hemşirelik Bakım Planı Oluşturucu & NANDA Tanıları (PDF) | Hemşirelik Rehberi',
        description: 'Ücretsiz hemşirelik bakım planı oluşturucu, 2026 güncel NANDA-I hemşirelik tanıları, NIC/NOC girişimleri ve 14 hazır hemşirelik bakım planı örneği (PDF/Word indir).',
        canonical: 'https://hemsirelikrehberi.com.tr/'
    },
    '/blog/': {
        title: 'Hemşirelik Blogu & Akademik Rehberler | Hemşirelik Rehberi',
        description: 'Hemşirelik bakım planı hazırlama rehberleri, NANDA tanıları, klinik vaka örnekleri, staj ipuçları ve akademik hemşirelik bilgi bankası.',
        canonical: 'https://hemsirelikrehberi.com.tr/blog/'
    },
    '/blog/hemsirelik-bakim-plani-nedir/': {
        title: 'Hemşirelik Bakım Planı Nedir? Adım Adım Nasıl Hazırlanır? | Hemşirelik Rehberi',
        description: 'Hemşirelik bakım planı hazırlamanın 5 temel adımı (ADPIE), NANDA tanı yapısı, ölçülebilir NOC hedefleri ve etkili NIC girişimleri rehberi.',
        canonical: 'https://hemsirelikrehberi.com.tr/blog/hemsirelik-bakim-plani-nedir/'
    },
    '/blog/nanda-hemsirelik-tanilari-nedir/': {
        title: 'NANDA Hemşirelik Tanıları Nedir? En Çok Kullanılan Tanılar | Hemşirelik Rehberi',
        description: 'NANDA-I hemşirelik tanıları sınıflandırma sistemi, tıbbi teşhisten farkı ve klinik stajlarda en sık karşılaşılan NANDA tanıları listesi.',
        canonical: 'https://hemsirelikrehberi.com.tr/blog/nanda-hemsirelik-tanilari-nedir/'
    },
    '/blog/cerrahi-hastasinda-hemsirelik-bakim-plani-ornegi/': {
        title: 'Cerrahi Hastasında Hemşirelik Bakım Planı Örneği | Hemşirelik Rehberi',
        description: 'Genel cerrahi kliniğinde yatan post-op hasta vakası üzerinden hazırlanmış eksiksiz NANDA, NIC ve NOC hemşirelik bakım planı örneği.',
        canonical: 'https://hemsirelikrehberi.com.tr/blog/cerrahi-hastasinda-hemsirelik-bakim-plani-ornegi/'
    },
    '/blog/diyabetik-hastada-nanda-bakim-plani-ornegi/': {
        title: 'Diyabetik Hastada NANDA Bakım Planı Örneği | Hemşirelik Rehberi',
        description: 'Tip 2 Diyabet tanılı bir hastanın hiperglisemi, diyabetik ayak riski ve öz bakım yönetimi için NANDA-I standartlarında bakım planı.',
        canonical: 'https://hemsirelikrehberi.com.tr/blog/diyabetik-hastada-nanda-bakim-plani-ornegi/'
    },
    '/blog/stajda-bakim-plani-hazirlama-ipuclari/': {
        title: 'Hemşirelik Öğrencileri İçin Stajda Bakım Planı Hazırlama İpuçları | Hemşirelik Rehberi',
        description: 'Klinik stajlarda öğretim elemanlarından tam puan alacak hemşirelik bakım planı hazırlama taktikleri, sık yapılan hatalar ve ipuçları.',
        canonical: 'https://hemsirelikrehberi.com.tr/blog/stajda-bakim-plani-hazirlama-ipuclari/'
    },
    '/blog/diyabetik-hastada-nanda-bakim-plani-ornegi': {
        title: 'Diyabetik Hastada NANDA Bakım Planı Örneği | Hemşirelik Rehberi',
        description: 'Tip 2 Diyabet tanılı bir hastanın hiperglisemi, diyabetik ayak riski ve öz bakım yönetimi için NANDA-I standartlarında bakım planı.',
        canonical: 'https://hemsirelikrehberi.com.tr/blog/diyabetik-hastada-nanda-bakim-plani-ornegi/'
    },
    '/blog/stajda-bakim-plani-hazirlama-ipuclari': {
        title: 'Hemşirelik Öğrencileri İçin Stajda Bakım Planı Hazırlama İpuçları | Hemşirelik Rehberi',
        description: 'Klinik stajlarda öğretim elemanlarından tam puan alacak hemşirelik bakım planı hazırlama taktikleri, sık yapılan hatalar ve ipuçları.',
        canonical: 'https://hemsirelikrehberi.com.tr/blog/stajda-bakim-plani-hazirlama-ipuclari/'
    },
    '/hemsirelik-bakim-plani-olustur': {
        title: 'Hemşirelik Bakım Planı Oluştur | NANDA, NIC ve NOC',
        description: 'NANDA hemşirelik tanıları, NIC girişimleri ve NOC sonuçları ile klinik duruma uygun hemşirelik bakım planı oluşturun.',
        canonical: 'https://hemsirelikrehberi.com.tr/hemsirelik-bakim-plani-olustur/'
    },
    '/klinik-vaka-bakim-planlari': {
        title: 'Klinik Vaka Bakım Planları | Hemşirelik Rehberi',
        description: 'Farklı klinik durumlar için hazırlanmış örnek hemşirelik bakım planlarını ve vaka temelli bakım planı şablonlarını inceleyin.',
        canonical: 'https://hemsirelikrehberi.com.tr/klinik-vaka-bakim-planlari/'
    },
    '/klinik-hesaplayicilar': {
        title: 'Klinik Hesaplayıcılar | Hemşirelik Rehberi',
        description: 'Hemşirelik öğrencileri ve sağlık profesyonelleri için GKS, Braden, Norton, Barthel, VKİ, sıvı dengesi ve diğer klinik hesaplama araçları.',
        canonical: 'https://hemsirelikrehberi.com.tr/klinik-hesaplayicilar/'
    },
    '/gks-hesaplama': {
        title: 'Glasgow Koma Skalası (GKS) Hesaplama | Hemşirelik Rehberi',
        description: 'Glasgow Koma Skalası (GKS) puanını göz, sözel ve motor yanıtlar üzerinden hesaplayın ve bilinç düzeyinin değerlendirilmesinde kullanın.',
        canonical: 'https://hemsirelikrehberi.com.tr/gks-hesaplama/'
    },
    '/braden-olcegi': {
        title: 'Braden Ölçeği Hesaplama | Basınç Yarası Riski',
        description: 'Braden Ölçeği ile duyusal algı, nem, aktivite, mobilite, beslenme ve sürtünme açısından basınç yarası riskini değerlendirin.',
        canonical: 'https://hemsirelikrehberi.com.tr/braden-olcegi/'
    },
    '/norton-olcegi': {
        title: 'Norton Ölçeği Hesaplama | Basınç Yarası Riski',
        description: 'Norton Ölçeği kullanarak fiziksel durum, mental durum, aktivite, mobilite ve inkontinans üzerinden basınç yarası riskini değerlendirin.',
        canonical: 'https://hemsirelikrehberi.com.tr/norton-olcegi/'
    },
    '/barthel-indeksi': {
        title: 'Barthel İndeksi Hesaplama | Günlük Yaşam Aktiviteleri',
        description: 'Barthel İndeksi ile beslenme, banyo, giyinme, mobilite, tuvalet ve diğer günlük yaşam aktivitelerindeki bağımsızlık düzeyini değerlendirin.',
        canonical: 'https://hemsirelikrehberi.com.tr/barthel-indeksi/'
    },
    '/damla-hizi-hesaplama': {
        title: 'IV Damla Hızı Hesaplama | Hemşirelik Rehberi',
        description: 'IV sıvı tedavisinde damla/dakika hızını hesaplayın. Serum hacmi, süre ve set faktörüne göre pratik damla hızı hesaplama aracı.',
        canonical: 'https://hemsirelikrehberi.com.tr/damla-hizi-hesaplama/'
    },
    '/vki-hesaplama': {
        title: 'Vücut Kitle İndeksi (VKİ) Hesaplama | Hemşirelik Rehberi',
        description: 'Boy ve kilo bilgilerinizi kullanarak Vücut Kitle İndeksi (VKİ) değerini hesaplayın ve sonucu değerlendirin.',
        canonical: 'https://hemsirelikrehberi.com.tr/vki-hesaplama/'
    },
    '/sivi-dengesi-hesaplama': {
        title: 'Sıvı Dengesi Hesaplama | Hemşirelik Rehberi',
        description: 'Alınan ve çıkarılan sıvı miktarlarını kullanarak hastanın günlük sıvı dengesini hesaplayın ve sıvı bilançosunu değerlendirin.',
        canonical: 'https://hemsirelikrehberi.com.tr/sivi-dengesi-hesaplama/'
    },
    '/kan-gazi-analizi': {
        title: 'Kan Gazı Analizi | Hemşirelik Rehberi',
        description: 'Arter kan gazı değerlerini değerlendirmeye yardımcı olan pratik kan gazı analiz aracı ile pH, PaCO₂, HCO₃ ve diğer değerleri inceleyin.',
        canonical: 'https://hemsirelikrehberi.com.tr/kan-gazi-analizi/'
    },
    '/nanda-hemsirelik-tanilari': {
        title: 'NANDA Hemşirelik Tanıları | Hemşirelik Rehberi',
        description: 'NANDA hemşirelik tanılarını arayın, tanı açıklamalarını inceleyin ve hemşirelik bakım planı hazırlarken uygun tanıları belirleyin.',
        canonical: 'https://hemsirelikrehberi.com.tr/nanda-hemsirelik-tanilari/'
    },
    '/kayitli-bakim-planlari': {
        title: 'Kayıtlı Hemşirelik Bakım Planları | Hemşirelik Rehberi',
        description: 'Daha önce oluşturduğunuz hemşirelik bakım planlarına erişin, kayıtlı planlarınızı inceleyin ve gerektiğinde yeniden düzenleyin.',
        canonical: 'https://hemsirelikrehberi.com.tr/kayitli-bakim-planlari/'
    }
};

window.updateLiveSEOMetadata = function (pathOrTab) {
    let targetPath = typeof pathOrTab === 'string' && pathOrTab.startsWith('/') ? pathOrTab : window.getPathForTab(pathOrTab);
    const cleanPath = targetPath ? targetPath.replace(/\/$/, '') || '/' : '/';
    const slashPath = cleanPath === '/' ? '/' : cleanPath + '/';
    const meta = window.ROUTE_METADATA[slashPath] || window.ROUTE_METADATA[cleanPath] || window.ROUTE_METADATA['/'];

    if (meta.title) document.title = meta.title;

    const setMeta = (attrName, attrValue, content) => {
        let el = document.querySelector(`meta[${attrName}="${attrValue}"]`);
        if (!el) {
            el = document.createElement('meta');
            el.setAttribute(attrName, attrValue);
            document.head.appendChild(el);
        }
        el.setAttribute('content', content);
    };

    if (meta.title) {
        setMeta('name', 'title', meta.title);
        setMeta('property', 'og:title', meta.title);
        setMeta('name', 'twitter:title', meta.title);
    }
    if (meta.description) {
        setMeta('name', 'description', meta.description);
        setMeta('property', 'og:description', meta.description);
        setMeta('name', 'twitter:description', meta.description);
    }
    if (meta.canonical) {
        let canonicalEl = document.getElementById('meta-canonical-link') || document.querySelector('link[rel="canonical"]');
        if (canonicalEl) {
            canonicalEl.setAttribute('href', meta.canonical);
        }
        setMeta('property', 'og:url', meta.canonical);
        setMeta('name', 'twitter:url', meta.canonical);
    }
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:site_name', 'Hemşirelik Rehberi');
};

// Global Tab Switcher Function - SPA History API Integrated (Clean Paths)
window.switchTab = function (targetTab, pushHistory = true) {
    if (!targetTab) return;
    currentActiveTab = targetTab;

    // 1. Update Navigation Buttons (Both Desktop Header Nav & Mobile Bottom Nav)
    const navButtons = document.querySelectorAll('.nav-tab, .mobile-nav-btn');
    navButtons.forEach(btn => {
        const btnTab = btn.getAttribute('data-tab');
        if (btnTab && btnTab === targetTab) {
            btn.classList.add('active');
            if (btn.scrollIntoView && window.innerWidth <= 900 && btn.classList.contains('nav-tab')) {
                btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
            }
        } else {
            btn.classList.remove('active');
        }
    });

    // 2. Update Tab Contents with high performance GPU DOM toggling
    const allTabContents = document.querySelectorAll('.tab-content');
    allTabContents.forEach(section => {
        if (section.id === `tab-${targetTab}`) {
            section.classList.add('active');
            section.style.display = 'block';
            section.style.opacity = '1';
        } else {
            section.classList.remove('active');
            section.style.display = 'none';
            section.style.opacity = '0';
        }
    });

    // 3. Scroll to top
    window.scrollTo({ top: 0, behavior: 'instant' });

    // 4. Update Top-Left Smart Back Button & Mobile Dock UI & Saved list & Wizard Sticky Bar
    if (typeof window.updateTopLeftBackButtonUI === 'function') window.updateTopLeftBackButtonUI();
    if (typeof updateMobileSelectedDockUI === 'function') updateMobileSelectedDockUI();
    if (typeof window.updateWizardStickyBarUI === 'function') window.updateWizardStickyBarUI();
    if (targetTab === 'home' && typeof window.updateHomeRecentPlanBanner === 'function') window.updateHomeRecentPlanBanner();
    if (targetTab === 'saved' && typeof renderSavedPlansList === 'function') renderSavedPlansList();
    if (targetTab === 'blog' && typeof window.renderBlogCards === 'function') {
        const routeInfo = window.resolveRouteFromPath(location.pathname);
        if (routeInfo && routeInfo.articleSlug && typeof window.openBlogArticle === 'function') {
            window.openBlogArticle(routeInfo.articleSlug, false);
        } else {
            window.showBlogList(false);
        }
    }

    // 5. Push History State & Live Meta Tags Update
    if (pushHistory) {
        const targetPath = window.getPathForTab ? window.getPathForTab(targetTab) : null;
        if (targetPath) {
            try {
                if (location.pathname !== targetPath) {
                    history.pushState({ tab: targetTab, step: currentStep }, '', targetPath);
                }
            } catch (e) { }
        }
    }

    if (typeof window.updateLiveSEOMetadata === 'function') {
        window.updateLiveSEOMetadata(targetTab);
    }
};

/**
 * Akıllı Geri Yönlendirme (Sol üst geri butonu veya tarayıcı geri okuna basıldığında siteden çıkışı önler!)
 */
window.handleSmartAppBack = function (fromPopState = false) {
    if (currentActiveTab === 'builder') {
        if (currentStep > 1) {
            window.goToWizardStep(currentStep - 1, !fromPopState);
        } else {
            window.switchTab('home', !fromPopState);
        }
    } else if (currentActiveTab !== 'home') {
        window.switchTab('home', !fromPopState);
    } else {
        if (!fromPopState && window.showToast) {
            window.showToast('ℹ️ Ana sayfadasınız.', 'info');
        }
    }
};

window.updateHomeRecentPlanBanner = function () {
    const banner = document.getElementById('home-recent-plan-banner');
    if (!banner) return;

    const current = window.carePlanBuilder && window.carePlanBuilder.currentPlan;
    const saved = window.getSavedPlans ? window.getSavedPlans() : [];
    const hasActiveDraft = current && ((current.patientInfo && current.patientInfo.name) || (current.carePlans && current.carePlans.length > 0));
    const targetPlan = hasActiveDraft ? current : (saved.length > 0 ? saved[0] : null);

    const clearPillBtn = document.getElementById('clear-draft-pill-btn');
    if (clearPillBtn) {
        clearPillBtn.style.display = hasActiveDraft ? 'inline-flex' : 'none';
    }

    if (!targetPlan) {
        banner.style.display = 'none';
        return;
    }

    const pInfo = targetPlan.patientInfo || {};
    const name = pInfo.name || 'Taslak Bakım Planı';
    const diagCount = (targetPlan.carePlans || []).length;
    const diagText = pInfo.diagnosis ? ` • ${pInfo.diagnosis}` : '';
    const isDraftLabel = hasActiveDraft ? 'Aktif Çalışma Taslağı' : 'Son Kaydedilen Plan';

    const deleteActionHtml = hasActiveDraft
        ? `<button type="button" class="btn btn-sm btn-outline-danger recent-plan-delete-btn" onclick="window.clearActiveDraftHandler()" title="Aktif çalışma taslağını sil">🗑️ Taslağı Sil</button>`
        : `<button type="button" class="btn btn-sm btn-outline-danger recent-plan-delete-btn" onclick="if(window.deleteSavedPlan && '${targetPlan.id || ''}'){ window.deleteSavedPlan('${targetPlan.id || ''}'); window.updateHomeRecentPlanBanner(); if(window.showToast) window.showToast('🗑️ Kayıtlı plan silindi.', 'info'); }" title="Son kaydedilen planı sil">🗑️ Sil</button>`;

    banner.style.display = 'flex';
    banner.innerHTML = `
        <div class="recent-plan-info">
            <span class="recent-plan-badge">${isDraftLabel}</span>
            <div class="recent-plan-title">${name}${diagText}</div>
            <div class="recent-plan-meta">${diagCount} NANDA Tanısı hazır • Kaldığınız yerden devam edin</div>
        </div>
        <div class="recent-plan-actions">
            <button type="button" class="btn btn-sm btn-primary" onclick="if(!window.carePlanBuilder.currentPlan.carePlans.length && window.getSavedPlans().length){ window.carePlanBuilder.loadFullPlan(window.getSavedPlans()[0]); } switchTab('builder'); goToWizardStep(${diagCount > 0 ? 4 : 1});">
                Devam Et →
            </button>
            ${deleteActionHtml}
        </div>
    `;
};

window.updateTopLeftBackButtonUI = function () {
    const btn = document.getElementById('global-top-left-back-btn');
    if (!btn) return;
    if (currentActiveTab === 'home') {
        btn.style.display = 'none';
    } else {
        btn.style.display = 'inline-flex';
        if (currentActiveTab === 'builder') {
            btn.innerHTML = currentStep > 1 ? `← Adım ${currentStep - 1}` : '← Ana Sayfa';
        } else {
            btn.innerHTML = '← Ana Sayfa';
        }
    }
};

// Tarayıcı Geri/İleri (Popstate) Etkinliğini Dinleme - Siteden Çıkışı Engeller
window.addEventListener('popstate', function (event) {
    if (event.state && event.state.tab) {
        const targetTab = event.state.tab;
        const targetStep = event.state.step || 1;
        window.switchTab(targetTab, false);
        if (targetTab === 'builder') {
            window.goToWizardStep(targetStep, false);
        }
    } else {
        const routeInfo = window.resolveRouteFromPath(location.pathname);
        if (routeInfo && routeInfo.tab) {
            window.switchTab(routeInfo.tab, false);
        } else {
            window.handleSmartAppBack(true);
        }
    }
});

try {
    const initRoute = window.resolveRouteFromPath(location.pathname);
    history.replaceState({ tab: initRoute.tab || 'home', step: 1 }, '', location.pathname);
} catch (e) { }

function runAppInitialization() {
    const safeExec = (fn, name) => {
        try { if (typeof fn === 'function') fn(); }
        catch (err) { console.warn(`Error initializing ${name}:`, err); }
    };

    safeExec(initThemeToggle, 'initThemeToggle');
    safeExec(initServiceWorker, 'initServiceWorker');
    safeExec(initTabNavigation, 'initTabNavigation');
    safeExec(initCarePlanWizard, 'initCarePlanWizard');
    safeExec(initCalculators, 'initCalculators');
    safeExec(initFluidBalanceCalculator, 'initFluidBalanceCalculator');
    safeExec(initMAPCalculator, 'initMAPCalculator');
    safeExec(initTemplateLibrary, 'initTemplateLibrary');
    safeExec(initNandaDictionary, 'initNandaDictionary');
    safeExec(initSavedPlansView, 'initSavedPlansView');
    safeExec(initCommandPalette, 'initCommandPalette');
    safeExec(initSamplePatientLoader, 'initSamplePatientLoader');
    safeExec(initContactModal, 'initContactModal');
    safeExec(initLegalModal, 'initLegalModal');
    safeExec(initVisitorCounter, 'initVisitorCounter');
    safeExec(initDevAdminModal, 'initDevAdminModal');
    safeExec(initAcademicAndChipsHandlers, 'initAcademicAndChipsHandlers');
    safeExec(restoreDraftIfAvailable, 'restoreDraftIfAvailable');
    safeExec(updateMobileSelectedDockUI, 'updateMobileSelectedDockUI');
    safeExec(window.updateHomeRecentPlanBanner, 'updateHomeRecentPlanBanner');
}

if (document.readyState === 'complete' || document.readyState === 'interactive') {
    runAppInitialization();
} else {
    document.addEventListener('DOMContentLoaded', runAppInitialization);
}

function initServiceWorker() {
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./sw.js')
                .then(reg => console.log('SW Registered:', reg.scope))
                .catch(err => console.log('SW Registration failed:', err));
        });
    }
}

window.openPWAHelpModal = function () {
    const modal = document.getElementById('pwa-help-modal');
    if (modal) modal.classList.add('active');
};

window.closePWAHelpModal = function () {
    const modal = document.getElementById('pwa-help-modal');
    if (modal) modal.classList.remove('active');
};

function getDiagnosisTitle(cp) {
    if (cp.diagnosisTitle) return cp.diagnosisTitle;
    const nandaList = window.NANDA_DIAGNOSES || [];
    const found = nandaList.find(d => d.id === cp.diagnosisId);
    return found ? `${found.code} - ${found.title}` : (cp.diagnosisId || 'Hemşirelik Tanısı');
}

function initAcademicAndChipsHandlers() {
    const academicInputs = ['academic-university', 'academic-faculty', 'academic-course', 'academic-instructor', 'academic-hospital', 'academic-student', 'academic-date'];

    const updateAcademicState = () => {
        const info = {
            university: document.getElementById('academic-university')?.value || '',
            faculty: document.getElementById('academic-faculty')?.value || '',
            course: document.getElementById('academic-course')?.value || '',
            instructor: document.getElementById('academic-instructor')?.value || '',
            hospital: document.getElementById('academic-hospital')?.value || '',
            student: document.getElementById('academic-student')?.value || '',
            date: document.getElementById('academic-date')?.value || ''
        };
        carePlanBuilder.setAcademicInfo(info);
    };

    academicInputs.forEach(id => {
        document.getElementById(id)?.addEventListener('input', updateAcademicState);
    });

    // Chips button handler
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('.chip-btn');
        if (btn) {
            const targetId = btn.getAttribute('data-target');
            const textToAppend = btn.getAttribute('data-text');
            if (targetId && textToAppend) {
                const input = document.getElementById(targetId);
                if (input) {
                    const val = input.value.trim();
                    if (!val) {
                        input.value = textToAppend;
                    } else if (!val.includes(textToAppend)) {
                        input.value = `${val}, ${textToAppend}`;
                    }
                }
            }
        }
    });
}

function restoreDraftIfAvailable() {
    if (carePlanBuilder.loadDraft()) {
        const info = carePlanBuilder.currentPlan.patientInfo || {};
        const academic = carePlanBuilder.currentPlan.academicInfo || {};
        const v = info.vitals || {};

        if (document.getElementById('patient-name-input')) document.getElementById('patient-name-input').value = info.name || '';
        if (document.getElementById('patient-age-input')) document.getElementById('patient-age-input').value = info.age || '';
        if (document.getElementById('patient-gender-select')) document.getElementById('patient-gender-select').value = info.gender || 'Erkek';
        if (document.getElementById('patient-diag-input')) document.getElementById('patient-diag-input').value = info.diagnosis || '';
        if (document.getElementById('patient-room-input')) document.getElementById('patient-room-input').value = info.room || '';

        if (document.getElementById('academic-university')) document.getElementById('academic-university').value = academic.university || '';
        if (document.getElementById('academic-faculty')) document.getElementById('academic-faculty').value = academic.faculty || '';
        if (document.getElementById('academic-course')) document.getElementById('academic-course').value = academic.course || '';
        if (document.getElementById('academic-instructor')) document.getElementById('academic-instructor').value = academic.instructor || '';
        if (document.getElementById('academic-hospital')) document.getElementById('academic-hospital').value = academic.hospital || '';
        if (document.getElementById('academic-student')) document.getElementById('academic-student').value = academic.student || '';
        if (document.getElementById('academic-date')) document.getElementById('academic-date').value = academic.date || '';

        if (document.getElementById('vital-ates-input')) document.getElementById('vital-ates-input').value = v.ates || '';
        if (document.getElementById('vital-tansys-input')) document.getElementById('vital-tansys-input').value = v.tansiyonSystolic || '';
        if (document.getElementById('vital-tandia-input')) document.getElementById('vital-tandia-input').value = v.tansiyonDiastolic || '';
        if (document.getElementById('vital-nabiz-input')) document.getElementById('vital-nabiz-input').value = v.nabiz || '';
        if (document.getElementById('vital-solunum-input')) document.getElementById('vital-solunum-input').value = v.solunum || '';
        if (document.getElementById('vital-spo2-input')) document.getElementById('vital-spo2-input').value = v.spo2 || '';
        if (document.getElementById('vital-agri-input')) document.getElementById('vital-agri-input').value = v.agri || '0';
        if (document.getElementById('agri-val-disp')) document.getElementById('agri-val-disp').textContent = v.agri || '0';

        document.querySelectorAll('.wong-face-btn').forEach(btn => {
            if (btn.getAttribute('data-score') === String(v.agri || '0')) btn.classList.add('active');
            else btn.classList.remove('active');
        });
    }
}

/* ==========================================================================
   1. Tab Navigation Init
   ========================================================================== */

function initTabNavigation() {
    const tabs = document.querySelectorAll('.nav-tab[data-tab]');
    tabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            e.preventDefault();
            const targetTab = tab.getAttribute('data-tab');
            window.switchTab(targetTab);
        });
    });

    // Quick Action buttons on Home view (Hızlı Başlat Butonları)
    document.querySelectorAll('[data-goto-tab]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const tabName = btn.getAttribute('data-goto-tab');
            window.switchTab(tabName);
        });
    });
}

/* ==========================================================================
   2. Care Plan Generator (Wizard) & Wong-Baker Pain Scale
   ========================================================================== */
function initCarePlanWizard() {
    const stepItems = document.querySelectorAll('.step-item');
    const stepPanels = document.querySelectorAll('.wizard-step-panel');

    window.triggerAuto10PlansAndGoToStep = function (targetStep = 4) {
        if (typeof window.validateStep1Vitals === 'function' && !window.validateStep1Vitals()) {
            if (window.showToast) window.showToast('⚠️ Lütfen kırmızı ile işaretli yaşam bulgularına geçerli fizyolojik değerler giriniz.', 'danger');
            return;
        }
        const patientForm = document.getElementById('patient-info-form');
        if (patientForm) {
            const formData = new FormData(patientForm);
            carePlanBuilder.setPatientInfo({
                name: formData.get('patientName') || document.getElementById('patient-name-input')?.value || '',
                age: formData.get('patientAge') || document.getElementById('patient-age-input')?.value || '',
                gender: formData.get('patientGender') || document.getElementById('patient-gender-select')?.value || 'Kadın',
                diagnosis: formData.get('patientDiagnosis') || document.getElementById('patient-diag-input')?.value || '',
                room: formData.get('patientRoom') || document.getElementById('patient-room-input')?.value || '',
                weight: document.getElementById('patient-weight-input')?.value || '',
                height: document.getElementById('patient-height-input')?.value || ''
            });
            carePlanBuilder.setVitals({
                ates: document.getElementById('vital-ates-input')?.value || '',
                tansiyonSystolic: document.getElementById('vital-tansys-input')?.value || '',
                tansiyonDiastolic: document.getElementById('vital-tandia-input')?.value || '',
                nabiz: document.getElementById('vital-nabiz-input')?.value || '',
                solunum: document.getElementById('vital-solunum-input')?.value || '',
                spo2: document.getElementById('vital-spo2-input')?.value || '',
                agri: document.getElementById('vital-agri-input')?.value || '0'
            });
        }

        const generated = carePlanBuilder.generateAutoCarePlans();
        const mainCount = generated.filter(p => p.isMainPlan !== false).length;
        const secCount = generated.length - mainCount;

        if (window.showToast) {
            window.showToast(`⚡ Vital bulgular ve tıbbi tanıya özel ${generated.length} adet bakım planı (${mainCount} Ana + ${secCount} Yan Plan) başarıyla oluşturuldu! Tablo önizlemesi açıldı.`, 'success');
        }

        window.goToWizardStep(targetStep);
    };

    window.goToWizardStep = function (stepNum, pushHistory = true) {
        if (stepNum < 1 || stepNum > 4) return;
        if (stepNum >= 2 && typeof syncFormToState === 'function') {
            syncFormToState();
        }
        currentStep = stepNum;

        // Adım 2, 3 veya 4'e geçilirken plan dizisi boş ise otomatik 10+ bakım planı üret
        if (stepNum >= 2 && (!carePlanBuilder.currentPlan.carePlans || carePlanBuilder.currentPlan.carePlans.length === 0)) {
            carePlanBuilder.generateAutoCarePlans();
        }

        stepItems.forEach((item, idx) => {
            item.classList.remove('active', 'completed');
            if (idx + 1 === currentStep) item.classList.add('active');
            else if (idx + 1 < currentStep) item.classList.add('completed');
        });

        stepPanels.forEach(panel => panel.style.display = 'none');
        const activePanel = document.getElementById(`wizard-step-${currentStep}`);
        if (activePanel) activePanel.style.display = 'block';

        if (currentStep === 2) {
            updateSmartSuggestionsUI();
            renderDiagnosisSelectionGrid();
        } else if (currentStep === 3) {
            renderStep3CustomizationList();
        } else if (currentStep === 4) {
            renderCarePlanPreviewTable();
        }

        updateMobileSelectedDockUI();
        if (typeof window.updateWizardStickyBarUI === 'function') window.updateWizardStickyBarUI();
        if (typeof window.updateTopLeftBackButtonUI === 'function') window.updateTopLeftBackButtonUI();

        if (pushHistory) {
            const targetPath = window.getPathForTab('builder');
            try {
                if (location.pathname !== targetPath) {
                    history.pushState({ tab: 'builder', step: currentStep }, '', targetPath);
                }
            } catch (e) { }
        }
    };

    // Step 1 Physiological Vital Signs Live Validation
    const VITAL_LIMITS = {
        'vital-ates-input': { min: 30, max: 43, errorId: 'vital-ates-error', hint: '30 - 43 °C' },
        'vital-spo2-input': { min: 0, max: 100, errorId: 'vital-spo2-error', hint: '0 - 100 %' },
        'vital-tansys-input': { min: 40, max: 300, errorId: 'vital-tansys-error', hint: '40 - 300 mmHg' },
        'vital-tandia-input': { min: 20, max: 200, errorId: 'vital-tandia-error', hint: '20 - 200 mmHg' },
        'vital-nabiz-input': { min: 20, max: 250, errorId: 'vital-nabiz-error', hint: '20 - 250 /dk' },
        'vital-solunum-input': { min: 4, max: 80, errorId: 'vital-solunum-error', hint: '4 - 80 /dk' }
    };

    window.validateStep1Vitals = function () {
        let allValid = true;
        Object.keys(VITAL_LIMITS).forEach(inputId => {
            const rule = VITAL_LIMITS[inputId];
            const inputEl = document.getElementById(inputId);
            const errorEl = document.getElementById(rule.errorId);
            if (!inputEl) return;

            const raw = (inputEl.value || '').trim();
            if (raw === '') {
                inputEl.classList.remove('border-red-500', 'is-invalid');
                inputEl.removeAttribute('aria-invalid');
                if (errorEl) errorEl.classList.remove('visible');
                return;
            }

            const num = parseFloat(raw.replace(',', '.'));
            const isValid = !isNaN(num) && num >= rule.min && num <= rule.max;
            if (!isValid) {
                allValid = false;
                inputEl.classList.add('border-red-500', 'is-invalid');
                inputEl.setAttribute('aria-invalid', 'true');
                if (errorEl) {
                    errorEl.textContent = `Lütfen geçerli bir fizyolojik değer giriniz (${rule.hint})`;
                    errorEl.classList.add('visible');
                }
            } else {
                inputEl.classList.remove('border-red-500', 'is-invalid');
                inputEl.removeAttribute('aria-invalid');
                if (errorEl) errorEl.classList.remove('visible');
            }
        });

        const autoGenBtn = document.getElementById('auto-generate-10-plans-btn');
        if (autoGenBtn) {
            autoGenBtn.disabled = !allValid;
            autoGenBtn.setAttribute('aria-disabled', String(!allValid));
        }
        const stickyNextBtn = document.getElementById('wizard-sticky-next-btn');
        if (stickyNextBtn && currentStep === 1) {
            stickyNextBtn.disabled = !allValid;
        }
        return allValid;
    };

    Object.keys(VITAL_LIMITS).forEach(inputId => {
        const el = document.getElementById(inputId);
        if (el) {
            el.addEventListener('input', window.validateStep1Vitals);
            el.addEventListener('change', window.validateStep1Vitals);
            el.addEventListener('blur', window.validateStep1Vitals);
        }
    });

    // Global negative-sign guard for all min="0" numeric inputs across forms & calculators
    document.addEventListener('keydown', (e) => {
        const t = e.target;
        if (t && t.tagName === 'INPUT' && t.type === 'number' && t.getAttribute('min') === '0') {
            if (e.key === '-' || e.key === 'e' || e.key === 'E' || e.key === '+') {
                e.preventDefault();
            }
        }
    });

    // Close open info tooltips when tapping/clicking outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.info-tooltip-wrap')) {
            document.querySelectorAll('.info-tooltip-wrap.is-open').forEach(w => w.classList.remove('is-open'));
        }
    });

    // Patient info form input change listeners (Debounced for zero-lag typing)
    const patientForm = document.getElementById('patient-info-form');
    if (patientForm) {
        patientForm.addEventListener('input', debounce(() => {
            const formData = new FormData(patientForm);
            carePlanBuilder.setPatientInfo({
                name: formData.get('patientName'),
                age: formData.get('patientAge'),
                gender: formData.get('patientGender'),
                diagnosis: formData.get('patientDiagnosis'),
                room: formData.get('patientRoom')
            });
            carePlanBuilder.setVitals({
                ates: formData.get('vitalAtes'),
                tansiyonSystolic: formData.get('vitalTansiyonSystolic'),
                tansiyonDiastolic: formData.get('vitalTansiyonDiastolic'),
                nabiz: formData.get('vitalNabiz'),
                solunum: formData.get('vitalSolunum'),
                spo2: formData.get('vitalSpo2'),
                agri: formData.get('vitalAgri')
            });
        }, 250));
    }

    // Wong-Baker Pain Scale Interactive Face Buttons
    const wongFaceBtns = document.querySelectorAll('.wong-face-btn');
    const agriRangeInput = document.getElementById('vital-agri-input');
    const agriValDisp = document.getElementById('agri-val-disp');

    wongFaceBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const score = btn.getAttribute('data-score');
            wongFaceBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            if (agriRangeInput) agriRangeInput.value = score;
            if (agriValDisp) agriValDisp.textContent = score;
            carePlanBuilder.setVitals({ agri: score });
        });
    });

    if (agriRangeInput) {
        agriRangeInput.addEventListener('input', (e) => {
            const val = parseInt(e.target.value);
            wongFaceBtns.forEach(btn => {
                const btnScore = parseInt(btn.getAttribute('data-score'));
                if (Math.abs(val - btnScore) <= 1) {
                    btn.classList.add('active');
                } else {
                    btn.classList.remove('active');
                }
            });
        });
    }

    // Modal Add Diagnosis Handlers
    const addDiagModal = document.getElementById('add-diagnosis-modal');
    window.closeModal = function () {
        if (addDiagModal) addDiagModal.classList.remove('active');
    };

    const saveDiagBtn = document.getElementById('save-diag-to-plan-btn');
    if (saveDiagBtn) {
        saveDiagBtn.addEventListener('click', () => {
            if (!selectedDiagnosisForModal) return;

            const etiologyInput = document.getElementById('modal-etiology-input').value;
            const symptomsInput = document.getElementById('modal-symptoms-input').value;

            // Selected NOC checkboxes
            let selectedNoc = Array.from(document.querySelectorAll('.modal-noc-cb:checked')).map(cb => cb.value);
            const customNoc = document.getElementById('modal-custom-noc').value;
            if (customNoc.trim()) selectedNoc.push(customNoc.trim());
            if (selectedNoc.length === 0 && selectedDiagnosisForModal.noc && selectedDiagnosisForModal.noc.length > 0) {
                selectedNoc = [...selectedDiagnosisForModal.noc];
            }

            // Selected NIC checkboxes
            let selectedNic = Array.from(document.querySelectorAll('.modal-nic-cb:checked')).map(cb => cb.value);
            const customNic = document.getElementById('modal-custom-nic').value;
            if (customNic.trim()) selectedNic.push(customNic.trim());
            if (selectedNic.length === 0 && selectedDiagnosisForModal.nic && selectedDiagnosisForModal.nic.length > 0) {
                selectedNic = [...selectedDiagnosisForModal.nic];
            }

            const evalStatus = document.getElementById('modal-eval-status').value;
            const scoreBefore = document.getElementById('modal-score-before')?.value || '2';
            const scoreTarget = document.getElementById('modal-score-target')?.value || '4';
            const frequency = document.getElementById('modal-nic-frequency')?.value || '';

            carePlanBuilder.addCarePlanItem({
                diagnosisId: selectedDiagnosisForModal.id,
                diagnosisTitle: `${selectedDiagnosisForModal.code} - ${selectedDiagnosisForModal.title}`,
                category: selectedDiagnosisForModal.category,
                etiology: etiologyInput,
                symptoms: symptomsInput,
                noc: selectedNoc,
                nic: selectedNic,
                scoreBefore: scoreBefore,
                scoreTarget: scoreTarget,
                frequency: frequency,
                evaluationStatus: evalStatus
            });

            closeModal();
            renderSelectedDiagnosesSummary();
            if (currentStep === 3) renderStep3CustomizationList();

        });
    }

    // Fill Sample Patient Button Handler
    document.getElementById('fill-sample-patient-btn')?.addEventListener('click', () => {
        document.getElementById('patient-name-input').value = 'Ayşe K. (Örnek Vaka)';
        document.getElementById('patient-age-input').value = '64';
        document.getElementById('patient-gender-select').value = 'Kadın';
        document.getElementById('patient-diag-input').value = 'Akut KOAH Alevlenmesi & Hipertansiyon';
        document.getElementById('patient-room-input').value = 'Göğüs Hastalıkları Servisi 204';

        document.getElementById('vital-ates-input').value = '38.2';
        document.getElementById('vital-tansys-input').value = '145';
        document.getElementById('vital-tandia-input').value = '90';
        document.getElementById('vital-nabiz-input').value = '102';
        document.getElementById('vital-solunum-input').value = '25';
        document.getElementById('vital-spo2-input').value = '91';
        document.getElementById('vital-agri-input').value = '6';

        document.getElementById('agri-val-disp').textContent = '6';
        document.querySelectorAll('.wong-face-btn').forEach(btn => {
            if (btn.getAttribute('data-score') === '6') btn.classList.add('active');
            else btn.classList.remove('active');
        });

        const patientForm = document.getElementById('patient-info-form');
        if (patientForm) patientForm.dispatchEvent(new Event('input'));

        alert('🎲 Örnek hasta demografik verileri ve vital bulguları dolduruldu! "İleri" butonuna basarak akıllı tanı önerilerini görebilirsiniz.');
    });

    // Clear Patient Form Handler
    const clearFormHandler = () => {
        const form = document.getElementById('patient-info-form');
        if (form) form.reset();

        document.getElementById('patient-name-input').value = '';
        document.getElementById('patient-age-input').value = '';
        document.getElementById('patient-gender-select').value = 'Kadın';
        document.getElementById('patient-diag-input').value = '';
        document.getElementById('patient-room-input').value = '';
        if (document.getElementById('patient-weight-input')) document.getElementById('patient-weight-input').value = '';
        if (document.getElementById('patient-height-input')) document.getElementById('patient-height-input').value = '';
        const bmiBadge = document.getElementById('step1-bmi-badge');
        if (bmiBadge) { bmiBadge.style.display = 'none'; bmiBadge.innerHTML = ''; }

        document.getElementById('vital-ates-input').value = '';
        document.getElementById('vital-tansys-input').value = '';
        document.getElementById('vital-tandia-input').value = '';
        document.getElementById('vital-nabiz-input').value = '';
        document.getElementById('vital-solunum-input').value = '';
        document.getElementById('vital-spo2-input').value = '';
        document.getElementById('vital-agri-input').value = '0';
        document.getElementById('agri-val-disp').textContent = '0';

        document.querySelectorAll('.wong-face-btn').forEach(btn => {
            if (btn.getAttribute('data-score') === '0') btn.classList.add('active');
            else btn.classList.remove('active');
        });

        // Reset builder draft state
        carePlanBuilder.setPatientInfo({
            name: '', age: '', gender: 'Kadın', diagnosis: '', room: '',
            vitals: { ates: '', tansiyonSystolic: '', tansiyonDiastolic: '', nabiz: '', solunum: '', spo2: '', agri: '0' }
        });

        if (typeof window.validateStep1Vitals === 'function') window.validateStep1Vitals();
        if (window.showToast) window.showToast('🧹 Form ve yaşam bulguları temizlendi.', 'info');
    };

    window.clearActiveDraftHandler = function () {
        const form = document.getElementById('patient-info-form');
        if (form) form.reset();

        ['patient-name-input', 'patient-age-input', 'patient-diag-input', 'patient-room-input', 'patient-weight-input', 'patient-height-input', 'vital-ates-input', 'vital-tansys-input', 'vital-tandia-input', 'vital-nabiz-input', 'vital-solunum-input', 'vital-spo2-input', 'academic-university', 'academic-faculty', 'academic-course', 'academic-instructor', 'academic-hospital', 'academic-student', 'academic-date'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
        const genderEl = document.getElementById('patient-gender-select');
        if (genderEl) genderEl.value = 'Kadın';
        const agriEl = document.getElementById('vital-agri-input');
        if (agriEl) agriEl.value = '0';
        const agriDisp = document.getElementById('agri-val-disp');
        if (agriDisp) agriDisp.textContent = '0';
        const bmiBadge = document.getElementById('step1-bmi-badge');
        if (bmiBadge) { bmiBadge.style.display = 'none'; bmiBadge.innerHTML = ''; }
        document.querySelectorAll('.wong-face-btn').forEach(btn => {
            if (btn.getAttribute('data-score') === '0') btn.classList.add('active');
            else btn.classList.remove('active');
        });

        carePlanBuilder.reset();
        try {
            localStorage.removeItem('bakimrehberim_active_draft');
            localStorage.removeItem('nursiplan_active_draft');
        } catch (e) { }

        const draftEl = document.getElementById('draft-autosave-indicator');
        if (draftEl) {
            draftEl.classList.remove('is-saved');
            draftEl.innerHTML = '💾 Verileriniz cihazınızda güvenle saklanır';
        }

        renderSelectedDiagnosesSummary();
        if (currentStep >= 2) {
            goToWizardStep(1, false);
        }
        if (typeof window.validateStep1Vitals === 'function') window.validateStep1Vitals();
        if (window.updateHomeRecentPlanBanner) window.updateHomeRecentPlanBanner();
        if (window.showToast) window.showToast('🗑️ Aktif çalışma taslağı tamamen silindi.', 'info');
    };

    const updateStep1BMI = () => {
        const w = parseFloat(document.getElementById('patient-weight-input')?.value);
        const h = parseFloat(document.getElementById('patient-height-input')?.value);
        const badge = document.getElementById('step1-bmi-badge');
        if (!badge) return;

        if (w > 0 && h > 0) {
            const res = window.calculateBMI(w, h);
            if (res) {
                badge.style.display = 'block';
                badge.innerHTML = `<span class="badge ${res.alertClass}" style="padding: 6px 12px; font-size: 0.84rem;">⚖️ Otomatik VKİ: <strong>${res.bmi} kg/m²</strong> (${res.status})</span>`;
                return;
            }
        }
        badge.style.display = 'none';
        badge.innerHTML = '';
    };

    document.getElementById('patient-weight-input')?.addEventListener('input', updateStep1BMI);
    document.getElementById('patient-height-input')?.addEventListener('input', updateStep1BMI);

    document.getElementById('clear-patient-form-btn')?.addEventListener('click', clearFormHandler);
    document.getElementById('clear-patient-form-btn-bottom')?.addEventListener('click', clearFormHandler);


    function syncFormToState() {
        const info = {
            name: document.getElementById('patient-name-input')?.value || '',
            age: document.getElementById('patient-age-input')?.value || '',
            gender: document.getElementById('patient-gender-select')?.value || 'Erkek',
            diagnosis: document.getElementById('patient-diag-input')?.value || '',
            room: document.getElementById('patient-room-input')?.value || '',
            weight: document.getElementById('patient-weight-input')?.value || '',
            height: document.getElementById('patient-height-input')?.value || '',
            vitals: {
                ates: document.getElementById('vital-ates-input')?.value || '',
                tansiyonSystolic: document.getElementById('vital-tansys-input')?.value || '',
                tansiyonDiastolic: document.getElementById('vital-tandia-input')?.value || '',
                nabiz: document.getElementById('vital-nabiz-input')?.value || '',
                solunum: document.getElementById('vital-solunum-input')?.value || '',
                spo2: document.getElementById('vital-spo2-input')?.value || '',
                agri: document.getElementById('vital-agri-input')?.value || '0'
            }
        };
        carePlanBuilder.setPatientInfo(info);

        const academic = {
            university: document.getElementById('academic-university')?.value || '',
            faculty: document.getElementById('academic-faculty')?.value || '',
            course: document.getElementById('academic-course')?.value || '',
            instructor: document.getElementById('academic-instructor')?.value || '',
            hospital: document.getElementById('academic-hospital')?.value || '',
            student: document.getElementById('academic-student')?.value || '',
            date: document.getElementById('academic-date')?.value || ''
        };
        carePlanBuilder.setAcademicInfo(academic);

        const gordonData = {};
        document.querySelectorAll('.gordon-fso-input').forEach(inp => {
            const key = inp.getAttribute('data-fso-key');
            const val = (inp.value || '').trim();
            if (key && val) gordonData[key] = val;
        });
        if (typeof carePlanBuilder.setGordonFSO === 'function') {
            carePlanBuilder.currentPlan.gordonFSO = gordonData;
            carePlanBuilder.saveDraft();
        }
    }

    document.getElementById('fill-sample-gordon-btn')?.addEventListener('click', () => {
        const samples = {
            'fso-saglik': 'Hastalığının farkında, düzenli ilaç kullanımına uyumlu',
            'fso-beslenme': 'İştahsızlık mevcut, günlük oral sıvı alımı 1200 mL civarında',
            'fso-bosaltim': 'Son 2 gündür defekasyon yok, idrar çıkışı yeterli',
            'fso-aktivite': 'Eforla birlikte dispne ve çabuk yorulma mevcut',
            'fso-uyku': 'Gece ağrı ve öksürük nedeniyle kesintili uyku',
            'fso-bilissel': 'Bilinç açık, yer-zaman-kişi oryantasyonu tam',
            'fso-benlik': 'Hastalığına bağlı hafif düzeyde kaygı ifade ediyor',
            'fso-rol': 'Aile içi iletişim güçlü, eşi aktif refakatçi',
            'fso-cinsellik': 'Yaşına uygun normal üreme öyküsü',
            'fso-stres': 'Aile desteği ve solunum egzersizleri ile baş ediyor',
            'fso-deger': 'Manevi inançları güçlü, bakım sürecine işbirlikçi'
        };
        Object.keys(samples).forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = samples[id];
        });
        syncFormToState();
        if (window.showToast) window.showToast('📋 Örnek Gordon FSÖ verileri dolduruldu.', 'success');
    });

    document.getElementById('clear-gordon-btn')?.addEventListener('click', () => {
        document.querySelectorAll('.gordon-fso-input').forEach(el => { el.value = ''; });
        if (carePlanBuilder.currentPlan) {
            carePlanBuilder.currentPlan.gordonFSO = {};
            carePlanBuilder.saveDraft();
        }
        if (window.showToast) window.showToast('🧹 Gordon FSÖ alanları temizlendi.', 'info');
    });

    // Final Save / Export / Copy / JSON Backup Buttons & Handlers
    window.saveCurrentPlanHandler = function () {
        syncFormToState();
        const saved = window.savePlanToStorage(carePlanBuilder.currentPlan);
        const name = saved?.patientInfo?.name || 'Hasta';
        if (window.showToast) window.showToast(`💾 "${name}" bakım planı başarıyla kaydedildi!`, 'success');
    };

    window.copyCurrentPlanHandler = function () {
        syncFormToState();
        window.copyPlanToClipboard(carePlanBuilder.currentPlan);
    };

    window.exportCurrentPlanAsWord = function () {
        syncFormToState();
        window.exportPlanAsWord(carePlanBuilder.currentPlan);
    };

    window.exportCurrentPlanAsPDF = function () {
        syncFormToState();
        window.exportPlanAsPDF(carePlanBuilder.currentPlan);
    };

    window.exportCurrentPlanAsJSON = function () {
        syncFormToState();
        window.exportPlanAsJSON(carePlanBuilder.currentPlan);
    };

    // Step 4 action buttons use explicit onclick handlers in index.html; bind only buttons without inline handlers
    document.getElementById('export-text-btn')?.addEventListener('click', () => {
        syncFormToState();
        window.exportPlanAsText(carePlanBuilder.currentPlan);
    });

    const importJsonBtn = document.getElementById('import-json-btn');
    const importFileInput = document.getElementById('import-json-file-input');

    if (importJsonBtn && importFileInput) {
        importJsonBtn.addEventListener('click', () => importFileInput.click());
        importFileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (event) => {
                const imported = window.importPlanFromJSON(event.target.result);
                if (imported) {
                    carePlanBuilder.loadFullPlan(imported);
                    window.goToWizardStep(4);
                    renderCarePlanPreviewTable();
                }
            };
            reader.readAsText(file);
        });
    }

}


function updateSmartSuggestionsUI() {
    const container = document.getElementById('smart-suggestions-container');
    if (!container) return;

    const suggestions = carePlanBuilder.getSmartSuggestions();
    if (suggestions.length === 0) {
        container.innerHTML = `
            <div class="alert alert-info">
                ℹ️ Girilen yaşam bulgularına göre otomatik kritik uyarı yok. Tüm tanı listesinden seçim yapabilirsiniz.
            </div>`;
        return;
    }

    let html = `
        <div class="suggestion-box">
            <div class="suggestion-header">
                ⚡ Akıllı Tanı Öneri Motoru (${suggestions.length} Öneri Bulundu)
            </div>
            <p style="font-size: 0.86rem; color: var(--text-secondary); margin-bottom: 12px;">
                Girmiş olduğunuz anormal yaşam bulguları ve belirtilere dayanarak aşağıdaki NANDA hemşirelik tanıları önerilmektedir:
            </p>`;

    suggestions.forEach(item => {
        html += `
            <div class="suggestion-chip">
                <div>
                    <strong style="color: var(--text-primary);">${item.diag.code} - ${item.diag.title}</strong>
                    <div style="font-size: 0.8rem; color: var(--warning);">${item.reason}</div>
                </div>
                <button class="btn btn-sm btn-primary" onclick="openAddDiagnosisModal('${item.diag.id}')">
                    + Planına Ekle
                </button>
            </div>`;
    });

    html += `</div>`;
    container.innerHTML = html;
}

let currentStep2CategoryFilter = 'all';

window.filterStep2Category = function (catId) {
    currentStep2CategoryFilter = catId;
    renderDiagnosisSelectionGrid();
};

function renderDiagnosisSelectionGrid() {
    const container = document.getElementById('diagnosis-selection-grid');
    if (!container) return;

    const categories = window.NANDA_CATEGORIES || [];
    const diagnoses = window.NANDA_DIAGNOSES || [];
    const favorites = window.getFavoriteDiagnoses();
    const commonIds = ['akut_agri', 'enfeksiyon_riski', 'solunum_yolu_kapanmasi', 'dusme_riski', 'sivi_volum_eksikligi', 'kan_sekeri_dengesizligi', 'doku_butunlugu_bozulma', 'hipertermi', 'anksiyete'];

    // Category Filter Pills
    let pillsHtml = `
        <div class="category-pills-container">
            <button class="category-pill ${currentStep2CategoryFilter === 'all' ? 'active' : ''}" onclick="filterStep2Category('all')">🌐 Tüm Tanılar (${diagnoses.length})</button>
            <button class="category-pill ${currentStep2CategoryFilter === 'favorites' ? 'active' : ''}" onclick="filterStep2Category('favorites')">⭐ Favorilerim (${favorites.length})</button>
            <button class="category-pill ${currentStep2CategoryFilter === 'common' ? 'active' : ''}" onclick="filterStep2Category('common')">🔥 En Çok Kullanılanlar</button>
            ${categories.map(cat => {
        const count = diagnoses.filter(d => d.category === cat.id).length;
        return `<button class="category-pill ${currentStep2CategoryFilter === cat.id ? 'active' : ''}" onclick="filterStep2Category('${cat.id}')">${cat.name} (${count})</button>`;
    }).join('')}
        </div>`;

    // Filter Diagnoses
    let targetDiagnoses = diagnoses;
    if (currentStep2CategoryFilter === 'favorites') {
        targetDiagnoses = diagnoses.filter(d => favorites.includes(d.id));
    } else if (currentStep2CategoryFilter === 'common') {
        targetDiagnoses = diagnoses.filter(d => commonIds.includes(d.id));
    } else if (currentStep2CategoryFilter !== 'all') {
        targetDiagnoses = diagnoses.filter(d => d.category === currentStep2CategoryFilter);
    }

    if (targetDiagnoses.length === 0) {
        container.innerHTML = pillsHtml + `<div class="alert alert-info" style="margin-top: 10px;">ℹ️ Seçilen filtrede henüz tanı bulunmamaktadır.</div>`;
        renderSelectedDiagnosesSummary();
        return;
    }

    let html = pillsHtml;

    // Grouping by categories if 'all', 'favorites', or 'common'
    const groupedCategories = categories.filter(cat => targetDiagnoses.some(d => d.category === cat.id));

    groupedCategories.forEach(cat => {
        const diags = targetDiagnoses.filter(d => d.category === cat.id);
        if (diags.length === 0) return;

        html += `
            <div style="margin-bottom: 20px;">
                <h4 style="margin-bottom: 10px; color: ${cat.color};">${cat.name} (${diags.length})</h4>
                <div class="grid-2">`;

        diags.forEach(d => {
            const isAdded = carePlanBuilder.currentPlan.carePlans.some(cp => cp.diagnosisId === d.id);
            const isFav = favorites.includes(d.id);

            html += `
                <div class="card card-hover" style="padding: 16px;">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
                        <span class="badge badge-primary">${d.code}</span>
                        <div>
                            <button class="favorite-star-btn ${isFav ? 'active' : ''}" onclick="toggleFavoriteDiagnosis('${d.id}')" title="Favorilere Ekle/Çıkar">
                                ${isFav ? '⭐' : '☆'}
                            </button>
                            ${isAdded ? '<span class="badge badge-success">✓ Eklendi</span>' : ''}
                        </div>
                    </div>
                    <h5 style="margin-bottom: 6px; font-size: 1rem;">${d.title}</h5>
                    <p style="font-size: 0.82rem; margin-bottom: 14px; line-height: 1.4;">${d.definition}</p>
                    <button class="btn btn-sm ${isAdded ? 'btn-secondary' : 'btn-outline'}" onclick="openAddDiagnosisModal('${d.id}')">
                        ${isAdded ? '✏️ Özelleştir / Düzenle' : '+ Planıma Ekle'}
                    </button>
                </div>`;
        });

        html += `</div></div>`;
    });

    container.innerHTML = html;
    renderSelectedDiagnosesSummary();
}

window.openAddDiagnosisModal = function (diagId) {
    const nandaList = window.NANDA_DIAGNOSES || [];
    const diag = nandaList.find(d => d.id === diagId);
    if (!diag) return;

    selectedDiagnosisForModal = diag;
    const existing = carePlanBuilder.currentPlan.carePlans.find(cp => cp.diagnosisId === diagId);

    document.getElementById('modal-diag-title').textContent = `${diag.code} - ${diag.title}`;

    // Etiology options
    const etiologyInput = document.getElementById('modal-etiology-input');
    etiologyInput.value = existing?.etiology || `${diag.etiology[0]} bağlamında`;

    // Symptoms options
    const symptomsInput = document.getElementById('modal-symptoms-input');
    symptomsInput.value = existing?.symptoms || `${diag.symptoms[0]} şeklinde gösterilen`;

    // NOC Checkboxes
    const nocContainer = document.getElementById('modal-noc-checkboxes');
    const nocList = (diag.noc && diag.noc.length > 0) ? diag.noc : ['Hastanın durumu stabil tutulacak ve takip edilecek.'];
    const existingNoc = (existing?.noc && existing.noc.length > 0) ? existing.noc : null;
    nocContainer.innerHTML = nocList.map(n => `
        <label style="display: block; font-size: 0.88rem; margin-bottom: 6px; cursor: pointer;">
            <input type="checkbox" class="modal-noc-cb" value="${n}" ${existingNoc ? existingNoc.includes(n) : true}> ${n}
        </label>
    `).join('');

    // NIC Checkboxes with Rationales
    const nicContainer = document.getElementById('modal-nic-checkboxes');
    const nicList = (diag.nic && diag.nic.length > 0) ? diag.nic : ['Vital bulgular düzenli takip edilecek.', 'Hekim istemine uygun tedavi uygulanacak.'];
    const rationalesList = diag.rationales || [];
    const existingNic = (existing?.nic && existing.nic.length > 0) ? existing.nic : null;
    nicContainer.innerHTML = nicList.map((n, idx) => {
        const r = rationalesList[idx] || rationalesList[0];
        return `
            <div style="margin-bottom: 8px; background: var(--bg-card-hover); padding: 8px 12px; border-radius: 6px; border: 1px solid var(--border);">
                <label style="display: block; font-size: 0.88rem; cursor: pointer; font-weight: 600;">
                    <input type="checkbox" class="modal-nic-cb" value="${n}" ${existingNic ? existingNic.includes(n) : true}> ${n}
                </label>
                ${r ? `<div style="font-size: 0.80rem; color: #0284c7; margin-top: 4px; padding-left: 20px;">🔬 <strong>Girişim Rasyoneli:</strong> ${r}</div>` : ''}
            </div>
        `;
    }).join('');

    document.getElementById('modal-custom-noc').value = '';
    document.getElementById('modal-custom-nic').value = '';
    if (existing?.evaluationStatus) {
        document.getElementById('modal-eval-status').value = existing.evaluationStatus;
    }

    const modal = document.getElementById('add-diagnosis-modal');
    if (modal) modal.classList.add('active');
};

window.openSelectedDiagnosesDrawer = function () {
    const backdrop = document.getElementById('selected-diagnoses-drawer-backdrop');
    if (backdrop) backdrop.classList.add('active');
    updateMobileSelectedDockUI();
};

window.closeSelectedDiagnosesDrawer = function () {
    const backdrop = document.getElementById('selected-diagnoses-drawer-backdrop');
    if (backdrop) backdrop.classList.remove('active');
};

function updateMobileSelectedDockUI() {
    const dock = document.getElementById('mobile-selected-diagnoses-dock');
    const countNum = document.getElementById('mobile-dock-count-num');
    const drawerCount = document.getElementById('drawer-diagnoses-count');
    const drawerList = document.getElementById('drawer-diagnoses-list');
    const dockBtn = document.getElementById('mobile-dock-next-btn');
    const drawerBtn = document.getElementById('drawer-dock-next-btn');

    const items = carePlanBuilder.currentPlan.carePlans || [];
    const count = items.length;

    if (countNum) countNum.textContent = count;
    if (drawerCount) drawerCount.textContent = count;

    if (dock) {
        // Yüzen dock barı mobilde çift alt bar oluşturmaması için gizlenir; tek yapışkan sihirbaz barı kullanılır
        const isMobileView = window.innerWidth <= 900;
        if (!isMobileView && typeof currentActiveTab !== 'undefined' && currentActiveTab === 'builder' && count > 0 && (currentStep === 2 || currentStep === 3)) {
            dock.classList.add('active');
            dock.style.setProperty('display', 'flex', 'important');

            if (currentStep === 2) {
                if (dockBtn) {
                    dockBtn.innerHTML = 'İleri: Özelleştir (Adım 3) →';
                    dockBtn.onclick = function () { window.goToWizardStep(3); };
                }
                if (drawerBtn) {
                    drawerBtn.innerHTML = 'İleri: Detayları Özelleştir (Adım 3) →';
                    drawerBtn.onclick = function () { window.closeSelectedDiagnosesDrawer(); window.goToWizardStep(3); };
                }
            } else if (currentStep === 3) {
                if (dockBtn) {
                    dockBtn.innerHTML = 'İleri: Önizleme & PDF (Adım 4) →';
                    dockBtn.onclick = function () { window.goToWizardStep(4); };
                }
                if (drawerBtn) {
                    drawerBtn.innerHTML = 'İleri: Önizleme & PDF (Adım 4) →';
                    drawerBtn.onclick = function () { window.closeSelectedDiagnosesDrawer(); window.goToWizardStep(4); };
                }
            }
        } else {
            dock.classList.remove('active');
            dock.style.setProperty('display', 'none', 'important');
        }
    }

    if (drawerList) {
        if (items.length === 0) {
            drawerList.innerHTML = `<p style="font-size: 0.88rem; color: var(--text-muted); padding: 10px 0;">Henüz tanı seçilmedi. Tanı kartlarından "+ Planıma Ekle" butonuna basabilirsiniz.</p>`;
        } else {
            drawerList.innerHTML = `
                <div style="display: flex; flex-direction: column; gap: 8px; max-height: 50vh; overflow-y: auto;">
                    ${items.map(cp => `
                        <div style="display: flex; justify-content: space-between; align-items: center; background: var(--bg-card-hover); padding: 10px 14px; border-radius: var(--radius-sm); border: 1px solid var(--border);">
                            <span style="font-size: 0.9rem; font-weight: 600; color: var(--text-primary);">${getDiagnosisTitle(cp)}</span>
                            <div style="display: flex; gap: 6px; align-items: center;">
                                <button type="button" class="btn btn-sm btn-outline" onclick="closeSelectedDiagnosesDrawer(); openAddDiagnosisModal('${cp.diagnosisId}')">✏️ Düzenle</button>
                                <button type="button" class="btn btn-sm btn-danger" onclick="removeDiagnosisItem('${cp.diagnosisId}'); updateMobileSelectedDockUI();" title="Kaldır">✕ Sil</button>
                            </div>
                        </div>
                    `).join('')}
                </div>`;
        }
    }
}

function renderSelectedDiagnosesSummary() {
    const summaryBox = document.getElementById('selected-diagnoses-summary');
    updateMobileSelectedDockUI();
    if (!summaryBox) return;

    const items = carePlanBuilder.currentPlan.carePlans || [];
    if (items.length === 0) {
        summaryBox.innerHTML = `<p style="font-size: 0.88rem; color: var(--text-muted);">Henüz tanı eklenmedi. Yukarıdan tanı seçebilir veya <strong>"⚡ Vital & Tanıya Göre 10+ Planı Otomatik Ekle"</strong> butonuna basabilirsiniz.</p>`;
        return;
    }

    const mainCount = items.filter(cp => cp.isMainPlan !== false).length;
    const secCount = items.length - mainCount;

    summaryBox.innerHTML = `
        <div style="margin-top: 14px; background: var(--bg-card-hover); padding: 16px; border-radius: var(--radius-sm); border: 1px solid var(--border);">
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
                <strong style="color: var(--primary); font-size: 0.96rem;">
                    📋 Seçilen Hemşirelik Bakım Planları (Toplam ${items.length} Plan: ${mainCount} Ana + ${secCount} Yan Plan):
                </strong>
                <button type="button" class="btn btn-sm btn-outline" onclick="triggerAuto10PlansAndGoToStep(2)" style="font-size: 0.78rem;">
                    🔄 10+ Planı Vital Bulgularla Yeniden Hesapla
                </button>
            </div>
            <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px;">
                ${items.map(cp => {
        const isMain = cp.isMainPlan !== false;
        return `
                    <span class="badge" style="display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; background: ${isMain ? 'rgba(239, 68, 68, 0.15)' : 'rgba(59, 130, 246, 0.15)'}; color: ${isMain ? '#ef4444' : '#3b82f6'}; border: 1px solid ${isMain ? '#ef4444' : '#3b82f6'};">
                        ${isMain ? '🔴 Ana Plan:' : '🔵 Yan Plan:'} ${getDiagnosisTitle(cp)}
                        <span style="cursor: pointer; font-weight: bold; margin-left: 4px;" onclick="removeDiagnosisItem('${cp.diagnosisId}')" title="Kaldır">✕</span>
                    </span>`;
    }).join('')}
            </div>
        </div>`;
}

function renderStep3CustomizationList() {
    const container = document.getElementById('step3-customization-list');
    if (!container) return;

    const items = carePlanBuilder.currentPlan.carePlans || [];
    if (items.length === 0) {
        container.innerHTML = `<div class="alert alert-warning">Henüz planınıza tanı eklemediniz. Lütfen Step 2'ye geçip en az 1 tanı ekleyin veya 10+ otomatik bakım planı oluşturun.</div>`;
        return;
    }

    container.innerHTML = items.map((cp, index) => {
        const isMain = cp.isMainPlan !== false;
        const isOpen = index === 0;

        let etiolText = cp.etiology || 'Belirtilmedi';
        if (etiolText !== 'Belirtilmedi' && !etiolText.toLowerCase().includes('ilişkili')) etiolText += ' ile ilişkili';

        let sympText = cp.symptoms || 'Belirtilmedi';
        if (sympText !== 'Belirtilmedi' && !sympText.toLowerCase().includes('kanıtlanan')) sympText += ' ile kanıtlanan';

        return `
        <div class="card step3-accordion-card ${isOpen ? 'open' : ''}" style="margin-bottom: 14px; border-left: 5px solid ${isMain ? '#ef4444' : '#3b82f6'}; padding: 0; overflow: hidden;">
            <div class="step3-accordion-header" onclick="toggleStep3Accordion(this)" style="padding: 12px 14px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; gap: 8px; user-select: none; background: var(--bg-surface); transition: background 0.2s ease;">
                <div class="step3-header-main" style="display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1; flex-wrap: wrap;">
                    <span class="badge" style="background: ${isMain ? '#ef4444' : '#3b82f6'}; color: #fff; font-weight: 700; font-size: 0.72rem; white-space: nowrap; flex-shrink: 0;">
                        ${isMain ? '🔴 Ana Plan #' + (index + 1) : '🔵 Yan Plan #' + (index + 1)}
                    </span>
                    <h3 class="step3-diag-title" style="color: var(--primary-dark); font-weight: 700; margin: 0; font-size: 0.96rem; line-height: 1.3;">${getDiagnosisTitle(cp)}</h3>
                </div>
                <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
                    <button class="btn btn-sm btn-outline" onclick="event.stopPropagation(); openAddDiagnosisModal('${cp.diagnosisId}')" style="font-size: 0.78rem; padding: 4px 10px; white-space: nowrap;">✏️ Düzenle</button>
                    <span class="calc-accordion-chevron" style="width: 28px; height: 28px; font-size: 0.8rem;">▼</span>
                </div>
            </div>
            
            <div class="step3-accordion-body" style="padding: 16px 18px; border-top: 1px solid var(--border); ${isOpen ? 'display: block;' : 'display: none;'}">
                <div style="background: var(--bg-card-hover); padding: 10px 14px; border-radius: var(--radius-sm); border: 1px solid var(--border); margin-bottom: 10px;">
                    <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px;">
                        <span class="pes-badge-item pes-badge-e">Etiyoloji (E)</span>
                        <strong style="font-size: 0.85rem; color: var(--text-primary);">İlişkili Olduğu Durum:</strong>
                    </div>
                    <p style="font-size: 0.88rem; color: var(--text-primary); margin: 0; padding-left: 4px;">${etiolText}</p>
                </div>

                <div style="background: var(--bg-card-hover); padding: 10px 14px; border-radius: var(--radius-sm); border: 1px solid var(--border); margin-bottom: 12px;">
                    <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px;">
                        <span class="pes-badge-item pes-badge-s">Semptom / Belirtiler (S)</span>
                        <strong style="font-size: 0.85rem; color: var(--text-primary);">Tanımlayıcı Özellikler & Kanıtlar:</strong>
                    </div>
                    <p style="font-size: 0.86rem; color: var(--text-secondary); margin: 0; padding-left: 4px;">${sympText}</p>
                </div>

                <div class="grid-2" style="font-size: 0.86rem;">
                    <div style="background: var(--bg-dark); border: 1px solid var(--border); padding: 12px; border-radius: 8px;">
                        <strong style="color: var(--success);">NOC Hedefleri (${(cp.noc || []).length}):</strong>
                        <ul style="padding-left: 16px; margin-top: 4px;">
                            ${(cp.noc || []).map(n => `<li>${n}</li>`).join('')}
                        </ul>
                    </div>
                    <div style="background: var(--bg-dark); border: 1px solid var(--border); padding: 12px; border-radius: 8px;">
                        <strong style="color: var(--info);">NIC Girişimleri (${(cp.nic || []).length}):</strong>
                        <ul style="padding-left: 0; list-style: none; margin-top: 6px;">
                            ${(cp.nic || []).map(n => {
            const autonomy = window.getNicAutonomyInfo(n);
            return `<li style="margin-bottom: 6px;">${autonomy.badgeHtml} <span style="font-size: 0.86rem; color: var(--text-primary);">${autonomy.cleanText}</span></li>`;
        }).join('')}
                        </ul>
                    </div>
                </div>

                <div style="margin-top: 14px; display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap;">
                    <button class="btn btn-sm btn-outline" onclick="openAddDiagnosisModal('${cp.diagnosisId}')">✏️ Detaylı Düzenle</button>
                    <button class="btn btn-sm btn-danger" onclick="removeDiagnosisItem('${cp.diagnosisId}')">🗑️ Tanıyı Plandan Çıkar</button>
                </div>
            </div>
        </div>
    `;
    }).join('');
}

window.toggleStep3Accordion = function (headerEl) {
    if (!headerEl) return;
    const card = headerEl.closest('.step3-accordion-card');
    if (!card) return;
    const body = card.querySelector('.step3-accordion-body');
    if (!body) return;

    const isOpen = card.classList.contains('open');
    if (isOpen) {
        card.classList.remove('open');
        body.style.display = 'none';
    } else {
        card.classList.add('open');
        body.style.display = 'block';
    }
};

window.removeDiagnosisItem = function (diagId) {
    carePlanBuilder.removeCarePlanItem(diagId);
    renderDiagnosisSelectionGrid();
};

function renderCarePlanPreviewTable() {
    const container = document.getElementById('care-plan-table-container');
    if (!container) return;

    const plan = carePlanBuilder.currentPlan;
    const info = plan.patientInfo || {};
    const academic = plan.academicInfo || {};
    const v = info.vitals || {};

    let html = '';

    if (academic.university || academic.faculty || academic.course || academic.instructor || academic.hospital || academic.student || academic.date) {
        html += `
        <div style="background: linear-gradient(135deg, rgba(13,148,136,0.12), rgba(59,130,246,0.12)); border: 2px solid var(--primary); border-radius: var(--radius-md); padding: 16px 20px; margin-bottom: 18px; text-align: center;">
            ${academic.university ? `<h3 style="margin: 0; font-size: 1.15rem; color: var(--primary-dark); font-weight: 800; text-transform: uppercase;">${academic.university}</h3>` : ''}
            ${academic.faculty ? `<h4 style="margin: 4px 0 0 0; font-size: 0.95rem; color: var(--text-primary); font-weight: 700;">${academic.faculty}</h4>` : ''}
            <div style="display: flex; justify-content: space-around; flex-wrap: wrap; gap: 12px; margin-top: 10px; font-size: 0.85rem; border-top: 1px dashed var(--border); padding-top: 10px;">
                ${academic.course ? `<div><strong>Ders:</strong> ${academic.course}</div>` : ''}
                ${academic.instructor ? `<div><strong>Öğretim Elemanı:</strong> ${academic.instructor}</div>` : ''}
                ${academic.hospital ? `<div><strong>Staj Yeri / Servis:</strong> ${academic.hospital}</div>` : ''}
                ${academic.student ? `<div><strong>Öğrenci:</strong> ${academic.student}</div>` : ''}
                ${academic.date ? `<div><strong>Staj Tarihi:</strong> ${academic.date}</div>` : ''}
            </div>
        </div>`;
    }

    const items = plan.carePlans || [];
    const mainCount = items.filter(cp => cp.isMainPlan !== false).length;
    const secCount = items.length - mainCount;

    let bmiSnippet = '';
    if (info.weight && info.height) {
        const w = parseFloat(info.weight);
        const h = parseFloat(info.height) / 100;
        if (w > 0 && h > 0) {
            const bmi = (w / (h * h)).toFixed(1);
            bmiSnippet = ` | <strong>Kilo:</strong> ${info.weight} kg, <strong>Boy:</strong> ${info.height} cm (<strong>VKİ:</strong> ${bmi} kg/m²)`;
        }
    }

    const vitalParts = [];
    if (v.ates) vitalParts.push(`Ateş: ${v.ates}°C`);
    if (v.tansiyonSystolic && v.tansiyonDiastolic) vitalParts.push(`TA: ${v.tansiyonSystolic}/${v.tansiyonDiastolic} mmHg`);
    if (v.nabiz) vitalParts.push(`Nabız: ${v.nabiz}/dk`);
    if (v.solunum) vitalParts.push(`Solunum: ${v.solunum}/dk`);
    if (v.spo2) vitalParts.push(`SpO2: %${v.spo2}`);
    if (v.agri && v.agri !== '0') vitalParts.push(`Ağrı: ${v.agri}/10`);
    const vitalsDisplayText = vitalParts.length > 0 ? vitalParts.join(' | ') : 'Belirtilmedi';

    const gordonEntries = Object.entries(carePlanBuilder.currentPlan.gordonFSO || {}).filter(([, val]) => val && String(val).trim());
    const gordonSummaryHtml = gordonEntries.length > 0 ? `
        <div class="gordon-fso-summary-box" style="background: var(--bg-card); border: 1.5px solid rgba(13, 148, 136, 0.35); border-radius: 10px; padding: 12px 16px; margin-bottom: 14px;">
            <div style="font-weight: 800; color: var(--primary-dark); margin-bottom: 8px; font-size: 0.94rem;">📋 Gordon'un Fonksiyonel Sağlık Örüntüleri (FSÖ) Değerlendirmesi</div>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 6px 14px; font-size: 0.84rem;">
                ${gordonEntries.map(([k, val]) => `<div><strong>${k}:</strong> ${val}</div>`).join('')}
            </div>
        </div>
    ` : '';

    html += `
        <div class="patient-print-summary">
            <div><strong>Hasta Adı Soyadı:</strong> ${info.name || 'Belirtilmedi'}</div>
            <div><strong>Yaş / Cinsiyet:</strong> ${info.age ? info.age + ' / ' : ''}${info.gender || 'Belirtilmedi'}${bmiSnippet}</div>
            <div><strong>Tıbbi Tanı:</strong> ${info.diagnosis || 'Belirtilmedi'}</div>
            <div><strong>Oda / Servis:</strong> ${info.room || 'Belirtilmedi'}</div>
            <div style="grid-column: 1 / -1;">
                <strong>Yaşam Bulguları:</strong> ${vitalsDisplayText}
            </div>
            <div style="grid-column: 1 / -1; background: rgba(13,148,136,0.1); color: var(--primary-dark); font-weight: 700; padding: 6px 12px; border-radius: 6px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
                <span>📋 Bakım Planı Özeti: Toplam ${items.length} Adet Hemşirelik Bakım Planı (${mainCount} Ana Bakım Planı + ${secCount} Yan Bakım Planı)</span>
                <span style="font-size: 0.8rem; font-weight: 600; color: var(--secondary);">NANDA-I • NIC • NOC Uyumlu</span>
            </div>
        </div>
        ${gordonSummaryHtml}

        <div class="autonomy-legend-box">
            <strong style="color: var(--primary-dark);"> Hemşirelik Girişimleri (NIC) Otonomi Sınıflandırması:</strong>
            <span><span class="nic-autonomy-badge nic-badge-independent">🟢 Bağımsız Girişim</span> (Hemşire Otonomisi)</span>
            <span><span class="nic-autonomy-badge nic-badge-collaborative">🟡 İşbirlikli Girişim</span> (Multidisipliner Ekip)</span>
            <span><span class="nic-autonomy-badge nic-badge-dependent">🔴 Bağımlı Girişim</span> (Hekim İstemli)</span>
        </div>

        <div class="plan-table-wrapper">
            <table class="plan-table">
                <thead>
                    <tr>
                        <th style="width: 20%;">Hemşirelik Tanısı (NANDA-I)</th>
                        <th style="width: 20%;">Etiyoloji & Belirti/Bulgular</th>
                        <th style="width: 21%;">Beklenen Hasta Çıktıları (NOC)</th>
                        <th style="width: 29%;">Hemşirelik Girişimleri (NIC)</th>
                        <th style="width: 10%;">Değerlendirme</th>
                    </tr>
                </thead>
                <tbody>`;

    if (!items || items.length === 0) {
        html += `<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 36px 20px;">
            <p style="margin-bottom: 12px; font-size: 1rem;">Henüz bakım planına bir hemşirelik tanısı eklenmedi.</p>
            <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
                <button type="button" class="btn btn-sm btn-success" onclick="triggerAuto10PlansAndGoToStep(4)" style="background: linear-gradient(135deg, #10b981, #059669); border: none;">⚡ 10+ Planı Otomatik Oluştur</button>
                <button type="button" class="btn btn-sm btn-secondary" onclick="goToWizardStep(2)">🔍 Tanı Listesinden Seç</button>
            </div>
        </td></tr>`;
    } else {
        items.forEach((cp, idx) => {
            const nandaList = window.NANDA_DIAGNOSES || [];
            const origDiag = nandaList.find(d => d.id === cp.diagnosisId);
            const rationalesList = origDiag ? (origDiag.rationales || []) : [];
            const isMain = cp.isMainPlan !== false;

            html += `
                <tr>
                    <td>
                        <div style="margin-bottom: 4px;">
                            <span class="badge" style="background: ${isMain ? '#ef4444' : '#3b82f6'}; color: #ffffff; font-size: 0.72rem; padding: 2px 6px; border-radius: 4px; font-weight: bold;">
                                ${isMain ? '🔴 Ana Plan #' + (idx + 1) : '🔵 Yan Plan #' + (idx + 1)}
                            </span>
                        </div>
                        <strong style="color: var(--primary-dark); font-size: 0.95rem;">${getDiagnosisTitle(cp)}</strong>
                        ${origDiag?.domainName ? `<div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 4px;">${origDiag.domainName}</div>` : ''}
                    </td>
                    <td>
                        <div><strong>İlişkili Faktörler:</strong> ${cp.etiology || '-'}</div>
                        <div style="margin-top: 6px;"><strong>Belirti/Bulgular:</strong> ${cp.symptoms || '-'}</div>
                    </td>
                    <td>
                        <ul class="table-bullet-list">
                            ${(cp.noc || []).map(n => `<li>${n}</li>`).join('')}
                        </ul>
                        ${cp.scoreBefore && cp.scoreTarget ? `<div style="margin-top: 8px; font-size: 0.78rem; font-weight: 700; color: var(--primary-dark); background: rgba(5,150,105,0.1); padding: 4px 8px; border-radius: 6px;">📊 Likert Skalası: Önce <strong>${cp.scoreBefore}/5</strong> ➔ Hedef <strong>${cp.scoreTarget}/5</strong></div>` : ''}
                    </td>
                    <td>
                        <ul class="table-bullet-list">
                            ${(cp.nic || []).map((n, idxNic) => {
                const autonomy = window.getNicAutonomyInfo(n);
                const r = rationalesList.length > 1 ? rationalesList[idxNic] : null;
                return `
                                    <li style="margin-bottom: 8px;">
                                        <div style="margin-bottom: 3px;">${autonomy.badgeHtml}</div>
                                        <div style="font-size: 0.86rem; line-height: 1.45;">${autonomy.cleanText}</div>
                                        ${r ? `<div style="font-size: 0.75rem; color: #0284c7; font-style: italic; margin-top: 2px;">🔬 Gerekçe: ${r}</div>` : ''}
                                    </li>
                                `;
            }).join('')}
                        </ul>
                        ${rationalesList.length === 1 ? `<div style="margin-top: 6px; font-size: 0.76rem; color: #0284c7; font-style: italic; background: rgba(2,132,199,0.08); padding: 5px 8px; border-radius: 6px;">🔬 <strong>Bilimsel Gerekçe:</strong> ${rationalesList[0]}</div>` : ''}
                        ${cp.frequency ? `<div style="margin-top: 8px; font-size: 0.78rem; font-weight: 700; color: var(--secondary); background: rgba(59,130,246,0.15); padding: 4px 8px; border-radius: 6px;">⏱️ Sıklık/Zaman: <strong>${cp.frequency}</strong></div>` : ''}
                    </td>
                    <td>
                        <span class="badge badge-success">${cp.evaluationStatus || 'Ulaşıldı'}</span>
                    </td>
                </tr>`;
        });
    }

    html += `</tbody></table></div>`;

    // Academic Signature Block (İmza Kutusu)
    html += `
        <div class="academic-signature-block">
            <div class="signature-box">
                <h5>👨‍🎓 Bakım Planını Hazırlayan Öğrenci</h5>
                <p style="font-size: 0.84rem;">Adı Soyadı / Okul No: _______________________</p>
                <p style="font-size: 0.84rem; margin-top: 4px;">İmza / Tarih: _______________________</p>
            </div>
            <div class="signature-box">
                <h5>👩‍🏫 Danışman Öğretim Elemanı Değerlendirme & Onay</h5>
                <p style="font-size: 0.84rem;">Notu / Görüşü: _______________________</p>
                <p style="font-size: 0.84rem; margin-top: 4px;">Unvan / Adı / İmza: _______________________</p>
            </div>
        </div>
        
        <!-- Official Academic Citation Footnote -->
        <div class="academic-citation-box" style="margin-top: 24px; padding: 14px 18px; background: rgba(5,150,105,0.06); border: 1.5px solid var(--primary); border-radius: var(--radius-md); text-align: center;">
            <div style="font-size: 0.88rem; font-weight: 700; color: var(--primary-dark); margin-bottom: 4px; display: flex; align-items: center; justify-content: center; gap: 6px;">
                📜 Resmi Klinik ve Akademik Karar Destek Atıf Dipnotu
            </div>
            <div style="font-size: 0.83rem; color: var(--text-primary); font-style: italic; line-height: 1.5;">
                "Bu bakım planı NANDA International 2024-2026 Taksonomisi, NIC (Nursing Interventions Classification 8th Ed.) ve NOC (Nursing Outcomes Classification 7th Ed.) klinik karar destek standartlarına uygun olarak oluşturulmuştur."
            </div>
        </div>`;

    container.innerHTML = html;
}

/* ==========================================================================
   3. Clinical Calculators & Scale Transfers
   ========================================================================== */
function initCalculators() {
    const gcsInputs = document.querySelectorAll('.gcs-input');
    const calculateGCSHandler = () => {
        const eye = document.getElementById('gcs-eye').value;
        const verbal = document.getElementById('gcs-verbal').value;
        const motor = document.getElementById('gcs-motor').value;
        const result = window.calculateGCS(eye, verbal, motor);

        document.getElementById('gcs-score-display').textContent = `${result.total} / 15`;
        const interpEl = document.getElementById('gcs-interpretation');
        interpEl.textContent = result.interpretation;
        interpEl.className = `alert ${result.alertClass}`;
    };
    gcsInputs.forEach(input => input.addEventListener('change', calculateGCSHandler));

    document.getElementById('clear-gcs-btn')?.addEventListener('click', () => {
        document.getElementById('gcs-eye').value = '4';
        document.getElementById('gcs-verbal').value = '5';
        document.getElementById('gcs-motor').value = '6';
        calculateGCSHandler();
    });

    const bradenInputs = document.querySelectorAll('.braden-input');
    const calculateBradenHandler = () => {
        const sensory = document.getElementById('braden-sensory').value;
        const moisture = document.getElementById('braden-moisture').value;
        const activity = document.getElementById('braden-activity').value;
        const mobility = document.getElementById('braden-mobility').value;
        const nutrition = document.getElementById('braden-nutrition').value;
        const friction = document.getElementById('braden-friction').value;

        const result = window.calculateBraden(sensory, moisture, activity, mobility, nutrition, friction);

        document.getElementById('braden-score-display').textContent = `${result.total} / 23`;
        const interpEl = document.getElementById('braden-interpretation');
        interpEl.textContent = result.riskLevel;
        interpEl.className = `alert ${result.alertClass}`;

        const recList = document.getElementById('braden-recommendations');
        if (recList) {
            recList.innerHTML = result.recommendations.map(r => `<li>${r}</li>`).join('');
        }
    };
    bradenInputs.forEach(input => input.addEventListener('change', calculateBradenHandler));

    document.getElementById('clear-braden-btn')?.addEventListener('click', () => {
        document.getElementById('braden-sensory').value = '4';
        document.getElementById('braden-moisture').value = '4';
        document.getElementById('braden-activity').value = '4';
        document.getElementById('braden-mobility').value = '4';
        document.getElementById('braden-nutrition').value = '4';
        document.getElementById('braden-friction').value = '3';
        calculateBradenHandler();
    });

    const itakiMajorCbs = document.querySelectorAll('.itaki-major-cb');
    const itakiMinorCbs = document.querySelectorAll('.itaki-minor-cb');

    const updateItakiHandler = () => {
        let majorsCount = 0;
        let minorsCount = 0;
        itakiMajorCbs.forEach(cb => { if (cb.checked) majorsCount++; });
        itakiMinorCbs.forEach(cb => { if (cb.checked) minorsCount++; });

        const result = window.calculateItaki(majorsCount, minorsCount);
        const itakiScoreEl = document.getElementById('itaki-score-display');
        if (itakiScoreEl) itakiScoreEl.textContent = `${result.total} Puan`;

        const interpEl = document.getElementById('itaki-interpretation');
        if (interpEl) {
            interpEl.textContent = result.riskLabel;
            interpEl.className = `alert ${result.alertClass}`;
        }

        const actionsList = document.getElementById('itaki-actions-list');
        if (actionsList) {
            actionsList.innerHTML = result.actions.map(a => `<li>${a}</li>`).join('');
        }
    };
    itakiMajorCbs.forEach(cb => cb.addEventListener('change', updateItakiHandler));
    itakiMinorCbs.forEach(cb => cb.addEventListener('change', updateItakiHandler));

    document.getElementById('clear-itaki-btn')?.addEventListener('click', () => {
        document.querySelectorAll('.itaki-major-cb').forEach(cb => cb.checked = false);
        document.querySelectorAll('.itaki-minor-cb').forEach(cb => cb.checked = false);
        updateItakiHandler();
    });

    // Fall Risk Scale Tab Switcher (İtaki <-> Morse)
    window.switchFallScaleTab = function (scale) {
        const itakiPanel = document.getElementById('fall-panel-itaki');
        const morsePanel = document.getElementById('fall-panel-morse');
        const itakiBtn = document.getElementById('fall-tab-itaki-btn');
        const morseBtn = document.getElementById('fall-tab-morse-btn');
        if (!itakiPanel || !morsePanel) return;

        const isMorse = scale === 'morse';
        itakiPanel.style.display = isMorse ? 'none' : 'block';
        morsePanel.style.display = isMorse ? 'block' : 'none';

        if (itakiBtn) {
            itakiBtn.classList.toggle('active', !isMorse);
            itakiBtn.setAttribute('aria-selected', String(!isMorse));
        }
        if (morseBtn) {
            morseBtn.classList.toggle('active', isMorse);
            morseBtn.setAttribute('aria-selected', String(isMorse));
        }
    };

    // Morse Fall Scale (6 Parameters) Live Calculation
    const morseInputs = document.querySelectorAll('.morse-input');
    const updateMorseHandler = () => {
        const history = document.getElementById('morse-history')?.value || 0;
        const secondary = document.getElementById('morse-secondary')?.value || 0;
        const aid = document.getElementById('morse-aid')?.value || 0;
        const iv = document.getElementById('morse-iv')?.value || 0;
        const gait = document.getElementById('morse-gait')?.value || 0;
        const mental = document.getElementById('morse-mental')?.value || 0;

        if (typeof window.calculateMorse !== 'function') return;
        const res = window.calculateMorse(history, secondary, aid, iv, gait, mental);

        const scoreEl = document.getElementById('morse-score-display');
        if (scoreEl) scoreEl.textContent = `${res.total} / 125`;

        const interpEl = document.getElementById('morse-interpretation');
        if (interpEl) {
            interpEl.textContent = res.riskLevel;
            interpEl.className = `alert ${res.alertClass}`;
        }

        const recList = document.getElementById('morse-recommendations');
        if (recList) {
            recList.innerHTML = res.recommendations.map(r => `<li>${r}</li>`).join('');
        }
    };
    morseInputs.forEach(input => input.addEventListener('change', updateMorseHandler));
    updateMorseHandler();

    document.getElementById('clear-morse-btn')?.addEventListener('click', () => {
        morseInputs.forEach(sel => { sel.value = '0'; });
        updateMorseHandler();
    });

    // 3b. APGAR Yenidoğan Skoru (0 - 10 Puan)
    const apgarInputs = document.querySelectorAll('.apgar-input');
    const updateApgarHandler = () => {
        const a = document.getElementById('apgar-appearance')?.value || 2;
        const p = document.getElementById('apgar-pulse')?.value || 2;
        const g = document.getElementById('apgar-grimace')?.value || 2;
        const act = document.getElementById('apgar-activity')?.value || 2;
        const r = document.getElementById('apgar-respiration')?.value || 2;
        if (typeof window.calculateAPGAR !== 'function') return;
        const res = window.calculateAPGAR(a, p, g, act, r);
        const scoreEl = document.getElementById('apgar-score-display');
        if (scoreEl) scoreEl.textContent = `${res.total} / 10`;
        const interpEl = document.getElementById('apgar-interpretation');
        if (interpEl) {
            interpEl.textContent = res.status;
            interpEl.className = `alert ${res.alertClass}`;
        }
        const actionsList = document.getElementById('apgar-actions-list');
        if (actionsList) actionsList.innerHTML = res.actions.map(x => `<li>${x}</li>`).join('');
    };
    apgarInputs.forEach(sel => sel.addEventListener('change', updateApgarHandler));
    updateApgarHandler();
    document.getElementById('clear-apgar-btn')?.addEventListener('click', () => {
        apgarInputs.forEach(sel => { sel.value = '2'; });
        updateApgarHandler();
    });

    // 3c. Kilo Bazlı Pediatrik Doz Hesaplayıcı (mg/kg/gün)
    document.getElementById('calc-peddose-btn')?.addEventListener('click', () => {
        const w = document.getElementById('peddose-weight')?.value;
        const rate = document.getElementById('peddose-rate')?.value;
        const freq = document.getElementById('peddose-freq')?.value || 2;
        const conc = document.getElementById('peddose-conc')?.value || 0;
        const res = window.calculatePediatricDose ? window.calculatePediatricDose(w, rate, freq, conc) : null;
        const out = document.getElementById('peddose-result-output');
        if (!out) return;
        if (res && !res.error) {
            out.innerHTML = `
                <div class="alert alert-success">
                    <strong>💊 Günlük Toplam Doz:</strong> ${res.totalDailyMg} mg/gün<br>
                    <strong>💉 Tek Seferlik Doz (${res.freq}x1):</strong> ${res.singleDoseMg} mg
                    ${res.singleDoseMl ? `<br><strong>💧 Çekilecek/Verilecek Hacim:</strong> ${res.singleDoseMl} mL` : ''}
                </div>`;
        } else {
            out.innerHTML = `<div class="alert alert-danger">⚠️ ${res?.error || 'Lütfen geçerli değerler giriniz.'}</div>`;
        }
    });
    document.getElementById('clear-peddose-btn')?.addEventListener('click', () => {
        ['peddose-weight', 'peddose-rate', 'peddose-conc'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
        const f = document.getElementById('peddose-freq');
        if (f) f.value = '2';
        const out = document.getElementById('peddose-result-output');
        if (out) out.innerHTML = '';
    });

    // 3d. Normal Laboratuvar Değerleri Arama & Filtre
    const filterLabRefTable = () => {
        const q = (document.getElementById('lab-ref-search')?.value || '').toLowerCase().trim();
        const cat = document.getElementById('lab-ref-cat')?.value || 'all';
        document.querySelectorAll('#lab-ref-table tbody tr').forEach(tr => {
            const textMatch = !q || tr.textContent.toLowerCase().includes(q);
            const catMatch = cat === 'all' || tr.getAttribute('data-lab-cat') === cat;
            tr.style.display = (textMatch && catMatch) ? '' : 'none';
        });
    };
    document.getElementById('lab-ref-search')?.addEventListener('input', filterLabRefTable);
    document.getElementById('lab-ref-cat')?.addEventListener('change', filterLabRefTable);

    document.getElementById('transfer-morse-btn')?.addEventListener('click', () => {
        const history = document.getElementById('morse-history')?.value || 0;
        const secondary = document.getElementById('morse-secondary')?.value || 0;
        const aid = document.getElementById('morse-aid')?.value || 0;
        const iv = document.getElementById('morse-iv')?.value || 0;
        const gait = document.getElementById('morse-gait')?.value || 0;
        const mental = document.getElementById('morse-mental')?.value || 0;

        const res = window.calculateMorse(history, secondary, aid, iv, gait, mental);
        const nandaList = window.NANDA_DIAGNOSES || [];
        const diag = nandaList.find(d => d.id === 'dusme_riski');

        if (diag) {
            carePlanBuilder.addCarePlanItem({
                diagnosisId: diag.id,
                diagnosisTitle: `${diag.code} - ${diag.title}`,
                category: diag.category,
                etiology: 'Düşme öyküsü, yürüme güçlüğü, İV tedavi veya mental durum değişikliğine bağlı olarak',
                symptoms: `Morse Düşme Riski Skoru: ${res.total}/125 (${res.riskLevel})`,
                noc: ['Hasta yatış süresince düşme ve fiziksel yaralanma yaşamayacaktır.'],
                nic: res.recommendations,
                evaluationStatus: 'Hedefe Ulaşıldı'
            });

            if (window.showToast) window.showToast(`✓ Morse Düşme Skoru (${res.total} Puan) Bakım Planına aktarıldı!`, 'success');
            if (typeof window.switchTab === 'function') window.switchTab('builder');
            if (typeof window.goToWizardStep === 'function') window.goToWizardStep(3);
        }
    });

    // Transfer Braden score to Care Plan
    document.getElementById('transfer-braden-btn')?.addEventListener('click', () => {
        const sensory = document.getElementById('braden-sensory').value;
        const moisture = document.getElementById('braden-moisture').value;
        const activity = document.getElementById('braden-activity').value;
        const mobility = document.getElementById('braden-mobility').value;
        const nutrition = document.getElementById('braden-nutrition').value;
        const friction = document.getElementById('braden-friction').value;

        const res = window.calculateBraden(sensory, moisture, activity, mobility, nutrition, friction);
        const nandaList = window.NANDA_DIAGNOSES || [];
        const diag = nandaList.find(d => d.id === 'cilt_butunlugu_bozulma') || nandaList.find(d => d.id === 'dusme_riski');

        if (diag) {
            carePlanBuilder.addCarePlanItem({
                diagnosisId: diag.id,
                diagnosisTitle: `${diag.code} - ${diag.title}`,
                category: diag.category,
                etiology: 'Yatağa bağımlılık, nem ve doku basıncına bağlı olarak',
                symptoms: `Braden Skoru: ${res.total}/23 (${res.riskLevel})`,
                noc: res.recommendations || ['Doku bütünlüğü korunacak.'],
                nic: [
                    '2 saatte bir pozisyon verilecek.',
                    'Havalı yatak kurulacak.',
                    'Cilt bariyer kremleri uygulanacak.'
                ],
                evaluationStatus: 'Kısmen Ulaşıldı'
            });

            alert(`✓ Braden Risk Skoru (${res.total} Puan - ${res.riskLevel}) Bakım Planına aktarıldı! Bakım Planı sekmesinden inceleyebilirsiniz.`);
            const builderTabBtn = document.querySelector('.nav-tab[data-tab="builder"]');
            if (builderTabBtn) builderTabBtn.click();
            window.goToWizardStep(3);
        }
    });

    // Transfer Itaki score to Care Plan
    document.getElementById('transfer-itaki-btn')?.addEventListener('click', () => {
        let majorsCount = 0;
        let minorsCount = 0;
        document.querySelectorAll('.itaki-major-cb').forEach(cb => { if (cb.checked) majorsCount++; });
        document.querySelectorAll('.itaki-minor-cb').forEach(cb => { if (cb.checked) minorsCount++; });

        const res = window.calculateItaki(majorsCount, minorsCount);
        const nandaList = window.NANDA_DIAGNOSES || [];
        const diag = nandaList.find(d => d.id === 'dusme_riski');

        if (diag) {
            carePlanBuilder.addCarePlanItem({
                diagnosisId: diag.id,
                diagnosisTitle: `${diag.code} - ${diag.title}`,
                category: diag.category,
                etiology: 'İleri yaş, fiziksel immobilite ve denge kaybına bağlı olarak',
                symptoms: `İtaki Düşme Skoru: ${res.total} Puan (${res.riskLabel})`,
                noc: ['Düşme olayı ve fiziksel yaralanma yaşanmayacak.'],
                nic: res.actions || [
                    'Yatak kenarlıkları kaldırılacak.',
                    'Yatak en düşük seviyede kilitlenecek.',
                    'Düşme riski etiketi asılacak.'
                ],
                evaluationStatus: 'Hedefe Ulaşıldı'
            });

            alert(`✓ İtaki Düşme Skoru (${res.total} Puan - ${res.riskLabel}) Bakım Planına aktarıldı! Bakım Planı sekmesinden inceleyebilirsiniz.`);
            const builderTabBtn = document.querySelector('.nav-tab[data-tab="builder"]');
            if (builderTabBtn) builderTabBtn.click();
            window.goToWizardStep(3);
        }
    });

    document.getElementById('calc-drip-btn')?.addEventListener('click', () => {
        const volume = parseFloat(document.getElementById('drip-volume')?.value);
        const hours = parseFloat(document.getElementById('drip-hours')?.value);
        const factor = parseFloat(document.getElementById('drip-factor')?.value);

        const res = window.calculateDripRate(volume, hours, factor);
        const output = document.getElementById('drip-result-output');
        if (output) {
            if (res && !res.error) {
                output.innerHTML = `
                    <div class="alert alert-success">
                        <strong>💧 Damla Hızı:</strong> ${res.dripRatePerMin} damla / dakika (gtt/dk)<br>
                        <strong>⏱️ İnfüzyon Hızı:</strong> ${res.mlPerHour} mL / saat
                    </div>`;
            } else {
                output.innerHTML = `<div class="alert alert-danger">⚠️ ${res?.error || 'Lütfen geçerli hacim (mL) ve süre (saat) değerleri giriniz.'}</div>`;
            }
        }
    });

    // Clear / Reset Drip Rate
    document.getElementById('clear-drip-btn')?.addEventListener('click', () => {
        if (document.getElementById('drip-volume')) document.getElementById('drip-volume').value = '';
        if (document.getElementById('drip-hours')) document.getElementById('drip-hours').value = '';
        const output = document.getElementById('drip-result-output');
        if (output) output.innerHTML = '';
    });

    document.getElementById('calc-dose-btn')?.addEventListener('click', () => {
        const desired = parseFloat(document.getElementById('dose-desired')?.value);
        const onHand = parseFloat(document.getElementById('dose-onhand')?.value);
        const volHand = parseFloat(document.getElementById('dose-volhand')?.value);

        const res = window.calculateMedDose(desired, onHand, volHand);
        const output = document.getElementById('dose-result-output');
        if (output) {
            if (res && res.resultVolume && !res.error) {
                output.innerHTML = `
                    <div class="alert alert-success">
                        <strong>💉 Çekilecek/Uygulanacak Miktar:</strong> ${res.resultVolume} mL
                    </div>`;
            } else {
                output.innerHTML = `<div class="alert alert-danger">⚠️ ${res?.error || 'Lütfen 0\'dan büyük pozitif doz ve hacim sayıları giriniz.'}</div>`;
            }
        }
    });

    // Clear / Reset Med Dose
    document.getElementById('clear-dose-btn')?.addEventListener('click', () => {
        if (document.getElementById('dose-desired')) document.getElementById('dose-desired').value = '';
        if (document.getElementById('dose-onhand')) document.getElementById('dose-onhand').value = '';
        if (document.getElementById('dose-volhand')) document.getElementById('dose-volhand').value = '';
        const output = document.getElementById('dose-result-output');
        if (output) output.innerHTML = '';
    });

    // MAP Calculator
    document.getElementById('calc-map-btn')?.addEventListener('click', () => {
        const sys = document.getElementById('map-sys')?.value;
        const dia = document.getElementById('map-dia')?.value;
        const res = window.calculateMAP(sys, dia);
        const output = document.getElementById('map-result-output');
        if (output) {
            if (res && !res.error) {
                output.innerHTML = `
                    <div class="alert ${res.alertClass}">
                        <strong>🫀 Ortalama Arter Basıncı (MAP):</strong> ${res.map} mmHg<br>
                        <strong>Durum:</strong> ${res.status}
                    </div>`;
            } else {
                output.innerHTML = `<div class="alert alert-danger">⚠️ ${res?.error || 'Lütfen geçerli sistolik ve diastolik tansiyon değerleri giriniz.'}</div>`;
            }
        }
    });

    document.getElementById('clear-map-btn')?.addEventListener('click', () => {
        if (document.getElementById('map-sys')) document.getElementById('map-sys').value = '';
        if (document.getElementById('map-dia')) document.getElementById('map-dia').value = '';
        const output = document.getElementById('map-result-output');
        if (output) output.innerHTML = '';
    });

    document.getElementById('calc-bmi-btn')?.addEventListener('click', () => {
        const weight = parseFloat(document.getElementById('bmi-weight').value);
        const height = parseFloat(document.getElementById('bmi-height').value);

        const res = window.calculateBMI(weight, height);
        const output = document.getElementById('bmi-result-output');
        if (res) {
            output.innerHTML = `
                <div class="alert ${res.alertClass}">
                    <strong>⚖️ VKİ: ${res.bmi} kg/m²</strong> — Status: ${res.status}
                </div>`;
        } else {
            output.innerHTML = `<div class="alert alert-danger">Lütfen geçerli kilo (kg) ve boy (cm) giriniz.</div>`;
        }
    });

    // Clear / Reset BMI
    document.getElementById('clear-bmi-btn')?.addEventListener('click', () => {
        document.getElementById('bmi-weight').value = '';
        document.getElementById('bmi-height').value = '';
        document.getElementById('bmi-result-output').innerHTML = '';
    });

    // 1. Urine Output / Oliguria Calculator
    document.getElementById('calc-urine-btn')?.addEventListener('click', () => {
        const ml = document.getElementById('urine-ml').value;
        const weight = document.getElementById('urine-weight').value;
        const hours = document.getElementById('urine-hours').value || 24;
        const res = window.calculateUrineOutput(ml, weight, hours);
        const output = document.getElementById('urine-result-output');
        if (res) {
            output.innerHTML = `
                <div class="alert ${res.alertClass}">
                    <strong>🧪 İdrar Çıkış Hızı:</strong> ${res.rate} mL / kg / saat<br>
                    <strong>Durum:</strong> ${res.status}
                </div>
                <ul style="padding-left: 18px; font-size: 0.84rem; margin-top: 6px;">
                    ${res.recommendations.map(r => `<li>${r}</li>`).join('')}
                </ul>`;
        } else {
            output.innerHTML = `<div class="alert alert-danger">Lütfen geçerli idrar miktarı (mL) ve kilo (kg) giriniz.</div>`;
        }
    });

    document.getElementById('clear-urine-btn')?.addEventListener('click', () => {
        document.getElementById('urine-ml').value = '';
        document.getElementById('urine-weight').value = '';
        document.getElementById('urine-hours').value = '24';
        document.getElementById('urine-result-output').innerHTML = '';
    });

    // 2. Norton Pressure Ulcer Scale
    const nortonInputs = document.querySelectorAll('.norton-input');
    const calculateNortonHandler = () => {
        const phys = document.getElementById('norton-physical').value;
        const ment = document.getElementById('norton-mental').value;
        const act = document.getElementById('norton-activity').value;
        const mob = document.getElementById('norton-mobility').value;
        const inc = document.getElementById('norton-incontinence').value;

        const res = window.calculateNorton(phys, ment, act, mob, inc);
        document.getElementById('norton-score-display').textContent = `${res.total} / 20`;
        const interpEl = document.getElementById('norton-interpretation');
        interpEl.textContent = res.riskLevel;
        interpEl.className = `alert ${res.alertClass}`;

        const recList = document.getElementById('norton-recommendations');
        if (recList) recList.innerHTML = res.recommendations.map(r => `<li>${r}</li>`).join('');
    };
    nortonInputs.forEach(input => input.addEventListener('change', calculateNortonHandler));

    document.getElementById('transfer-norton-btn')?.addEventListener('click', () => {
        const phys = document.getElementById('norton-physical').value;
        const ment = document.getElementById('norton-mental').value;
        const act = document.getElementById('norton-activity').value;
        const mob = document.getElementById('norton-mobility').value;
        const inc = document.getElementById('norton-incontinence').value;

        const res = window.calculateNorton(phys, ment, act, mob, inc);
        const nandaList = window.NANDA_DIAGNOSES || [];
        const diag = nandaList.find(d => d.id === 'cilt_butunlugu_bozulma') || nandaList.find(d => d.id === 'dusme_riski');

        if (diag) {
            carePlanBuilder.addCarePlanItem({
                diagnosisId: diag.id,
                diagnosisTitle: `${diag.code} - ${diag.title}`,
                category: diag.category,
                etiology: 'Hareketsizlik, zihinsel ve fiziksel kısıtlanmaya bağlı olarak',
                symptoms: `Norton Skoru: ${res.total}/20 (${res.riskLevel})`,
                noc: res.recommendations || ['Doku bütünlüğü korunacak.'],
                nic: [
                    '2 saatte bir sık pozisyon değişimi yapılacak.',
                    'Havalı yatak kullanılacak.',
                    'Cilt bariyer kremleri sürülecek.'
                ],
                evaluationStatus: 'Kısmen Ulaşıldı'
            });

            alert(`✓ Norton Risk Skoru (${res.total} Puan - ${res.riskLevel}) Bakım Planına aktarıldı! Bakım Planı sekmesinden inceleyebilirsiniz.`);
            const builderTabBtn = document.querySelector('.nav-tab[data-tab="builder"]');
            if (builderTabBtn) builderTabBtn.click();
            window.goToWizardStep(3);
        }
    });

    // 3. FLACC Pediatric Pain Scale
    const flaccInputs = document.querySelectorAll('.flacc-input');
    const calculateFLACCHandler = () => {
        const face = document.getElementById('flacc-face').value;
        const legs = document.getElementById('flacc-legs').value;
        const act = document.getElementById('flacc-activity').value;
        const cry = document.getElementById('flacc-cry').value;
        const cons = document.getElementById('flacc-consolability').value;

        const res = window.calculateFLACC(face, legs, act, cry, cons);
        document.getElementById('flacc-score-display').textContent = `${res.total} / 10`;
        const interpEl = document.getElementById('flacc-interpretation');
        interpEl.textContent = res.interpretation;
        interpEl.className = `alert ${res.alertClass}`;
    };
    flaccInputs.forEach(input => input.addEventListener('change', calculateFLACCHandler));

    // 4. Parkland Burn Fluid Calculator
    document.getElementById('calc-parkland-btn')?.addEventListener('click', () => {
        const weight = document.getElementById('parkland-weight')?.value;
        const burn = document.getElementById('parkland-burn')?.value;

        const res = window.calculateParkland(weight, burn);
        const output = document.getElementById('parkland-result-output');
        if (output) {
            if (res && !res.error) {
                output.innerHTML = `
                    <div class="alert alert-warning">
                        <strong>🔥 Toplam 24 Saatlik IV Sıvı (RL):</strong> ${res.total24hMl} mL<br>
                        <strong>⏱️ İlk 8 Saatlik İnfüzyon:</strong> ${res.first8hMl} mL (${res.first8hDripRate} mL/saat)<br>
                        <strong>⏱️ Sonraki 16 Saatlik İnfüzyon:</strong> ${res.next16hMl} mL (${res.next16hDripRate} mL/saat)
                    </div>
                    <p style="font-size: 0.84rem; color: var(--text-secondary); margin-top: 4px;">• ${res.advice}</p>`;
            } else {
                output.innerHTML = `<div class="alert alert-danger">⚠️ ${res?.error || 'Lütfen geçerli kilo (1-300 kg) ve yanık yüzdesi (%1-100) giriniz.'}</div>`;
            }
        }
    });

    document.getElementById('clear-parkland-btn')?.addEventListener('click', () => {
        if (document.getElementById('parkland-weight')) document.getElementById('parkland-weight').value = '';
        if (document.getElementById('parkland-burn')) document.getElementById('parkland-burn').value = '';
        const output = document.getElementById('parkland-result-output');
        if (output) output.innerHTML = '';
    });

    // Real-Time Instant Bounds Validation Helper Engine
    const setupRealtimeInputValidation = () => {
        const rules = [
            { id: 'map-sys', errorId: 'map-sys-error', min: 30, max: 300 },
            { id: 'map-dia', errorId: 'map-dia-error', min: 20, max: 200 },
            { id: 'drip-volume', errorId: 'drip-volume-error', min: 1, max: 10000 },
            { id: 'drip-hours', errorId: 'drip-hours-error', min: 0.1, max: 168 },
            { id: 'dose-desired', errorId: 'dose-desired-error', min: 0.001, max: 100000 },
            { id: 'dose-onhand', errorId: 'dose-onhand-error', min: 0.001, max: 100000 },
            { id: 'dose-volhand', errorId: 'dose-volhand-error', min: 0.01, max: 1000 },
            { id: 'urine-ml', errorId: 'urine-ml-error', min: 0, max: 20000 },
            { id: 'urine-weight', errorId: 'urine-weight-error', min: 1, max: 300 },
            { id: 'urine-hours', errorId: 'urine-hours-error', min: 1, max: 168 },
            { id: 'parkland-weight', errorId: 'parkland-weight-error', min: 1, max: 300 },
            { id: 'parkland-burn', errorId: 'parkland-burn-error', min: 1, max: 100 }
        ];

        rules.forEach(item => {
            const input = document.getElementById(item.id);
            const errorEl = document.getElementById(item.errorId);
            if (input) {
                input.addEventListener('input', () => {
                    const val = parseFloat(input.value);
                    if (input.value !== '' && (isNaN(val) || val < item.min || val > item.max)) {
                        input.classList.add('input-error');
                        if (errorEl) errorEl.classList.add('active');
                    } else {
                        input.classList.remove('input-error');
                        if (errorEl) errorEl.classList.remove('active');
                    }
                });
            }
        });
    };
    setupRealtimeInputValidation();

    // 5. Pediatric Height & Weight Percentile Calculator
    document.getElementById('calc-percentile-btn')?.addEventListener('click', () => {
        const gender = document.getElementById('percentile-gender').value;
        const yrs = document.getElementById('percentile-age-years').value;
        const mths = document.getElementById('percentile-age-months').value;
        const w = document.getElementById('percentile-weight').value;
        const h = document.getElementById('percentile-height').value;

        const res = window.calculatePediatricPercentile(yrs, mths, gender, w, h);
        const output = document.getElementById('percentile-result-output');
        if (res) {
            output.style.display = 'block';
            output.innerHTML = `
                <div style="width: 100%;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; border-bottom: 1px solid var(--border); padding-bottom: 8px;">
                        <strong style="color: var(--primary-dark); font-size: 1.05rem;">👦/👧 ${res.genderLabel} (${res.totalMonths} Aylık)</strong>
                        <span class="badge badge-primary">WHO & Neyzi Standartı</span>
                    </div>

                    <!-- Kilo Persentil Kartı -->
                    <div style="background: var(--bg-card); padding: 12px; border-radius: var(--radius-sm); border: 1px solid var(--border); margin-bottom: 12px;">
                        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px;">
                            <div>
                                <strong>⚖️ Kilo Persentili:</strong> <span style="font-weight: 800; font-size: 1.05rem; color: var(--primary-dark);">${res.weightPercentile.pLabel}</span>
                            </div>
                            <span class="badge ${res.weightPercentile.alertClass}">${res.weightPercentile.status}</span>
                        </div>
                        <div style="margin-top: 8px; font-size: 0.82rem; color: var(--text-secondary);">
                            Vücut Ağırlığı: <strong>${res.weight} kg</strong> (Z-Skoru: ${res.weightPercentile.zScore})
                        </div>
                        <div style="margin-top: 8px; height: 10px; background: #e2e8f0; border-radius: 99px; overflow: hidden; position: relative;">
                            <div style="width: ${res.weightPercentile.percentage}%; height: 100%; background: linear-gradient(90deg, #10b981, #06b6d4); border-radius: 99px;"></div>
                        </div>
                    </div>

                    <!-- Boy Persentil Kartı -->
                    <div style="background: var(--bg-card); padding: 12px; border-radius: var(--radius-sm); border: 1px solid var(--border);">
                        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px;">
                            <div>
                                <strong>📏 Boy Persentili:</strong> <span style="font-weight: 800; font-size: 1.05rem; color: var(--secondary-hover);">${res.heightPercentile.pLabel}</span>
                            </div>
                            <span class="badge ${res.heightPercentile.alertClass}">${res.heightPercentile.status}</span>
                        </div>
                        <div style="margin-top: 8px; font-size: 0.82rem; color: var(--text-secondary);">
                            Boy Uzunluğu: <strong>${res.height} cm</strong> (Z-Skoru: ${res.heightPercentile.zScore})
                        </div>
                        <div style="margin-top: 8px; height: 10px; background: #e2e8f0; border-radius: 99px; overflow: hidden; position: relative;">
                            <div style="width: ${res.heightPercentile.percentage}%; height: 100%; background: linear-gradient(90deg, #3b82f6, #8b5cf6); border-radius: 99px;"></div>
                        </div>
                    </div>
                </div>`;
        } else {
            output.style.display = 'block';
            output.innerHTML = `<div class="alert alert-danger" style="width: 100%;">Lütfen geçerli yaş (yıl/ay), vücut ağırlığı (kg) ve boy (cm) değerleri giriniz.</div>`;
        }
    });

    document.getElementById('clear-percentile-btn')?.addEventListener('click', () => {
        document.getElementById('percentile-age-years').value = '';
        document.getElementById('percentile-age-months').value = '';
        document.getElementById('percentile-weight').value = '';
        document.getElementById('percentile-height').value = '';
        const output = document.getElementById('percentile-result-output');
        if (output) {
            output.innerHTML = `
                <div style="text-align: center; color: var(--text-muted); font-size: 0.88rem;">
                    📊 Lütfen sol taraftaki yaş, cinsiyet, boy ve kilo bilgilerini girip <strong>"Persentil Değerlerini Hesapla"</strong> butonuna basınız.
                </div>`;
        }
    });

    document.getElementById('clear-norton-btn')?.addEventListener('click', () => {
        document.getElementById('norton-physical').value = '4';
        document.getElementById('norton-mental').value = '4';
        document.getElementById('norton-activity').value = '4';
        document.getElementById('norton-mobility').value = '4';
        document.getElementById('norton-incontinence').value = '4';
        calculateNortonHandler();
    });

    document.getElementById('clear-flacc-btn')?.addEventListener('click', () => {
        document.getElementById('flacc-face').value = '0';
        document.getElementById('flacc-legs').value = '0';
        document.getElementById('flacc-activity').value = '0';
        document.getElementById('flacc-cry').value = '0';
        document.getElementById('flacc-consolability').value = '0';
        calculateFLACCHandler();
    });
}

/* ==========================================================================
   4. Clinical Templates Library
   ========================================================================== */
function initTemplateLibrary() {
    window.renderTemplates = function (categoryFilter = 'all') {
        const container = document.getElementById('templates-list-container');
        if (!container) return;

        const templates = window.CLINICAL_TEMPLATES || [];
        if (templates.length === 0) {
            // Preserve pre-rendered static HTML cards if CLINICAL_TEMPLATES is unavailable
            if (container.querySelectorAll('.feature-card').length > 0) return;
        }
        const filtered = (categoryFilter === 'all')
            ? templates
            : templates.filter(t => t.category === categoryFilter || (t.tags && t.tags.some(tag => tag.toLowerCase().includes(categoryFilter))));

        if (filtered.length === 0) {
            container.innerHTML = `<div class="alert alert-info" style="grid-column: span 2;">Bu branşa ait şablon henüz bulunmuyor. Diğer branş sekmelerini inceleyebilirsiniz.</div>`;
            return;
        }

        container.innerHTML = filtered.map(tmpl => {
            const planCount = (tmpl.carePlans || []).length;
            return `
            <div class="card card-hover feature-card" style="border-top: 4px solid var(--primary);">
                <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px; align-items: center;">
                    ${tmpl.category ? `<span class="badge badge-primary" style="font-weight:700;">${getCategoryLabel(tmpl.category)}</span>` : ''}
                    <span class="badge" style="background: #ecfdf5; color: #047857; font-weight: 800; border: 1px solid #10b981;">📋 ${planCount} Bakım Planı (Ana + Yan Tanılar)</span>
                    ${(tmpl.tags || []).map(t => `<span class="badge badge-secondary">${t}</span>`).join('')}
                </div>
                <h3 style="font-size: 1.15rem; color: var(--text-primary);">${tmpl.title}</h3>
                <p style="margin-top: 6px; margin-bottom: 14px; font-size: 0.88rem; color: var(--text-secondary); line-height: 1.5;">${tmpl.description}</p>
                <div style="display: flex; gap: 8px; justify-content: space-between; align-items: center; flex-wrap: wrap;">
                    <button class="btn btn-sm btn-primary" onclick="loadTemplateIntoBuilder('${tmpl.id}')" style="font-weight:700;">
                        🚀 Bu Şablonu Kullan & Düzenle (${planCount} Plan Yükle)
                    </button>
                </div>
            </div>
        `;
        }).join('');
    };

    window.filterTemplatesCategory = function (cat, btn) {
        const pills = document.querySelectorAll('#template-branch-pills .category-pill');
        pills.forEach(p => p.classList.remove('active'));
        if (btn) btn.classList.add('active');

        window.renderTemplates(cat);
    };

    function getCategoryLabel(cat) {
        switch (cat) {
            case 'pediatri': return '👶 Pediatri & Çocuk';
            case 'kadin_dogum': return '🤰 Kadın Doğum & Lohusalık';
            case 'psikiatri': return '🧘 Psikiyatri & Ruh Sağlığı';
            case 'cerrahi': return '🏥 Cerrahi';
            case 'dahiliye': return '🩺 Dahiliye';
            case 'noroloji': return '🧠 Nöroloji';
            default: return '📋 Klinik';
        }
    }

    // Ensure 'Tüm Branşlar' pill is active on initial load and render all 14 templates
    const allPill = document.querySelector('#template-branch-pills .category-pill[data-template-cat="all"]');
    if (allPill) {
        document.querySelectorAll('#template-branch-pills .category-pill').forEach(p => p.classList.remove('active'));
        allPill.classList.add('active');
    }
    window.renderTemplates('all');

    window.loadTemplateIntoBuilder = function (templateId) {
        const templatesList = window.CLINICAL_TEMPLATES || [];
        const tmpl = templatesList.find(t => t.id === templateId);
        if (!tmpl) return;

        carePlanBuilder.loadFullPlan(tmpl);

        const info = tmpl.patientInfo || {};
        const v = info.vitals || {};

        document.getElementById('patient-name-input').value = info.name || '';
        document.getElementById('patient-age-input').value = info.age || '';
        document.getElementById('patient-gender-select').value = info.gender || 'Erkek';
        document.getElementById('patient-diag-input').value = info.diagnosis || '';
        document.getElementById('patient-room-input').value = info.room || '';

        document.getElementById('vital-ates-input').value = v.ates || '';
        document.getElementById('vital-tansys-input').value = v.tansiyonSystolic || '';
        document.getElementById('vital-tandia-input').value = v.tansiyonDiastolic || '';
        document.getElementById('vital-nabiz-input').value = v.nabiz || '';
        document.getElementById('vital-solunum-input').value = v.solunum || '';
        document.getElementById('vital-spo2-input').value = v.spo2 || '';
        document.getElementById('vital-agri-input').value = v.agri || '0';

        if (typeof window.switchTab === 'function') {
            window.switchTab('builder');
        } else {
            const tabBtn = document.querySelector('.nav-tab[data-tab="builder"], .mobile-nav-btn[data-tab="builder"]');
            if (tabBtn) tabBtn.click();
        }
        window.goToWizardStep(4);
    };
}

/* ==========================================================================
   5. NANDA Dictionary View & Favorites Logic
   ========================================================================== */
window.getFavoriteDiagnoses = function () {
    try {
        let data = localStorage.getItem('bakimrehberim_favorites');
        if (!data) data = localStorage.getItem('nursiplan_favorites');
        return data ? JSON.parse(data) : [];
    } catch (e) {
        return [];
    }
};

window.toggleFavoriteDiagnosis = function (diagId) {
    let favorites = window.getFavoriteDiagnoses();
    if (favorites.includes(diagId)) {
        favorites = favorites.filter(id => id !== diagId);
    } else {
        favorites.push(diagId);
    }
    localStorage.setItem('bakimrehberim_favorites', JSON.stringify(favorites));

    // Refresh views if open
    const catSelect = document.getElementById('nanda-category-select');
    if (catSelect) {
        catSelect.dispatchEvent(new Event('change'));
    }
    renderDiagnosisSelectionGrid();
};

function initNandaDictionary() {
    const container = document.getElementById('nanda-dictionary-container');
    const searchInput = document.getElementById('nanda-search-input');
    const catSelect = document.getElementById('nanda-category-select');
    const domainSelect = document.getElementById('nanda-domain-select');

    if (!container) return;

    const categories = window.NANDA_CATEGORIES || [];
    const domains = window.NANDA_DOMAINS || [];
    const diagnoses = window.NANDA_DIAGNOSES || [];

    catSelect.innerHTML = `<option value="all">Tüm Kategoriler</option>` +
        `<option value="favorites">⭐ Favori Tanılarım</option>` +
        categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');

    if (domainSelect) {
        domainSelect.innerHTML = `<option value="all">Tüm Etki Alanları (Domains)</option>` +
            domains.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
    }

    const sortSelect = document.getElementById('nanda-sort-select');

    const renderDictionary = () => {
        const query = searchInput.value.toLowerCase().trim();
        const catFilter = catSelect.value;
        const domainFilter = domainSelect ? domainSelect.value : 'all';
        const sortMode = sortSelect ? sortSelect.value : 'code';
        const favorites = window.getFavoriteDiagnoses();

        const filtered = diagnoses.filter(d => {
            const matchesQuery = d.title.toLowerCase().includes(query) ||
                d.code.includes(query) ||
                d.definition.toLowerCase().includes(query) ||
                (d.etiology || []).some(e => e.toLowerCase().includes(query)) ||
                (d.symptoms || []).some(s => s.toLowerCase().includes(query));

            let matchesCat = true;
            if (catFilter === 'favorites') {
                matchesCat = favorites.includes(d.id);
            } else if (catFilter !== 'all') {
                matchesCat = d.category === catFilter;
            }

            let matchesDomain = true;
            if (domainFilter !== 'all') {
                matchesDomain = (d.domain === domainFilter);
            }

            return matchesQuery && matchesCat && matchesDomain;
        });

        // Apply Sorting
        filtered.sort((a, b) => {
            if (sortMode === 'title') {
                return a.title.localeCompare(b.title, 'tr');
            } else {
                return parseInt(a.code) - parseInt(b.code);
            }
        });

        if (filtered.length === 0) {
            container.innerHTML = `<div class="alert alert-warning">Arama kriterlerine uygun NANDA tanısı bulunamadı.</div>`;
            return;
        }

        container.innerHTML = filtered.map(d => {
            const catObj = categories.find(c => c.id === d.category);
            const isFav = favorites.includes(d.id);

            return `
                <div class="card nanda-dict-card" style="margin-bottom: 20px; border-left: 4px solid ${catObj?.color || '#065f46'};">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px; flex-wrap: wrap; gap: 8px;">
                        <div style="display: flex; gap: 6px; align-items: center; flex-wrap: wrap;">
                            <span class="badge badge-primary" style="background: #065f46; color: #ffffff; font-weight: 700; font-size: 0.88rem;">${d.code}</span>
                            <span class="badge badge-secondary" style="color: ${catObj?.color || '#0f172a'}; font-weight: 600;">${catObj?.name || d.category}</span>
                            ${d.domainName ? `<span class="badge" style="background: #e0f2fe; color: #0369a1; font-weight: 600; font-size: 0.78rem;">${d.domainName}</span>` : ''}
                            ${d.className ? `<span class="badge" style="background: #fef3c7; color: #b45309; font-weight: 600; font-size: 0.78rem;">${d.className}</span>` : ''}
                        </div>
                        <button class="favorite-star-btn ${isFav ? 'active' : ''}" onclick="toggleFavoriteDiagnosis('${d.id}')" title="Favorilere Ekle/Çıkar">
                            ${isFav ? '⭐' : '☆'}
                        </button>
                    </div>

                    <h3 class="nanda-dict-title" style="margin-bottom: 8px; color: #065f46; font-weight: 800; font-size: 1.2rem;">${d.title}</h3>
                    <p style="font-size: 0.9rem; margin-bottom: 14px; color: var(--text-primary); line-height: 1.5;"><strong>Tanım:</strong> ${d.definition}</p>

                    <div class="grid-2" style="font-size: 0.86rem; margin-bottom: 12px;">
                        <div style="background: var(--bg-dark); border: 1px solid var(--border); padding: 12px; border-radius: 8px;">
                            <strong style="color: var(--warning);">🔍 Etiyoloji (İlişkili Faktörler):</strong>
                            <ul style="padding-left: 16px; margin-top: 4px; color: var(--text-secondary);">
                                ${(d.etiology || []).slice(0, 3).map(e => `<li>${e}</li>`).join('')}
                                ${(d.etiology || []).length > 3 ? `<li style="list-style: none; font-size: 0.78rem; color: var(--primary); margin-top: 2px;">+ ${(d.etiology || []).length - 3} faktör daha...</li>` : ''}
                            </ul>
                        </div>
                        <div style="background: var(--bg-dark); border: 1px solid var(--border); padding: 12px; border-radius: 8px;">
                            <strong style="color: var(--info);">📋 Belirti ve Bulgular:</strong>
                            <ul style="padding-left: 16px; margin-top: 4px; color: var(--text-secondary);">
                                ${(d.symptoms || []).slice(0, 3).map(s => `<li>${s}</li>`).join('')}
                                ${(d.symptoms || []).length > 3 ? `<li style="list-style: none; font-size: 0.78rem; color: var(--primary); margin-top: 2px;">+ ${(d.symptoms || []).length - 3} bulgu daha...</li>` : ''}
                            </ul>
                        </div>
                    </div>

                    ${d.rationales && d.rationales.length > 0 ? `
                        <div style="background: rgba(14,165,233,0.06); border: 1px dashed #0284c7; padding: 10px 12px; border-radius: 8px; margin-bottom: 12px; font-size: 0.84rem;">
                            <strong style="color: #0284c7;">🔬 Örnek Kanıta Dayalı Girişim Rasyoneli:</strong>
                            <span style="color: var(--text-primary); display: block; margin-top: 2px;">"${d.rationales[0]}"</span>
                        </div>
                    ` : ''}

                    ${d.studentNotes ? `
                        <div style="background: rgba(16,185,129,0.06); border: 1px solid #10b981; padding: 8px 12px; border-radius: 6px; margin-bottom: 14px; font-size: 0.83rem; color: #065f46;">
                            <strong>🎓 Öğrenci İpucu:</strong> ${d.studentNotes}
                        </div>
                    ` : ''}

                    <div style="display: flex; gap: 8px; justify-content: space-between; align-items: center; flex-wrap: wrap; margin-top: 10px; border-top: 1px solid var(--border); padding-top: 10px;">
                        <button class="btn btn-sm btn-outline" onclick="openDiagnosisDetailModal('${d.id}')">📖 Detaylı Akademik İncele</button>
                        <button class="btn btn-sm btn-primary" onclick="openAddDiagnosisModal('${d.id}')">⚡ Bu Tanıyı Bakım Planıma Ekle</button>
                    </div>
                </div>`;
        }).join('');
    };

    searchInput.addEventListener('input', debounce(renderDictionary, 150));
    catSelect.addEventListener('change', renderDictionary);
    if (domainSelect) domainSelect.addEventListener('change', renderDictionary);
    if (sortSelect) sortSelect.addEventListener('change', renderDictionary);
    renderDictionary();
}

window.openDiagnosisDetailModal = function (diagId) {
    const nandaList = window.NANDA_DIAGNOSES || [];
    const diag = nandaList.find(d => d.id === diagId);
    if (!diag) return;

    const modal = document.getElementById('nanda-detail-modal');
    if (!modal) return;

    document.getElementById('detail-diag-code').textContent = diag.code;
    document.getElementById('detail-diag-title').textContent = diag.title;

    const catObj = (window.NANDA_CATEGORIES || []).find(c => c.id === diag.category);
    const catEl = document.getElementById('detail-diag-category');
    if (catEl) {
        catEl.textContent = catObj ? catObj.name : diag.category;
        catEl.style.color = catObj?.color || 'var(--text-primary)';
    }

    const domainEl = document.getElementById('detail-diag-domain');
    if (domainEl) {
        domainEl.textContent = diag.domainName || diag.domain || 'NANDA Taksonomisi';
    }

    const classEl = document.getElementById('detail-diag-class');
    if (classEl) {
        classEl.textContent = diag.className ? `📌 ${diag.className}` : '';
    }

    const body = document.getElementById('detail-modal-body');
    if (body) {
        body.innerHTML = `
            <div class="mobile-accordion-group">
                <!-- Accordion 1: Tanım (Expanded by Default) -->
                <div class="accordion-panel open">
                    <button type="button" class="accordion-trigger">
                        <span>📖 NANDA-I Akademik Tanımı</span>
                        <span class="accordion-chevron">▼</span>
                    </button>
                    <div class="accordion-body">
                        <p style="font-size: 0.92rem; color: var(--text-primary); line-height: 1.6; margin: 0;">${diag.definition}</p>
                    </div>
                </div>

                <!-- Accordion 2: Etiyoloji -->
                <div class="accordion-panel open">
                    <button type="button" class="accordion-trigger">
                        <span>🔍 Etiyoloji & Risk Faktörleri (${(diag.etiology || []).length})</span>
                        <span class="accordion-chevron">▼</span>
                    </button>
                    <div class="accordion-body">
                        <ul style="padding-left: 18px; font-size: 0.88rem; color: var(--text-secondary); line-height: 1.5; margin: 0;">
                            ${(diag.etiology || []).map(e => `<li style="margin-bottom: 6px;">${e}</li>`).join('')}
                        </ul>
                    </div>
                </div>

                <!-- Accordion 3: Belirtiler -->
                <div class="accordion-panel open">
                    <button type="button" class="accordion-trigger">
                        <span>📋 Belirti ve Bulgular (${(diag.symptoms || []).length})</span>
                        <span class="accordion-chevron">▼</span>
                    </button>
                    <div class="accordion-body">
                        <ul style="padding-left: 18px; font-size: 0.88rem; color: var(--text-secondary); line-height: 1.5; margin: 0;">
                            ${(diag.symptoms || []).map(s => `<li style="margin-bottom: 6px;">${s}</li>`).join('')}
                        </ul>
                    </div>
                </div>

                <!-- Accordion 4: NOC Hedefleri -->
                <div class="accordion-panel open">
                    <button type="button" class="accordion-trigger">
                        <span>🎯 Beklenen Hasta Çıktıları (NOC - Hedefler)</span>
                        <span class="accordion-chevron">▼</span>
                    </button>
                    <div class="accordion-body">
                        <ul style="padding-left: 18px; font-size: 0.88rem; color: var(--text-secondary); line-height: 1.5; margin: 0;">
                            ${(diag.noc || []).map(n => `<li style="margin-bottom: 6px;">${n}</li>`).join('')}
                        </ul>
                    </div>
                </div>

                <!-- Accordion 5: NIC Girişimleri -->
                <div class="accordion-panel open">
                    <button type="button" class="accordion-trigger">
                        <span>🩺 Hemşirelik Girişimleri (NIC) & Kanıta Dayalı Rasyoneller</span>
                        <span class="accordion-chevron">▼</span>
                    </button>
                    <div class="accordion-body">
                        <div style="display: flex; flex-direction: column; gap: 8px;">
                            ${(diag.nic || []).map((n, idx) => {
            const autonomy = window.getNicAutonomyInfo(n);
            const r = (diag.rationales || [])[idx] || (diag.rationales || [])[0];
            return `
                                    <div style="background: var(--bg-card-hover); padding: 10px 12px; border-radius: 8px; border: 1px solid var(--border);">
                                        <div style="margin-bottom: 4px;">${autonomy.badgeHtml}</div>
                                        <div style="font-size: 0.88rem; font-weight: 600; color: var(--text-primary);">${autonomy.cleanText}</div>
                                        ${r ? `<div style="font-size: 0.82rem; color: #0284c7; margin-top: 4px; padding-left: 10px;">🔬 <em>Bilimsel Gerekçe: ${r}</em></div>` : ''}
                                    </div>
                                `;
        }).join('')}
                        </div>
                    </div>
                </div>
            </div>

            ${diag.studentNotes ? `
                <div class="alert alert-success" style="font-size: 0.88rem; margin-bottom: 16px;">
                    <strong>🎓 Öğrenci Klinik Rehber İpucu (Staj Formu İçin):</strong><br>
                    ${diag.studentNotes}
                </div>
            ` : ''}

            ${diag.relatedDiseases ? `
                <div style="margin-top: 10px;">
                    <strong style="font-size: 0.85rem; color: var(--text-secondary);">🏥 İlişkili Klinik Vaka & Hastalıklar:</strong>
                    <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-top: 6px;">
                        ${diag.relatedDiseases.map(rd => `<span class="badge" style="background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1;">${rd}</span>`).join('')}
                    </div>
                </div>
            ` : ''}
        `;
    }

    const addBtn = document.getElementById('detail-modal-add-btn');
    if (addBtn) {
        addBtn.onclick = () => {
            closeDetailModal();
            openAddDiagnosisModal(diag.id);
        };
    }

    modal.classList.add('active');
};

window.closeDetailModal = function () {
    const modal = document.getElementById('nanda-detail-modal');
    if (modal) modal.classList.remove('active');
};

/* ==========================================================================
   6. Saved Plans View
   ========================================================================== */
function initSavedPlansView() {
    renderSavedPlansList();
}

function renderSavedPlansList() {
    const container = document.getElementById('saved-plans-container');
    if (!container) return;

    const plans = window.getSavedPlans();
    if (plans.length === 0) {
        container.innerHTML = `
            <div class="alert alert-info">
                ℹ️ Henüz kaydedilmiş bakım planınız bulunmuyor. "Bakım Planı Oluştur" sekmesinden plan hazırlayıp kaydedebilirsiniz.
            </div>`;
        return;
    }

    container.innerHTML = plans.map(p => `
        <div class="card card-hover" style="margin-bottom: 16px;">
            <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                <div>
                    <h3 style="margin-bottom: 4px; color: var(--primary-dark); font-weight: 700;">${p.patientInfo?.name || 'İsimsiz Hasta'}</h3>
                    <p style="font-size: 0.85rem; color: var(--text-muted);">
                        Oluşturulma: ${p.createdAt || '-'} | Tanı: ${p.patientInfo?.diagnosis || '-'}
                    </p>
                </div>
                <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                    <button class="btn btn-sm btn-primary" onclick="loadSavedPlanToBuilder('${p.id}')">📂 Yükle & Önizle</button>
                    <button class="btn btn-sm btn-success" onclick="exportSavedPlanAsPDF('${p.id}')" style="background: linear-gradient(135deg, #ef4444, #dc2626); border: none; color: #fff;">📥 PDF</button>
                    <button class="btn btn-sm btn-secondary" onclick="exportSavedPlanAsWord('${p.id}')">📝 Word</button>
                    <button class="btn btn-sm btn-danger" onclick="deleteSavedPlanItem('${p.id}')" title="Planı Sil">🗑️</button>
                </div>

            </div>
            <div style="margin-top: 12px;">
                <span class="badge badge-secondary">${(p.carePlans || []).length} Hemşirelik Tanısı Ekli</span>
            </div>
        </div>
    `).join('');

    window.loadSavedPlanToBuilder = function (planId) {
        const plans = window.getSavedPlans();
        const p = plans.find(item => item.id === planId);
        if (!p) return;

        carePlanBuilder.loadFullPlan(p);

        const info = p.patientInfo || {};
        const v = info.vitals || {};

        document.getElementById('patient-name-input').value = info.name || '';
        document.getElementById('patient-age-input').value = info.age || '';
        document.getElementById('patient-gender-select').value = info.gender || 'Erkek';
        document.getElementById('patient-diag-input').value = info.diagnosis || '';
        document.getElementById('patient-room-input').value = info.room || '';

        document.getElementById('vital-ates-input').value = v.ates || '';
        document.getElementById('vital-tansys-input').value = v.tansiyonSystolic || '';
        document.getElementById('vital-tandia-input').value = v.tansiyonDiastolic || '';
        document.getElementById('vital-nabiz-input').value = v.nabiz || '';
        document.getElementById('vital-solunum-input').value = v.solunum || '';
        document.getElementById('vital-spo2-input').value = v.spo2 || '';
        document.getElementById('vital-agri-input').value = v.agri || '0';

        if (typeof window.switchTab === 'function') {
            window.switchTab('builder');
        } else {
            const tabBtn = document.querySelector('.nav-tab[data-tab="builder"], .mobile-nav-btn[data-tab="builder"]');
            if (tabBtn) tabBtn.click();
        }
        window.goToWizardStep(4);
    };

    window.exportSavedPlanAsPDF = function (planId) {
        const plans = window.getSavedPlans();
        const p = plans.find(item => item.id === planId);
        if (p) {
            carePlanBuilder.loadFullPlan(p);
            if (typeof renderCarePlanPreviewTable === 'function') renderCarePlanPreviewTable();
            window.exportPlanAsPDF(p);
        }
    };

    window.exportSavedPlanAsWord = function (planId) {
        const plans = window.getSavedPlans();
        const p = plans.find(item => item.id === planId);
        if (p) window.exportPlanAsWord(p);
    };

    window.exportSavedPlanAsText = function (planId) {
        const plans = window.getSavedPlans();
        const p = plans.find(item => item.id === planId);
        if (p) window.exportPlanAsText(p);
    };

    window.deleteSavedPlanItem = function (planId) {
        if (confirm('Bu bakım planını silmek istediğinize emin misiniz?')) {
            window.deletePlanFromStorage(planId);
            renderSavedPlansList();
            if (window.showToast) window.showToast('Bakım planı silindi.', 'info');
        }
    };
}

// Backup & Data Storage Event Listeners
document.getElementById('full-backup-export-btn')?.addEventListener('click', () => {
    if (window.exportFullSystemBackupJSON) window.exportFullSystemBackupJSON();
});

document.getElementById('full-backup-import-btn')?.addEventListener('click', () => {
    document.getElementById('full-backup-file-input')?.click();
});

document.getElementById('full-backup-file-input')?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        if (window.importFullSystemBackupJSON) {
            window.importFullSystemBackupJSON(event.target.result);
        }
    };
    reader.readAsText(file);
    e.target.value = '';
});

/* ==========================================================================
   7. Command Palette / Global Search Modal (Ctrl + K)
   ========================================================================== */
function initCommandPalette() {
    const backdrop = document.getElementById('command-palette-modal');
    const searchInput = document.getElementById('cmd-search-input');
    const resultsContainer = document.getElementById('cmd-results-list');
    const openBtns = document.querySelectorAll('.trigger-cmd-palette');

    if (!backdrop || !searchInput || !resultsContainer) return;

    window.openCommandPalette = function () {
        backdrop.classList.add('active');
        document.body.classList.add('modal-open');
        searchInput.value = '';
        searchInput.focus();
        renderCmdResults('');
    };

    window.closeCommandPalette = function () {
        backdrop.classList.remove('active');
        document.body.classList.remove('modal-open');
    };

    openBtns.forEach(btn => btn.addEventListener('click', window.openCommandPalette));

    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            if (backdrop.classList.contains('active')) {
                window.closeCommandPalette();
            } else {
                window.openCommandPalette();
            }
        }
        if ((e.key === 'Escape' || e.key === 'Esc' || e.keyCode === 27) && backdrop.classList.contains('active')) {
            e.preventDefault();
            window.closeCommandPalette();
        }
    });

    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' || e.key === 'Esc' || e.keyCode === 27) {
            e.preventDefault();
            window.closeCommandPalette();
        }
    });

    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) window.closeCommandPalette();
    });

    searchInput.addEventListener('input', debounce((e) => {
        renderCmdResults(e.target.value.trim());
    }, 120));

    function renderCmdResults(query) {
        const q = query.toLowerCase();
        const results = [];

        // 1. Search NANDA Diagnoses
        const nandas = window.NANDA_DIAGNOSES || [];
        nandas.forEach(d => {
            if (!q || d.title.toLowerCase().includes(q) || d.code.includes(q) || d.definition.toLowerCase().includes(q)) {
                results.push({
                    type: 'NANDA Tanısı',
                    typeClass: 'type-nanda',
                    icon: '📖',
                    title: `${d.code} - ${d.title}`,
                    sub: d.definition,
                    action: () => {
                        window.closeCommandPalette();
                        const tabBtn = document.querySelector('.nav-tab[data-tab="dictionary"]');
                        if (tabBtn) tabBtn.click();
                        const searchBox = document.getElementById('nanda-search-input');
                        if (searchBox) {
                            searchBox.value = d.code;
                            searchBox.dispatchEvent(new Event('input'));
                        }
                    }
                });
            }
        });

        // 2. Search Clinical Calculators
        const calculators = [
            { id: 'gks', title: 'Glasgow Koma Skoru (GKS)', sub: 'Nörolojik bilinç düzeyi değerlendirme' },
            { id: 'braden', title: 'Braden Bası Yarası Risk Skalası', sub: 'Yatak yarası riski puanlaması' },
            { id: 'itaki', title: 'İtaki Düşme Riski Skalası', sub: 'Hasta düşme riski faktörleri' },
            { id: 'fluid', title: 'Aldığı - Çıkardığı Sıvı Dengesi (Bilanço)', sub: 'Sıvı takibi ve tutulumu' },
            { id: 'map', title: 'Ortalama Arter Basıncı (MAP)', sub: 'Perfüzyon basıncı hesaplama' },
            { id: 'drip', title: 'Serum Damla Hızı (gtt/dk)', sub: 'IV İnfüzyon hızı hesabı' },
            { id: 'dose', title: 'İlaç Dozaj Hesaplayıcı', sub: 'Ampul/doz hesaplama' },
            { id: 'bmi', title: 'Vücut Kitle İndeksi (VKİ)', sub: 'Kilo/boy indeksi' }
        ];

        calculators.forEach(c => {
            if (!q || c.title.toLowerCase().includes(q) || c.sub.toLowerCase().includes(q)) {
                results.push({
                    type: 'Hesaplayıcı',
                    typeClass: 'type-calc',
                    icon: '🧮',
                    title: c.title,
                    sub: c.sub,
                    action: () => {
                        window.closeCommandPalette();
                        const tabBtn = document.querySelector('.nav-tab[data-tab="calculators"]');
                        if (tabBtn) tabBtn.click();
                    }
                });
            }
        });

        // 3. Search Clinical Templates
        const templates = window.CLINICAL_TEMPLATES || [];
        templates.forEach(t => {
            if (!q || t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)) {
                results.push({
                    type: 'Vaka Şablonu',
                    typeClass: 'type-template',
                    icon: '📋',
                    title: t.title,
                    sub: t.description,
                    action: () => {
                        window.closeCommandPalette();
                        const tabBtn = document.querySelector('.nav-tab[data-tab="templates"]');
                        if (tabBtn) tabBtn.click();
                    }
                });
            }
        });

        if (results.length === 0) {
            resultsContainer.innerHTML = `<div style="padding: 20px; text-align: center; color: var(--text-muted);">Arama sonucu bulunamadı.</div>`;
            return;
        }

        resultsContainer.innerHTML = results.slice(0, 10).map((r, idx) => `
            <div class="cmd-result-item" onclick="window.cmdExecAction(${idx})">
                <div class="cmd-result-left">
                    <span class="cmd-result-icon">${r.icon}</span>
                    <div>
                        <div class="cmd-result-title">${r.title}</div>
                        <div class="cmd-result-sub">${r.sub}</div>
                    </div>
                </div>
                <span class="cmd-result-type ${r.typeClass || ''}">${r.type}</span>
            </div>
        `).join('');

        window._activeCmdActions = results;
        window.cmdExecAction = function (index) {
            if (window._activeCmdActions && window._activeCmdActions[index]) {
                window._activeCmdActions[index].action();
            }
        };
    }
}

/* ==========================================================================
   8. Aldığı - Çıkardığı Sıvı Dengesi (Fluid Balance) Handler
   ========================================================================== */
function initFluidBalanceCalculator() {
    const calcBtn = document.getElementById('calc-fluid-btn');
    const clearBtn = document.getElementById('clear-fluid-btn');
    const outputContainer = document.getElementById('fluid-result-output');

    if (!calcBtn || !outputContainer) return;

    function runFluidCalc() {
        const intake = {
            oral: document.getElementById('fluid-in-oral')?.value || 0,
            iv: document.getElementById('fluid-in-iv')?.value || 0,
            blood: document.getElementById('fluid-in-blood')?.value || 0,
            otherIntake: document.getElementById('fluid-in-other')?.value || 0
        };
        const output = {
            urine: document.getElementById('fluid-out-urine')?.value || 0,
            drain: document.getElementById('fluid-out-drain')?.value || 0,
            vomit: document.getElementById('fluid-out-vomit')?.value || 0,
            stool: document.getElementById('fluid-out-stool')?.value || 0,
            otherOutput: document.getElementById('fluid-out-other')?.value || 0
        };

        const res = window.calculateFluidBalance(intake, output);
        outputContainer.innerHTML = `
            <div class="fluid-balance-badge ${res.alertClass}">
                ${res.label}
            </div>
            <div style="font-size: 0.88rem; margin-top: 10px; color: var(--text-secondary); text-align: center;">
                <strong>Toplam Giren:</strong> ${res.totalIntake} mL | <strong>Toplam Çıkan:</strong> ${res.totalOutput} mL
            </div>
            <div class="alert alert-info" style="margin-top: 10px; font-size: 0.84rem;">
                💡 <strong>Klinik Öneri:</strong> ${res.advice}
            </div>
        `;
    }

    calcBtn.addEventListener('click', runFluidCalc);

    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            ['fluid-in-oral', 'fluid-in-iv', 'fluid-in-blood', 'fluid-in-other',
                'fluid-out-urine', 'fluid-out-drain', 'fluid-out-vomit', 'fluid-out-stool', 'fluid-out-other'].forEach(id => {
                    const el = document.getElementById(id);
                    if (el) el.value = '';
                });
            outputContainer.innerHTML = '';
        });
    }
}

/* ==========================================================================
   9. MAP Calculator Handler
   ========================================================================== */
function initMAPCalculator() {
    const sysInput = document.getElementById('map-sys');
    const diaInput = document.getElementById('map-dia');
    const calcBtn = document.getElementById('calc-map-btn');
    const outputContainer = document.getElementById('map-result-output');

    if (!calcBtn || !outputContainer) return;

    function runMAPCalc() {
        const sys = sysInput?.value;
        const dia = diaInput?.value;
        const res = window.calculateMAP(sys, dia);

        if (!res) {
            outputContainer.innerHTML = `<div class="alert alert-warning">Lütfen sistolik ve diastolik tansiyon değerlerini giriniz.</div>`;
            return;
        }

        outputContainer.innerHTML = `
            <div style="text-align: center; margin-top: 12px;">
                <div style="font-size: 0.85rem; color: var(--text-secondary);">Hesaplanan MAP Değeri</div>
                <div style="font-size: 2.2rem; font-weight: 800; color: var(--primary-dark);">${res.map} <span style="font-size: 1.1rem;">mmHg</span></div>
            </div>
            <div class="alert ${res.alertClass}" style="margin-top: 10px; font-size: 0.86rem;">
                ${res.status}
            </div>
        `;
    }

    calcBtn.addEventListener('click', runMAPCalc);
}

/* ==========================================================================
   10. Sample Patient Scenarios Preset Loader
   ========================================================================== */
function initSamplePatientLoader() {
    const sampleBtn = document.getElementById('fill-sample-patient-btn');
    if (!sampleBtn) return;

    const sampleCases = [
        {
            name: 'Ahmet Y. (Post-Op Cerrahi)',
            age: 52,
            gender: 'Erkek',
            diag: 'Post-Op Apandektomi (Gün 1)',
            room: 'Genel Cerrahi 304',
            vitals: { ates: 38.2, tansys: 135, tandia: 85, nabiz: 92, solunum: 20, spo2: 96, agri: 6 }
        },
        {
            name: 'Ayşe K. (KOAH / Solunum Yetmezliği)',
            age: 67,
            gender: 'Kadın',
            diag: 'KOAH Akut Alevlenme',
            room: 'Göğüs Hastalıkları 208',
            vitals: { ates: 37.1, tansys: 145, tandia: 90, nabiz: 104, solunum: 28, spo2: 89, agri: 2 }
        },
        {
            name: 'Mustafa T. (Diyabetik Ketoasidoz)',
            age: 45,
            gender: 'Erkek',
            diag: 'Tip 1 Diyabet + Dehidratasyon',
            room: 'Dahiliye Servis 112',
            vitals: { ates: 37.4, tansys: 92, tandia: 60, nabiz: 110, solunum: 24, spo2: 97, agri: 3 }
        },
        {
            name: 'Zeynep B. (Sezaryen Doğum)',
            age: 29,
            gender: 'Kadın',
            diag: 'Post-Op C-Section (Sezaryen 8. Saat)',
            room: 'Kadın Doğum 405',
            vitals: { ates: 36.8, tansys: 120, tandia: 78, nabiz: 80, solunum: 16, spo2: 99, agri: 5 }
        }
    ];

    sampleBtn.addEventListener('click', () => {
        const randomCase = sampleCases[Math.floor(Math.random() * sampleCases.length)];

        document.getElementById('patient-name-input').value = randomCase.name;
        document.getElementById('patient-age-input').value = randomCase.age;
        document.getElementById('patient-gender-select').value = randomCase.gender;
        document.getElementById('patient-diag-input').value = randomCase.diag;
        document.getElementById('patient-room-input').value = randomCase.room;

        document.getElementById('vital-ates-input').value = randomCase.vitals.ates;
        document.getElementById('vital-tansys-input').value = randomCase.vitals.tansys;
        document.getElementById('vital-tandia-input').value = randomCase.vitals.tandia;
        document.getElementById('vital-nabiz-input').value = randomCase.vitals.nabiz;
        document.getElementById('vital-solunum-input').value = randomCase.vitals.solunum;
        document.getElementById('vital-spo2-input').value = randomCase.vitals.spo2;
        document.getElementById('vital-agri-input').value = randomCase.vitals.agri;
        document.getElementById('agri-val-disp').textContent = randomCase.vitals.agri;

        document.querySelectorAll('.wong-face-btn').forEach(btn => {
            if (btn.getAttribute('data-score') === String(randomCase.vitals.agri)) btn.classList.add('active');
            else btn.classList.remove('active');
        });

        // Trigger input event to update builder draft
        const form = document.getElementById('patient-info-form');
        if (form) form.dispatchEvent(new Event('input'));

        if (window.showToast) window.showToast(`🎲 ${randomCase.name} vaka verileri forma yüklendi!`, 'success');
    });
}

/* ==========================================================================
   11. Contact & Feedback Modal Handler
   ========================================================================== */
function initContactModal() {
    const modal = document.getElementById('contact-modal');
    const openBtns = document.querySelectorAll('.trigger-contact-modal');
    const closeBtn = document.getElementById('close-contact-modal-btn');
    const cancelBtn = document.getElementById('cancel-contact-btn');
    const form = document.getElementById('contact-form');

    // Floating Contact Drawer toggle handlers
    const drawer = document.getElementById('contact-drawer');
    const drawerToggle = document.getElementById('contact-drawer-toggle');

    if (drawer && drawerToggle) {
        const toggleDrawer = (e) => {
            if (e) {
                e.preventDefault();
                e.stopPropagation();
            }
            drawer.classList.toggle('expanded');
        };

        drawerToggle.addEventListener('click', toggleDrawer);

        const handleOutsideClick = (e) => {
            if (drawer.classList.contains('expanded') && !drawer.contains(e.target)) {
                drawer.classList.remove('expanded');
            }
        };

        document.addEventListener('click', handleOutsideClick);
        document.addEventListener('touchstart', handleOutsideClick, { passive: true });
    }

    if (!modal) return;

    window.openContactModal = function () {
        if (drawer) drawer.classList.remove('expanded');
        modal.classList.add('active');
    };

    window.closeContactModal = function () {
        modal.classList.remove('active');
    };

    openBtns.forEach(btn => btn.addEventListener('click', (e) => {
        e.preventDefault();
        window.openContactModal();
    }));

    const directMailtoBtn = document.getElementById('direct-mailto-btn');
    if (directMailtoBtn) {
        directMailtoBtn.addEventListener('click', () => {
            const name = document.getElementById('contact-name-input')?.value.trim() || 'Kullanıcı';
            const email = document.getElementById('contact-email-input')?.value.trim() || '';
            const subject = document.getElementById('contact-subject-select')?.value || 'Geri Bildirim';
            const message = document.getElementById('contact-message-input')?.value.trim() || '';

            const targetEmail = 'burakctn05@gmail.com';
            const mailtoUrl = `mailto:${targetEmail}?subject=${encodeURIComponent('[Hemşirelik Rehberi] ' + subject + ' - ' + name)}&body=${encodeURIComponent('Gönderen: ' + name + ' (' + email + ')\n\n' + message)}`;
            window.location.href = mailtoUrl;

            if (form) form.reset();
            window.closeContactModal();
            if (window.showToast) {
                window.showToast('📲 E-posta uygulamanız açıldı, mesajınız taslak olarak hazırlandı.', 'info');
            }
        });
    }

    if (closeBtn) closeBtn.addEventListener('click', window.closeContactModal);
    if (cancelBtn) cancelBtn.addEventListener('click', window.closeContactModal);

    modal.addEventListener('click', (e) => {
        if (e.target === modal) window.closeContactModal();
    });

    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const submitBtn = document.getElementById('submit-contact-btn');
            const nameInput = document.getElementById('contact-name-input');
            const emailInput = document.getElementById('contact-email-input');
            const subjectSelect = document.getElementById('contact-subject-select');
            const messageInput = document.getElementById('contact-message-input');

            const name = nameInput?.value.trim() || 'Kullanıcı';
            const email = emailInput?.value.trim() || '';
            const subject = subjectSelect?.value || 'Geri Bildirim';
            const message = messageInput?.value.trim() || '';

            if (!email || !message) {
                if (window.showToast) window.showToast('⚠️ Lütfen tüm zorunlu alanları doldurun.', 'warning');
                return;
            }

            const targetEmail = 'burakctn05@gmail.com';

            // Direct Mail Client launcher (100% direct to burakctn05@gmail.com without any third party activation requirement)
            const mailtoUrl = `mailto:${targetEmail}?subject=${encodeURIComponent('[Hemşirelik Rehberi] ' + subject + ' - ' + name)}&body=${encodeURIComponent('Gönderen: ' + name + ' (' + email + ')\n\n' + message)}`;

            // Also attempt background ping to FormSubmit so FormSubmit re-sends activation email to burakctn05@gmail.com
            try {
                fetch(`https://formsubmit.co/ajax/${targetEmail}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                    body: JSON.stringify({ name: name, email: email, _subject: `[Hemşirelik Rehberi] ${subject} - ${name}`, message: message })
                }).catch(() => { });
            } catch (err) { }

            // Launch native mail app
            window.location.href = mailtoUrl;

            form.reset();
            window.closeContactModal();
            if (window.showToast) {
                window.showToast(`📩 E-posta uygulamanız açıldı! Mesajınız geliştiriciye iletilmek üzere hazırlandı.`, 'success');
            }
        });
    }
}

/* ==========================================================================
   12. Legal Notice & Copyright Modal Handler
   ========================================================================== */
function initLegalModal() {
    const modal = document.getElementById('legal-notice-modal');
    const openBtn = document.getElementById('open-legal-modal-btn');
    const closeBtn = document.getElementById('close-legal-modal-btn');
    const confirmBtn = document.getElementById('confirm-legal-modal-btn');

    if (!modal) return;

    window.openLegalModal = function () {
        modal.classList.add('active');
    };

    window.closeLegalModal = function () {
        modal.classList.remove('active');
    };

    if (openBtn) openBtn.addEventListener('click', (e) => {
        e.preventDefault();
        window.openLegalModal();
    });

    if (closeBtn) closeBtn.addEventListener('click', window.closeLegalModal);
    if (confirmBtn) confirmBtn.addEventListener('click', window.closeLegalModal);

    modal.addEventListener('click', (e) => {
        if (e.target === modal) window.closeLegalModal();
    });
}

/* ==========================================================================
   13. Secret Developer Admin Panel & Silent Visitor Counter
   ========================================================================== */
function initVisitorCounter() {
    try {
        // Daily visit tracking
        const today = new Date().toISOString().split('T')[0];
        const lastDate = localStorage.getItem('dev_last_visit_date');
        let todayVisits = parseInt(localStorage.getItem('dev_today_visits') || '0', 10);

        if (lastDate !== today) {
            todayVisits = 1;
            localStorage.setItem('dev_last_visit_date', today);
        } else {
            todayVisits += 1;
        }
        localStorage.setItem('dev_today_visits', todayVisits.toString());

        // Fetch & Increment overall count on CounterAPI silently
        fetch('https://api.counterapi.dev/v1/hemsirelik-bakim-rehberim-burakcetin/visits/up')
            .then(res => res.json())
            .then(data => {
                if (data && data.count) {
                    localStorage.setItem('dev_total_visits', data.count.toString());
                }
            })
            .catch(err => {
                console.log('Silent counter API offline:', err);
                let totalVisits = parseInt(localStorage.getItem('dev_total_visits') || '1', 10) + 1;
                localStorage.setItem('dev_total_visits', totalVisits.toString());
            });
    } catch (e) {
        console.warn('Visitor counter init error:', e);
    }
}

function initDevAdminModal() {
    const modal = document.getElementById('dev-admin-modal');
    const triggerBtn = document.getElementById('dev-brand-trigger');
    const closeBtn = document.getElementById('close-dev-admin-modal-btn');
    const confirmBtn = document.getElementById('confirm-dev-admin-modal-btn');

    if (!modal) return;

    window.openDevAdminModal = function () {
        // Fetch fresh stats before opening
        const totalVisitsEl = document.getElementById('dev-stat-total-visits');
        const todayVisitsEl = document.getElementById('dev-stat-today-visits');
        const plansCountEl = document.getElementById('dev-stat-plans-count');
        const deviceTypeEl = document.getElementById('dev-stat-device-type');

        const totalVisits = localStorage.getItem('dev_total_visits') || '1';
        const todayVisits = localStorage.getItem('dev_today_visits') || '1';

        let savedPlansCount = 0;
        try {
            const plans = JSON.parse(localStorage.getItem('nursing_care_plans') || '[]');
            savedPlansCount = Array.isArray(plans) ? plans.length : 0;
        } catch (e) { }

        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        const deviceText = isMobile ? '📱 Mobil (Telefon/Tablet)' : '💻 Masaüstü Bilgisayar';

        if (totalVisitsEl) totalVisitsEl.textContent = totalVisits;
        if (todayVisitsEl) todayVisitsEl.textContent = todayVisits;
        if (plansCountEl) plansCountEl.textContent = savedPlansCount.toString();
        if (deviceTypeEl) deviceTypeEl.textContent = deviceText;

        modal.classList.add('active');
    };

    window.closeDevAdminModal = function () {
        modal.classList.remove('active');
    };

    // 3 Fast Clicks Secret Gesture Listener
    let clickCount = 0;
    let clickTimer = null;
    window.triggerDevBrandClick = function (e) {
        if (e) e.preventDefault();
        if (window.getSelection) window.getSelection().removeAllRanges();

        clickCount++;
        clearTimeout(clickTimer);

        if (clickCount >= 3) {
            clickCount = 0;
            window.openDevAdminModal();
            if (window.showToast) window.showToast('👨‍⚕️ Geliştirici Yönetim Paneli Açıldı', 'info');
        } else {
            clickTimer = setTimeout(() => { clickCount = 0; }, 1500);
        }
    };
    if (triggerBtn) {
        triggerBtn.addEventListener('click', window.triggerDevBrandClick);
    }

    // Keyboard Shortcut (Ctrl + Shift + A)
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) {
            e.preventDefault();
            window.openDevAdminModal();
        }
    });

    if (closeBtn) closeBtn.addEventListener('click', window.closeDevAdminModal);
    if (confirmBtn) confirmBtn.addEventListener('click', window.closeDevAdminModal);

    modal.addEventListener('click', (e) => {
        if (e.target === modal) window.closeDevAdminModal();
    });
}

/* ==========================================================================
   Theme Toggle System (Hastane Gece Nöbeti / Gece Modu)
   ========================================================================== */
window.toggleThemeMode = function () {
    const isDark = document.body.classList.toggle('dark-theme');
    document.documentElement.classList.toggle('dark-theme', isDark);

    const themeBtn = document.getElementById('theme-toggle-btn');
    const mobileThemeBtn = document.getElementById('mobile-theme-toggle-btn');

    if (isDark) {
        localStorage.setItem('bakimrehberim_theme', 'dark');
        if (themeBtn) themeBtn.innerHTML = '☀️ Gündüz Modu';
        if (mobileThemeBtn) mobileThemeBtn.innerHTML = '<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>';
        if (window.showToast) window.showToast('🌙 Gece Modu (Karanlık Tema) Aktifleştirildi', 'info');
    } else {
        localStorage.setItem('bakimrehberim_theme', 'light');
        if (themeBtn) themeBtn.innerHTML = '🌙 Gece Modu';
        if (mobileThemeBtn) mobileThemeBtn.innerHTML = '<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';
        if (window.showToast) window.showToast('☀️ Gündüz Modu Aktifleştirildi', 'info');
    }
};

function initThemeToggle() {
    const currentTheme = localStorage.getItem('bakimrehberim_theme');
    const themeBtn = document.getElementById('theme-toggle-btn');
    const mobileThemeBtn = document.getElementById('mobile-theme-toggle-btn');

    if (currentTheme === 'dark') {
        document.body.classList.add('dark-theme');
        document.documentElement.classList.add('dark-theme');
        if (themeBtn) themeBtn.innerHTML = '☀️ Gündüz Modu';
        if (mobileThemeBtn) mobileThemeBtn.innerHTML = '<svg class="svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>';
    }

    const handleToggle = (e) => {
        if (e) {
            e.stopPropagation();
            e.preventDefault();
        }
        window.toggleThemeMode();
    };

    if (themeBtn) {
        themeBtn.addEventListener('click', handleToggle);
    }
    if (mobileThemeBtn) {
        mobileThemeBtn.addEventListener('click', handleToggle);
        mobileThemeBtn.addEventListener('touchend', handleToggle);
    }
}

/* ==========================================================================
   SEO Routing, Backward Compatibility & Deep-Linking System
   ========================================================================== */
function handleHashRoute() {
    const hash = window.location.hash;
    if (!hash) return;

    if (hash.startsWith('#tani-')) {
        const diagId = hash.replace('#tani-', '');
        if (typeof window.switchTab === 'function') window.switchTab('dictionary');
        if (typeof window.openDiagnosisModal === 'function') {
            setTimeout(() => window.openDiagnosisModal(diagId), 150);
        }
    } else if (hash.startsWith('#kategori-')) {
        const catId = hash.replace('#kategori-', '');
        if (typeof window.switchTab === 'function') window.switchTab('dictionary');
        if (typeof window.filterCategory === 'function') {
            setTimeout(() => window.filterCategory(catId), 150);
        }
    } else if (hash.startsWith('#hesaplayici-')) {
        const calcId = hash.replace('#hesaplayici-', '');
        const calcMap = {
            'gks': '/gks-hesaplama',
            'braden': '/braden-olcegi',
            'norton': '/norton-olcegi',
            'barthel': '/barthel-indeksi',
            'iv-damla': '/damla-hizi-hesaplama',
            'vki': '/vki-hesaplama',
            'sivi-hesabi': '/sivi-dengesi-hesaplama',
            'kan-gazlari': '/kan-gazi-analizi'
        };
        const targetPath = calcMap[calcId] || '/klinik-hesaplayicilar';
        try { history.replaceState({ tab: 'calculators' }, '', targetPath); } catch (e) { }
        if (typeof window.switchTab === 'function') window.switchTab('calculators', false);
    } else if (hash.startsWith('#sablon-')) {
        const templateId = hash.replace('#sablon-', '');
        try { history.replaceState({ tab: 'templates' }, '', '/klinik-vaka-bakim-planlari'); } catch (e) { }
        if (typeof window.switchTab === 'function') window.switchTab('templates', false);
        if (typeof window.useTemplate === 'function') {
            setTimeout(() => window.useTemplate(templateId), 150);
        }
    } else if (hash === '#tani-rehberi') {
        try { history.replaceState({ tab: 'dictionary' }, '', '/nanda-hemsirelik-tanilari'); } catch (e) { }
        if (typeof window.switchTab === 'function') window.switchTab('dictionary', false);
    } else if (hash === '#bakim-plani-olusturucu') {
        try { history.replaceState({ tab: 'builder' }, '', '/hemsirelik-bakim-plani-olustur'); } catch (e) { }
        if (typeof window.switchTab === 'function') window.switchTab('builder', false);
    } else if (hash === '#klinik-hesaplayicilar') {
        try { history.replaceState({ tab: 'calculators' }, '', '/klinik-hesaplayicilar'); } catch (e) { }
        if (typeof window.switchTab === 'function') window.switchTab('calculators', false);
    } else if (hash === '#hazir-sablonlar') {
        try { history.replaceState({ tab: 'templates' }, '', '/klinik-vaka-bakim-planlari'); } catch (e) { }
        if (typeof window.switchTab === 'function') window.switchTab('templates', false);
    } else if (hash === '#kayitli-planlar') {
        try { history.replaceState({ tab: 'saved' }, '', '/kayitli-bakim-planlari'); } catch (e) { }
        if (typeof window.switchTab === 'function') window.switchTab('saved', false);
    } else if (hash === '#sss') {
        try { history.replaceState({ tab: 'home' }, '', '/'); } catch (e) { }
        if (typeof window.switchTab === 'function') window.switchTab('home', false);
    }
}

function handleInitialAppRoute() {
    // 1. SPA Redirect Check (GitHub Pages 404.html Fallback)
    const redirectPath = sessionStorage.getItem('spa_redirect_path');
    if (redirectPath) {
        sessionStorage.removeItem('spa_redirect_path');
        try {
            const origin = window.location.origin || (window.location.protocol + '//' + window.location.host);
            const tempUrl = new URL(redirectPath, origin);
            const targetPath = tempUrl.pathname;
            const targetHash = tempUrl.hash;

            try { history.replaceState({ tab: 'redirect' }, '', targetPath + targetHash); } catch (e) { }

            const match = window.resolveRouteFromPath(targetPath);
            if (match && match.tab) {
                window.switchTab(match.tab, false);
                if (targetHash) handleHashRoute();
                return;
            }
        } catch (e) {
            console.warn('SPA redirect parsing error:', e);
        }
    }

    // 2. Legacy Hash Upgrade Check
    if (window.location.hash) {
        handleHashRoute();
        return;
    }

    // 3. Direct Path Match
    const currentPath = window.location.pathname;
    const match = window.resolveRouteFromPath(currentPath);
    if (match && match.tab && match.tab !== 'home') {
        window.switchTab(match.tab, false);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const legacyContactBtn = document.querySelector('.mobile-bottom-nav .trigger-contact-modal');
    if (legacyContactBtn) legacyContactBtn.remove();
    setTimeout(handleInitialAppRoute, 150);
});

/* ==========================================================================
   Mobile Accordion & Category Filter Helper Utilities
   ========================================================================== */

// 1. Accordion Global Event Delegation
document.addEventListener('click', function (e) {
    const trigger = e.target.closest('.accordion-trigger');
    if (trigger) {
        const panel = trigger.closest('.accordion-panel');
        if (panel) {
            panel.classList.toggle('open');
        }
    }
});

// 2. Calculator Category Filter Helper
window.filterCalculatorsCategory = function (category, btn) {
    const container = document.getElementById('tab-calculators');
    if (!container) return;

    // Update active button state
    const chips = container.querySelectorAll('.chip-btn');
    chips.forEach(c => c.classList.remove('active', 'chip-active'));
    if (btn) btn.classList.add('active', 'chip-active');

    // Filter calculator cards
    const cards = container.querySelectorAll('.card');
    cards.forEach(card => {
        if (category === 'all') {
            card.style.display = '';
            return;
        }

        const text = card.textContent.toLowerCase();
        let matches = false;

        if (category === 'noroloji' && (text.includes('glasgow') || text.includes('gks') || text.includes('nörolojik'))) matches = true;
        else if (category === 'basi-yarasi' && (text.includes('braden') || text.includes('norton') || text.includes('bası yarası'))) matches = true;
        else if (category === 'ilac-sivi' && (text.includes('damla') || text.includes('dozaj') || text.includes('pediatrik doz') || text.includes('infüzyon') || text.includes('iv sıvı') || text.includes('laboratuvar'))) matches = true;
        else if (category === 'dusme' && (text.includes('itaki') || text.includes('morse') || text.includes('düşme'))) matches = true;
        else if (category === 'vki' && (text.includes('vücut kitle') || text.includes('vki') || text.includes('bilanço') || text.includes('sıvı dengesi') || text.includes('persentil') || text.includes('apgar'))) matches = true;

        card.style.display = matches ? '' : 'none';
    });
};

// 3. Clinical Scales & Calculators Accordion Toggle Function
window.toggleCalcAccordion = function (headerEl) {
    if (!headerEl) return;
    const card = headerEl.closest('.calc-accordion-card');
    if (!card) return;

    const isOpen = card.classList.contains('open');

    // Close all other accordion cards in calculators tab (Classic single-accordion behavior)
    const allCards = document.querySelectorAll('.calc-accordion-card');
    allCards.forEach(c => {
        if (c !== card) {
            c.classList.remove('open');
        }
    });

    if (isOpen) {
        card.classList.remove('open');
    } else {
        card.classList.add('open');
        setTimeout(() => {
            card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 80);
    }
};

/* ==========================================================================
   4. Mobile Menu Bottom Sheet & Wizard Sticky Action Bar
   ========================================================================== */
window.toggleMobileMenuSheet = function (forceOpen) {
    const sheet = document.getElementById('mobile-menu-sheet');
    if (!sheet) return;
    const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : !sheet.classList.contains('active');

    if (shouldOpen) {
        // Update saved count badge in sheet
        const savedBadge = document.getElementById('sheet-saved-count-badge');
        if (savedBadge && window.storage && typeof window.storage.getSavedPlans === 'function') {
            const count = window.storage.getSavedPlans().length;
            savedBadge.textContent = count > 0 ? `${count} adet kayıtlı plan` : 'Cihazınızda saklanan planlar';
        }
        // Update theme label in sheet
        const themeLabel = document.getElementById('sheet-theme-label');
        if (themeLabel) {
            const isDark = document.body.classList.contains('dark-theme');
            themeLabel.textContent = isDark ? '🌙 Gece Nöbeti Açık (Değiştir)' : '☀️ Aydınlık Mod Açık (Değiştir)';
        }
        sheet.classList.add('active');
        document.body.classList.add('modal-open');
    } else {
        sheet.classList.remove('active');
        document.body.classList.remove('modal-open');
    }
};

window.updateWizardStickyBarUI = function () {
    const bar = document.getElementById('wizard-mobile-actions');
    if (!bar) return;

    if (typeof currentActiveTab !== 'undefined' && currentActiveTab === 'builder') {
        bar.style.display = 'flex';
        const numDisp = document.getElementById('wizard-sticky-step-num');
        const nextBtn = document.getElementById('wizard-sticky-next-btn');
        const backBtn = document.getElementById('wizard-sticky-back-btn');
        const wordBtn = document.getElementById('wizard-sticky-word-btn');

        const step = typeof currentStep !== 'undefined' ? currentStep : 1;
        if (numDisp) numDisp.textContent = step;

        if (backBtn) {
            backBtn.style.visibility = step === 1 ? 'hidden' : 'visible';
            backBtn.textContent = step === 2 ? '← Hasta' : (step === 3 ? '← Tanı' : (step === 4 ? '← Düzenle' : '← Geri'));
            backBtn.onclick = function () {
                if (step === 2) window.goToWizardStep(1);
                else if (step === 3) window.goToWizardStep(2);
                else if (step === 4) window.goToWizardStep(3);
                else if (typeof window.handleSmartAppBack === 'function') window.handleSmartAppBack();
            };
        }

        if (nextBtn) {
            if (step === 1) {
                nextBtn.innerHTML = '⚡ 10+ Plan Oluştur';
                nextBtn.style.background = 'linear-gradient(135deg, #10b981, #059669)';
                nextBtn.style.border = 'none';
                nextBtn.style.color = '#ffffff';
                if (wordBtn) wordBtn.style.display = 'none';
            } else if (step === 2) {
                nextBtn.innerHTML = 'NIC / NOC →';
                nextBtn.style.background = '';
                nextBtn.style.border = '';
                nextBtn.style.color = '';
                if (wordBtn) wordBtn.style.display = 'none';
            } else if (step === 3) {
                nextBtn.innerHTML = 'Önizleme & İndir →';
                nextBtn.style.background = 'linear-gradient(135deg, #0d9488, #059669)';
                nextBtn.style.border = 'none';
                nextBtn.style.color = '#ffffff';
                if (wordBtn) wordBtn.style.display = 'none';
            } else if (step === 4) {
                nextBtn.innerHTML = '📥 PDF İndir';
                nextBtn.style.background = 'linear-gradient(135deg, #ef4444, #dc2626)';
                nextBtn.style.border = 'none';
                nextBtn.style.color = '#ffffff';
                if (wordBtn) {
                    wordBtn.style.display = 'inline-flex';
                    wordBtn.innerHTML = '📝 Word İndir';
                }
            }
        }
    } else {
        bar.style.display = 'none';
    }
};

window.wizardStickyNextHandler = function () {
    const step = typeof currentStep !== 'undefined' ? currentStep : 1;
    if (step === 1) {
        if (typeof window.triggerAuto10PlansAndGoToStep === 'function') {
            window.triggerAuto10PlansAndGoToStep(4);
        } else if (typeof window.goToWizardStep === 'function') {
            window.goToWizardStep(4);
        }
    } else if (step === 2) {
        if (typeof window.goToWizardStep === 'function') window.goToWizardStep(3);
    } else if (step === 3) {
        if (typeof window.goToWizardStep === 'function') window.goToWizardStep(4);
    } else if (step === 4) {
        if (typeof window.exportCurrentPlanAsPDF === 'function') {
            window.exportCurrentPlanAsPDF();
        } else if (typeof window.exportPlanAsPDF === 'function') {
            window.exportPlanAsPDF();
        } else if (typeof window.printCarePlan === 'function') {
            window.printCarePlan();
        }
    }
};

/* ==========================================================================
   5. WhatsApp / Native Share & Ready-to-Enable GA4 / Clarity Analytics Hook
   ========================================================================== */
window.shareSiteOnWhatsApp = function () {
    const shareUrl = 'https://hemsirelikrehberi.com.tr/';
    const shareText = '🩺 Hemşirelik Rehberi: NANDA-I (2024-2026) bakım planı oluşturucu, 14 hazır vaka, 16 klinik ölçek (GKS, APGAR, Morse, Braden, Lab) ve ücretsiz PDF/Word çıktısı! 👉 ' + shareUrl;

    if (navigator.share && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
        navigator.share({
            title: 'Hemşirelik Rehberi - Bakım Planı & Klinik Asistan',
            text: shareText,
            url: shareUrl
        }).catch(() => {
            window.open('https://wa.me/?text=' + encodeURIComponent(shareText), '_blank', 'noopener');
        });
        return;
    }
    window.open('https://wa.me/?text=' + encodeURIComponent(shareText), '_blank', 'noopener');
};

window.SITE_ANALYTICS_CONFIG = {
    ga4MeasurementId: '', // Örn: 'G-XXXXXXXXXX' (Google Analytics 4 ölçüm kimliğinizi buraya yazabilirsiniz)
    clarityProjectId: '' // Örn: 'xxxxxxxxxx' (Microsoft Clarity proje kimliğinizi buraya yazabilirsiniz)
};

window.initSiteAnalytics = function () {
    const cfg = window.SITE_ANALYTICS_CONFIG || {};
    if (cfg.ga4MeasurementId && /^G-[A-Z0-9]+$/i.test(cfg.ga4MeasurementId)) {
        const gaScript = document.createElement('script');
        gaScript.async = true;
        gaScript.src = 'https://www.googletagmanager.com/gtag/js?id=' + cfg.ga4MeasurementId;
        document.head.appendChild(gaScript);
        window.dataLayer = window.dataLayer || [];
        window.gtag = function () { window.dataLayer.push(arguments); };
        window.gtag('js', new Date());
        window.gtag('config', cfg.ga4MeasurementId, { anonymize_ip: true });
    }
    if (cfg.clarityProjectId && /^[a-z0-9]+$/i.test(cfg.clarityProjectId)) {
        (function (c, l, a, r, i, t, y) {
            c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
            t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
            y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
        })(window, document, 'clarity', 'script', cfg.clarityProjectId);
    }
};
window.initSiteAnalytics();







