// =============================================================================
// STATİK YAYIN ADAPTÖRÜ - GitHub Pages Salt-Okunur Mod (assets/js/static_adapter.js)
// api/api.php çağrılarını ./data/*.json statik dosyalarına yönlendirir ve
// veritabanı yazma işlemlerini güvenli salt-okunur uyarıya çevirir.
// =============================================================================
(function () {
    const _origFetch = window.fetch.bind(window);
    const projBundleCache = {};

    function showReadOnlyToast(msg) {
        let el = document.getElementById('roToast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'roToast';
            el.style.cssText = 'position:fixed;top:60px;left:50%;transform:translateX(-50%);z-index:10050;background:#1e293b;color:#fff;padding:10px 18px;border-radius:8px;font-size:13px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,0.22);border-left:4px solid #f59e0b;transition:opacity 0.25s;';
            document.body.appendChild(el);
        }
        el.textContent = '🔒 ' + msg;
        el.style.opacity = '1';
        el.style.display = 'block';
        clearTimeout(el._timer);
        el._timer = setTimeout(() => {
            el.style.opacity = '0';
            setTimeout(() => { el.style.display = 'none'; }, 250);
        }, 3200);
    }

    function mockJsonResponse(obj) {
        return Promise.resolve(new Response(JSON.stringify(obj), {
            status: 200,
            headers: { 'Content-Type': 'application/json; charset=utf-8' }
        }));
    }

    function resolveStaticPath(urlStr) {
        const u = new URL(urlStr, window.location.href);
        const p = u.searchParams;
        const tur = p.get('tur') || '';

        if (tur === 'istasyon_listesi') return 'data/istasyon_listesi.json';
        if (tur === 'iklim_donem_getir') return 'data/iklim_donemleri.json';
        if (tur === 'limit_veri_getir') return 'data/limit_verileri.json';

        if (tur === 'harita') {
            const tablo = p.get('tablo') || '';
            if (tablo === 'toprak') return 'data/harita_toprak.json';
            if (tablo === 'istasyon_iklim_master_ozet') return 'data/harita_istasyon_iklim.json';
            if (tablo === 'uygunluk_birlesik_aycicegi_matris_puan') return 'data/harita_aycicegi.json';
            if (tablo === 'uygunluk_birlesik_bugday_matris_puan') return 'data/harita_bugday.json';
            if (tablo === 'verim_uygunluk_birlesik_aycicegi') return 'data/harita_verim_aycicegi.json';
            if (tablo === 'verim_uygunluk_birlesik_bugday') return 'data/harita_verim_bugday.json';
        }

        if (tur === 'matris_veri_getir') {
            const tablo = p.get('tablo') || '';
            if (tablo === 'ahp_ikili_matris_aycicegi') return 'data/matris_aycicegi.json';
            if (tablo === 'ahp_ikili_matris_bugday') return 'data/matris_bugday.json';
        }

        if (tur === 'verim_dogrulama_ozet') {
            const urun = p.get('urun') || 'bugday';
            return urun === 'aycicek' ? 'data/verim_dogrulama_aycicegi.json' : 'data/verim_dogrulama_bugday.json';
        }

        return null;
    }

    function getProjBundle(urun, senaryo) {
        const key = `${urun}_${senaryo}`;
        if (!projBundleCache[key]) {
            projBundleCache[key] = _origFetch(`data/projeksiyon/${key}.json?v=18`, { method: 'GET' })
                .then(res => {
                    if (!res.ok) throw new Error(`HTTP ${res.status}`);
                    return res.json();
                });
        }
        return projBundleCache[key];
    }

    const WRITE_ENDPOINTS = new Set([
        'matris_kaydet', 'limit_guncelle', 'limit_sil', 'limit_ekle',
        'iklim_donem_guncelle', 'iklim_donem_sil', 'iklim_donem_ekle',
        'istasyon_durum_guncelle', 'toprak_verim_durum_guncelle',
        'istasyon_yukle', 'toprak_yukle', 'iklim_yukle'
    ]);

    window.fetch = function (input, init) {
        const urlStr = (typeof input === 'string') ? input : (input && input.url ? input.url : '');
        if (urlStr.includes('api/api.php')) {
            const u = new URL(urlStr, window.location.href);
            const tur = u.searchParams.get('tur') || '';

            if (WRITE_ENDPOINTS.has(tur)) {
                showReadOnlyToast('Salt-okunur GitHub Pages yayınında veritabanı değişikliği kapalıdır.');
                return mockJsonResponse({
                    status: 'readonly',
                    message: 'Bu canlı vitrin salt-okunurdur; veritabanı değişiklikleri yalnızca yerel tam sürümde yapılabilir.'
                });
            }

            if (tur === 'harita_projeksiyon') {
                const tablo = u.searchParams.get('tablo') || '';
                const urun = tablo.includes('aycicegi') ? 'aycicegi' : 'bugday';
                const senaryo = u.searchParams.get('senaryo') || 'ssp585';
                const model = u.searchParams.get('model') || 'CNRM-ESM2-1';
                const donem = u.searchParams.get('gelecek_donem') || '2080-2099';
                return getProjBundle(urun, senaryo)
                    .then(bundle => {
                        const gj = bundle && bundle[`${model}_${donem}`];
                        if (!gj) return mockJsonResponse({ status: 'error', message: `Projeksiyon bulunamadı: ${model}_${donem}` });
                        return mockJsonResponse(gj);
                    })
                    .catch(err => mockJsonResponse({ status: 'error', message: err.message }));
            }

            const targetPath = resolveStaticPath(urlStr);
            if (targetPath) {
                return _origFetch(targetPath, { method: 'GET' });
            }

            return mockJsonResponse({ status: 'error', message: 'Bilinmeyen statik uç nokta: ' + tur });
        }
        return _origFetch(input, init);
    };

    // Salt-okunur modda istasyon/toprak onay kutusu değişikliklerini geri al
    document.addEventListener('change', function (e) {
        const el = e.target;
        if (!el || el.type !== 'checkbox') return;
        const tbody = el.closest('#istasyonListBody, #toprakListBody');
        if (tbody) {
            setTimeout(() => { el.checked = !el.checked; }, 10);
        }
    }, true);

    // Dashboard'tan URL parametresiyle doğrudan sekme/senaryo/model/dönem açma (Deep-Linking)
    window.addEventListener('load', function () {
        const params = new URLSearchParams(window.location.search);
        const tab = params.get('tab');
        if (!tab || typeof window.openTab !== 'function') return;

        setTimeout(() => {
            if (tab === 'projeksiyon') {
                const urunEl = document.getElementById('projUrunSelect');
                const senEl  = document.getElementById('projSenaryoSelect');
                const modEl  = document.getElementById('projModelSelect');
                const donEl  = document.getElementById('projDonemSelect');
                if (urunEl && params.get('urun')) urunEl.value = params.get('urun');
                if (senEl && params.get('senaryo')) senEl.value = params.get('senaryo');
                if (modEl && params.get('model')) modEl.value = params.get('model');
                if (donEl && params.get('donem')) donEl.value = params.get('donem');
                window.openTab('projeksiyon');
                if (typeof window.loadProjectionMap === 'function') {
                    window.loadProjectionMap();
                }
            } else if (tab === 'verim') {
                const vEl = document.getElementById('verimUrunSelect');
                if (vEl && params.get('urun')) vEl.value = params.get('urun');
                window.openTab('verim');
                if (typeof window.loadVerimDogrulama === 'function') {
                    window.loadVerimDogrulama();
                }
            } else if (['matris_aycicek', 'matris_bugday', 'iklim', 'toprak', 'istasyon'].includes(tab)) {
                window.openTab(tab);
            }
        }, 180);
    });
})();
