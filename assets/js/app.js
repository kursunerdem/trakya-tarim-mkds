// AHP DESTEKLİ HASSAS TARIMSAL ANALİZ - app.js
// =============================================================================

const SINIF_RENKLERI = Object.freeze({
    S1: '#1a9641',
    S2: '#a6d96a',
    S3: '#fdae61',
    N1: '#d7191c',
    N2: '#8B0000'
});

const UYGUNLUK_SINIFLARI = [
    { class: "S1", name: "Çok uygun (S1)", color: SINIF_RENKLERI.S1, min: 80 },
    { class: "S2", name: "Orta uygun (S2)", color: SINIF_RENKLERI.S2, min: 60 },
    { class: "S3", name: "Az uygun (S3)", color: SINIF_RENKLERI.S3, min: 40 },
    { class: "N1", name: "Uygun değil (N1)", color: SINIF_RENKLERI.N1, min: 20 },
    { class: "N2", name: "Hiç uygun değil (N2)", color: SINIF_RENKLERI.N2, min: 0 }
];

const AHP_SECENEKLER = [
    { val: 9,   label: "9 - Mutlak" },
    { val: 8,   label: "8 - Çok Güçlü/Mutlak" },
    { val: 7,   label: "7 - Çok Güçlü" },
    { val: 6,   label: "6 - Güçlü/Çok Güçlü" },
    { val: 5,   label: "5 - Güçlü" },
    { val: 4,   label: "4 - Orta/Güçlü" },
    { val: 3,   label: "3 - Orta" },
    { val: 2,   label: "2 - Eşit/Orta" },
    { val: 1,   label: "1 - Eşit" },
    { val: 1/2, label: "1/2 - Eşit/Orta (Ters)" },
    { val: 1/3, label: "1/3 - Orta (Ters)" },
    { val: 1/4, label: "1/4 - Orta/Güçlü (Ters)" },
    { val: 1/5, label: "1/5 - Güçlü (Ters)" },
    { val: 1/6, label: "1/6 - Güçlü/Çok Güçlü (Ters)" },
    { val: 1/7, label: "1/7 - Çok Güçlü (Ters)" },
    { val: 1/8, label: "1/8 - Çok Güçlü/Mutlak (Ters)" },
    { val: 1/9, label: "1/9 - Mutlak (Ters)" }
];

const SUTUN_ETIKETLERI = {
    // Buğday
    yvs_b: "Yağış - Vejetatif Dönem",       yfs_b: "Yağış - Çiçeklenme Dönemi",
    yrs_b: "Yağış - Olgunlaşma Dönemi",     ygc_b: "Yağış - Büyüme Dönemi",
    tvs_b: "Sıcaklık - Vejetatif Dönem",    tfs_b: "Sıcaklık - Çiçeklenme Dönemi",
    trs_b: "Sıcaklık - Olgunlaşma Dönemi",  tgc_b: "Sıcaklık - Büyüme Dönemi",
    nem_vs1: "Ort. Nispi Nem - Vejetatif",  nem_fs1: "Ort. Nispi Nem - Çiçeklenme",
    nem_rs1: "Ort. Nispi Nem - Olgunlaşma", nem_gc1: "Ort. Nispi Nem - Büyüme",
    ruzgar_vs1: "Ort. Rüzgar - Vejetatif", ruzgar_fs1: "Ort. Rüzgar - Çiçeklenme",
    ruzgar_rs1: "Ort. Rüzgar - Olgunlaşma",ruzgar_gc1: "Ort. Rüzgar - Büyüme",
    gunes_vs1: "Güneşlenme - Vejetatif",   gunes_fs1: "Güneşlenme - Çiçeklenme",
    gunes_rs1: "Güneşlenme - Olgunlaşma",  gunes_gc1: "Güneşlenme - Büyüme",
    buhar_vs1: "Buhar Basıncı - Vejetatif", buhar_fs1: "Buhar Basıncı - Çiçeklenme",
    buhar_rs1: "Buhar Basıncı - Olgunlaşma",buhar_gc1: "Buhar Basıncı - Büyüme",
    min_sicaklik_vs1: "Min Sıcaklık - Vejetatif", min_sicaklik_fs1: "Min Sıcaklık - Çiçeklenme",
    min_sicaklik_rs1: "Min Sıcaklık - Olgunlaşma",min_sicaklik_gc1: "Min Sıcaklık - Büyüme",
    // Ayçiçeği
    yvs_ac: "Yağış - Vejetatif Dönem",     yfs_ac: "Yağış - Çiçeklenme Dönemi",
    yrs_ac: "Yağış - Olgunlaşma Dönemi",   ygc_ac: "Yağış - Büyüme Dönemi",
    tvs_ac: "Sıcaklık - Vejetatif Dönem",  tfs_ac: "Sıcaklık - Çiçeklenme Dönemi",
    trs_ac: "Sıcaklık - Olgunlaşma Dönemi",tgc_ac: "Sıcaklık - Büyüme Dönemi",
    nem_vs_ac: "Ort. Nispi Nem - Vejetatif",nem_fs_ac: "Ort. Nispi Nem - Çiçeklenme",
    nem_rs_ac: "Ort. Nispi Nem - Olgunlaşma",nem_gc_ac: "Ort. Nispi Nem - Büyüme",
    ruzgar_vs_ac: "Ort. Rüzgar - Vejetatif",ruzgar_fs_ac: "Ort. Rüzgar - Çiçeklenme",
    ruzgar_rs_ac: "Ort. Rüzgar - Olgunlaşma",ruzgar_gc_ac: "Ort. Rüzgar - Büyüme",
    gunes_vs_ac: "Güneşlenme - Vejetatif", gunes_fs_ac: "Güneşlenme - Çiçeklenme",
    gunes_rs_ac: "Güneşlenme - Olgunlaşma",gunes_gc_ac: "Güneşlenme - Büyüme",
    buhar_vs_ac: "Buhar Basıncı - Vejetatif",buhar_fs_ac: "Buhar Basıncı - Çiçeklenme",
    buhar_rs_ac: "Buhar Basıncı - Olgunlaşma",buhar_gc_ac: "Buhar Basıncı - Büyüme",
    min_sicaklik_vs_ac: "Min Sıcaklık - Vejetatif",min_sicaklik_fs_ac: "Min Sıcaklık - Çiçeklenme",
    min_sicaklik_rs_ac: "Min Sıcaklık - Olgunlaşma",min_sicaklik_gc_ac: "Min Sıcaklık - Büyüme"
};

let rawClimateData = null;
let allClimatePeriods = [];
let matrixData = [];
let criteriaList = [];

// Modal functions
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
    }
}

// Close modal when clicking outside of it
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = "none";
    }
}

function openTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(tc => tc.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    
    const tabEl = document.getElementById('tab-' + tabName);
    const btnEl = document.getElementById('btn-' + tabName);
    if(tabEl) tabEl.classList.add('active');
    if(btnEl) btnEl.classList.add('active');
    
    if (tabName === 'istasyon') {
        aktifKatmanlariAyarla([layerIstasyon]);
        updateLegend('rakim');
    } else if (tabName === 'toprak') {
        aktifKatmanlariAyarla([layerToprak]);
        if (currentLegend) { map.removeControl(currentLegend); currentLegend = null; }
        loadToprakHarita();
    } else if (tabName === 'iklim') {
        aktifKatmanlariAyarla([layerIklimPoly, layerIklimPuan]);
        const iklimSel = document.getElementById('iklimColumn');
        if (iklimSel && iklimSel.options.length > 0) {
            updateClimateMap();
        } else {
            updateClimateOptions();
        }
    } else if (tabName === 'projeksiyon') {
        aktifKatmanlariAyarla([layerProjPoly, layerProjPt]);
        loadProjectionMap();
    } else if (tabName === 'matris_aycicek') {
        aktifKatmanlariAyarla([layerMatrisPolyAycicek, layerMatrisPtAycicek]);
        changeThematic('aycicek');
    } else if (tabName === 'matris_bugday') {
        aktifKatmanlariAyarla([layerMatrisPolyBugday, layerMatrisPtBugday]);
        changeThematic('bugday');
    } else if (tabName === 'verim') {
        aktifKatmanlariAyarla([layerVerimAycicek, layerVerimBugday]);
        loadVerimHaritasi();
    } else if (tabName === 'ayarlar') {
        if (currentLegend) { map.removeControl(currentLegend); currentLegend = null; }
    }
}

function getColorByClass(cls) {
    const s = UYGUNLUK_SINIFLARI.find(x => x.class === cls);
    return s ? s.color : '#999';
}

function getColorByScore(score) {
    if (score >= 80) return SINIF_RENKLERI.S1;
    if (score >= 60) return SINIF_RENKLERI.S2;
    if (score >= 40) return SINIF_RENKLERI.S3;
    if (score >= 20) return SINIF_RENKLERI.N1;
    return SINIF_RENKLERI.N2;
}

function getColorForClimate(val, min, max) {
    if (min >= max) return '#3498db'; // Default if no variation
    const ratio = (val - min) / (max - min);
    if (ratio <= 0.2) return '#2c7bb6'; // Dark Blue
    if (ratio <= 0.4) return '#abd9e9'; // Light Blue
    if (ratio <= 0.6) return '#ffffbf'; // Yellow
    if (ratio <= 0.8) return '#fdae61'; // Orange
    return '#d7191c'; // Red
}

function changeThematic(urun) {
    if (urun === 'aycicek' && layerMatrisPolyAycicek) {
        haritaGetir('uygunluk_birlesik_aycicegi_matris_puan', layerMatrisPtAycicek, layerMatrisPolyAycicek, '#e67e22');
    } else if (urun === 'bugday' && layerMatrisPolyBugday) {
        haritaGetir('uygunluk_birlesik_bugday_matris_puan', layerMatrisPtBugday, layerMatrisPolyBugday, '#9b59b6');
    } else if (urun === 'projeksiyon') {
        loadProjectionMap();
    }
}

let currentLegend = null;

function updateLegend(thematicProp) {
    if (currentLegend) {
        map.removeControl(currentLegend);
    }
    currentLegend = L.control({ position: 'topright' });
    currentLegend.onAdd = function () {
        const div = L.DomUtil.create('div', 'info legend');
        div.style.backgroundColor = 'white';
        div.style.padding = '10px';
        div.style.borderRadius = '5px';
        div.style.boxShadow = '0 0 15px rgba(0,0,0,0.2)';
        div.style.lineHeight = '24px';
        div.style.color = '#555';
        
        let html = `<strong>${thematicProp === 'puan' ? 'Nihai Puan' : (thematicProp === 'rakim' ? 'Rakım (m)' : 'Uygunluk Sınıfı')}</strong><br>`;
        
        if (thematicProp === 'puan') {
            const grades = [0, 20, 40, 60, 80];
            const labels = ['N2 (0-20)', 'N1 (20-40)', 'S3 (40-60)', 'S2 (60-80)', 'S1 (80-100)'];
            const colors = [SINIF_RENKLERI.N2, SINIF_RENKLERI.N1, SINIF_RENKLERI.S3, SINIF_RENKLERI.S2, SINIF_RENKLERI.S1];
            for (let i = 0; i < grades.length; i++) {
                html += `<i style="background:${colors[i]}; width: 18px; height: 18px; float: left; margin-right: 8px; opacity: 0.9;"></i> ${labels[i]}<br>`;
            }
        } else if (thematicProp === 'rakim') {
            const labels = ['0 - 100m', '100 - 250m', '250 - 500m', '500 - 1000m', '1000m+'];
            const colors = ['#27ae60', '#f1c40f', '#e67e22', '#d35400', '#c0392b'];
            for (let i = 0; i < labels.length; i++) {
                html += `<i style="background:${colors[i]}; width: 18px; height: 18px; float: left; margin-right: 8px; opacity: 0.9;"></i> ${labels[i]}<br>`;
            }
        } else {
            for (let i = 0; i < UYGUNLUK_SINIFLARI.length; i++) {
                html += `<i style="background:${UYGUNLUK_SINIFLARI[i].color}; width: 18px; height: 18px; float: left; margin-right: 8px; opacity: 0.9;"></i> ${UYGUNLUK_SINIFLARI[i].name}<br>`;
            }
        }
        div.innerHTML = html;
        return div;
    };
    currentLegend.addTo(map);
}

function haritaGetir(tablo, targetLayer, polyLayer, defaultColor) {
    targetLayer.clearLayers();
    if(polyLayer) polyLayer.clearLayers();

    const urunStr = tablo.includes('aycicegi') ? 'aycicek' : 'bugday';
    let thematicProp = 'puan';
    if (!tablo.includes('verim')) {
        thematicProp = document.getElementById('thematicSelect_' + urunStr) ? document.getElementById('thematicSelect_' + urunStr).value : 'puan';
    }

    function getFeatureColor(f) {
        if (tablo === 'istasyon_iklim_master_ozet') {
            let r = f.properties.rakim || 0;
            if(r < 100) return '#27ae60';
            if(r < 250) return '#f1c40f';
            if(r < 500) return '#e67e22';
            if(r < 1000) return '#d35400';
            return '#c0392b';
        }
        const val = f.properties[thematicProp];
        if (thematicProp === 'puan') {
            let genelSinif = f.properties['Genel Uygunluk Sınıfı'] || f.properties['Sınıf'] || '-';
            return getColorByClass(genelSinif);
        } else {
            return getColorByClass(val);
        }
    }

    fetch(`api/api.php?tur=harita&tablo=${tablo}`)
    .then(res => res.json())
    .then(data => {
        if (!data || data.error) {
            console.error('Harita veri hatası:', data?.error);
            return;
        }
        
        window.currentActiveGeoJSON = data;
        window.currentActiveTablo = tablo;

        L.geoJSON(data, {
            pointToLayer(f, latlng) {
                if (tablo === 'istasyon_iklim_master_ozet') {
                    return L.circleMarker(latlng, { radius: 6, fillColor: 'black', color: "#fff", weight: 2, fillOpacity: 1 });
                }
                return L.circleMarker(latlng, { radius: 4, fillColor: getFeatureColor(f), color: "#fff", weight: 1, fillOpacity: 1 });
            },
            onEachFeature(f, layer) {
                let props = f.properties;
                let popupHtml = `<div class="popup-container">`;
                
                if (tablo === 'istasyon_iklim_master_ozet') {
                    popupHtml += `<h4>İstasyon: ${props['istasyon_adi'] || ''}</h4>`;
                    popupHtml += `<div><b>ID:</b> ${props['id']}</div>`;
                    popupHtml += `<div><b>Rakım:</b> ${props['rakim']} m</div>`;
                } else {
                    if (thematicProp === 'puan') {
                        let genelSinif = props['Genel Uygunluk Sınıfı'] || props['Sınıf'] || '-';
                        let classBadge = getColorByClass(genelSinif);
                        
                        let formatNum = (val) => (!isNaN(parseFloat(val)) && isFinite(val) && val.toString().includes('.')) ? parseFloat(val).toFixed(2) : val;

                        popupHtml += `<div class="popup-header" style="margin-bottom: 8px;"><b>Nihai Puan: ${formatNum(props['puan'])}</b> <span style="background:${classBadge}; color: white; padding: 2px 6px; border-radius: 4px; font-size: 11px;">${genelSinif}</span></div>`;
                        popupHtml += `<table class="popup-table" style="width: 100%; font-size: 11px; border-collapse: collapse;">`;
                        popupHtml += `<tr style="background: #eee;"><th style="padding: 6px; font-size: 11px;">Kriter</th><th style="padding: 6px; font-size: 11px;">Değer</th><th style="padding: 6px; font-size: 11px;">Sınıf</th></tr>`;
                        for (let key in props) {
                            if (key.includes('Sınıfı')) {
                                let valKey = key.replace(' Sınıfı', ' Değeri');
                                let val = props[valKey] ?? props[key.replace(' Sınıfı', '')] ?? '-';
                                val = formatNum(val);
                                let sinif = props[key];
                                let color = getColorByClass(sinif);
                                popupHtml += `<tr><td style="border-bottom: 1px solid #ddd; padding: 3px;">${key}</td><td style="border-bottom: 1px solid #ddd; padding: 3px;">${val}</td><td style="border-bottom: 1px solid #ddd; padding: 3px;"><span style="background:${color}; color: white; padding: 2px 4px; border-radius: 3px;">${sinif}</span></td></tr>`;
                            }
                        }
                        popupHtml += `</table>`;
                        
                        let urunVerimStr = tablo.includes('aycicegi') ? 'aycicegi_verim' : 'bugday_verim';
                        let gercekVerimVal = props[urunVerimStr] ?? props['verim_degeri'] ?? props['gercek_verim'];
                        let gercekVerimSinif = props['gercek_verim_sinifi'] || null;
                        if (gercekVerimVal !== undefined && gercekVerimVal !== null && gercekVerimVal !== '') {
                            let verimBadge = gercekVerimSinif
                                ? ` <span style="background:${getColorByClass(gercekVerimSinif)}; color: white; padding: 2px 5px; border-radius: 3px; font-size: 11px;">${gercekVerimSinif}</span>`
                                : '';
                            popupHtml += `<div class="verim-block" style="margin-top: 10px; background: #e8f4f8; padding: 8px; border-radius: 4px; border-left: 3px solid #3498db;"><b>Gerçek Verim:</b> ${formatNum(gercekVerimVal)} kg/da${verimBadge}</div>`;
                        } else if (tablo.includes('verim')) {
                            popupHtml += `<div class="verim-block" style="margin-top: 10px; background: #f8f9fa; padding: 8px; border-radius: 4px; border-left: 3px solid #95a5a6; color: #666; font-size: 11px;"><b>Gerçek Verim:</b> 5 km yakınında parsel verisi bulunmuyor</div>`;
                        }
                    } else {
                        let formatNum = (val) => (!isNaN(parseFloat(val)) && isFinite(val) && val.toString().includes('.')) ? parseFloat(val).toFixed(2) : val;
                        let valKey = thematicProp.replace(' Sınıfı', ' Değeri');
                        let val = props[valKey] ?? props[thematicProp.replace(' Sınıfı', '')] ?? '-';
                        val = formatNum(val);
                        let sinif = props[thematicProp] || '-';
                        let color = getColorByClass(sinif);
                        popupHtml += `<div class="focus-card" style="background: #f9f9f9; padding: 10px; border-radius: 5px; border-left: 4px solid ${color};">`;
                        popupHtml += `📌 <b>${thematicProp}</b><br>`;
                        popupHtml += `<div style="margin-top: 5px; font-size: 12px;">Değer: <b>${val}</b></div>`;
                        popupHtml += `<div style="margin-top: 5px; font-size: 12px;">Sınıf: <span style="background:${color}; color: white; padding: 2px 5px; border-radius: 3px;">${sinif}</span></div>`;
                        popupHtml += `</div>`;
                    }
                }
                popupHtml += `</div>`;
                layer.bindPopup(popupHtml, { maxWidth: 350 });
            }
        }).addTo(targetLayer);

        if (!window._initialMapBoundsFitted && data.features && data.features.length > 0) {
            const b = targetLayer.getBounds ? targetLayer.getBounds() : L.geoJSON(data).getBounds();
            if (b && b.isValid()) {
                map.fitBounds(b, { padding: [24, 24], maxZoom: 11 });
                window._initialMapBoundsFitted = true;
            }
        }
        
        updateLegend(thematicProp);
        
        // Poligon cizimleri icin
        if (tablo === 'uygunluk_birlesik_aycicegi_matris_puan') {
            enterpolasyonYap(data, polyLayer, 'aycicek', thematicProp === 'puan' ? 'puan' : thematicProp);
        } else if (tablo === 'uygunluk_birlesik_bugday_matris_puan') {
            enterpolasyonYap(data, polyLayer, 'bugday', thematicProp === 'puan' ? 'puan' : thematicProp);
        }
    })
    .catch(err => console.error('Harita API hatası:', err));
}
/**
 * İzobant aralık etiketini ("-2.5-0.0" gibi negatif sayılar dahil) güvenle [low, high] olarak ayrıştırır.
 */
function parseIsobandRange(rangeStr) {
    if (typeof rangeStr === 'number' && !isNaN(rangeStr)) {
        return [rangeStr, rangeStr];
    }
    const str = String(rangeStr ?? '').trim();
    const match = str.match(/^(-?\d+(?:\.\d+)?)\s*-\s*(-?\d+(?:\.\d+)?)$/);
    if (match) {
        return [parseFloat(match[1]), parseFloat(match[2])];
    }
    const num = parseFloat(str);
    return !isNaN(num) ? [num, num] : null;
}

/**
 * Turf.js (@turf/isobands) içindeki iki kritik topoloji hatasını düzeltir:
 * 1) Grid dış sınırının tamamı tek bir izobant aralığına [low, high) düştüğünde ve içeride
 *    kapalı adacıklar/delikler (c.length > 0) bulunduğunda @turf/isobands dış çerçeve halkasını
 *    (outerRing) eklemeyi atlamakta, tüm arka plan bandını silip iç delikleri dış poligon sanmaktadır.
 * 2) @turf/isobands halkaları coğrafi koordinata çevirmeden önce ham grid indisleri [col, row]
 *    üzerinde küresel turf.area() ile sıraladığı için >90 satırlı gridlerde (Kuzey Kutbu >90° enlem taşması)
 *    halka sıralaması bozulmakta ve iç delikler dış poligonların içine yerleştirilememektedir.
 */
function fixIsobandTopology(isobandlar, grid, zProp = '_interpVal') {
    if (!isobandlar?.features || !grid?.features || grid.features.length === 0) return isobandlar;

    const gridBbox = turf.bbox(grid);
    const [minX, minY, maxX, maxY] = gridBbox;
    const outerRing = [[minX, minY], [maxX, minY], [maxX, maxY], [minX, maxY], [minX, minY]];
    const eps = 1e-6;

    // Sol-alt köşe grid noktasının değerini bul (turf.isobands içindeki t[0][0] karşılığı)
    let cornerVal = grid.features[0].properties[zProp];
    for (const gf of grid.features) {
        const [gx, gy] = gf.geometry.coordinates;
        if (Math.abs(gx - minX) < eps && Math.abs(gy - minY) < eps) {
            cornerVal = gf.properties[zProp];
            break;
        }
    }

    const touchesBoundary = (ring) => {
        for (let i = 0; i < ring.length; i++) {
            const pt = ring[i];
            if (Math.abs(pt[0] - minX) < eps || Math.abs(pt[0] - maxX) < eps ||
                Math.abs(pt[1] - minY) < eps || Math.abs(pt[1] - maxY) < eps) {
                return true;
            }
        }
        return false;
    };

    const ringContainsRing = (outerPoly, innerRing) => {
        for (let i = 0; i < innerRing.length; i++) {
            if (!turf.booleanPointInPolygon(innerRing[i], outerPoly)) return false;
        }
        return true;
    };

    isobandlar.features.forEach(feature => {
        const coords = feature.geometry?.coordinates;
        if (!coords || coords.length === 0) return;

        const parsedRange = parseIsobandRange(feature.properties[zProp]);
        if (!parsedRange) return;
        const [low, high] = parsedRange;

        const allRings = [];
        let anyTouches = false;
        for (let p = 0; p < coords.length; p++) {
            const poly = coords[p];
            for (let r = 0; r < poly.length; r++) {
                const ring = poly[r];
                if (ring && ring.length >= 4) {
                    allRings.push(ring);
                    if (!anyTouches && touchesBoundary(ring)) {
                        anyTouches = true;
                    }
                }
            }
        }

        // Hiçbir kontur dış sınıra değmiyorsa ve köşe değeri [low, high) içindeyse eksik dış çerçeveyi ekle
        if (!anyTouches && cornerVal >= low && cornerVal < high) {
            allRings.push(outerRing);
        }

        // Tüm halkaları gerçek coğrafi alanlarına göre büyükten küçüğe sırala ve dış/delik hiyerarşisini kur
        const entries = allRings
            .map(r => {
                const poly = turf.polygon([r]);
                return { ring: r, poly, area: turf.area(poly), grouped: false };
            })
            .filter(e => e.area > 1)
            .sort((a, b) => b.area - a.area);

        const groupedPolys = [];
        for (let r = 0; r < entries.length; r++) {
            if (entries[r].grouped) continue;
            const group = [entries[r].ring];
            entries[r].grouped = true;
            const outerPoly = entries[r].poly;

            for (let s = r + 1; s < entries.length; s++) {
                if (entries[s].grouped) continue;
                if (ringContainsRing(outerPoly, entries[s].ring)) {
                    let insideHole = false;
                    for (let u = 1; u < group.length; u++) {
                        if (ringContainsRing(turf.polygon([group[u]]), entries[s].ring)) {
                            insideHole = true;
                            break;
                        }
                    }
                    if (!insideHole) {
                        group.push(entries[s].ring);
                        entries[s].grouped = true;
                    }
                }
            }
            groupedPolys.push(group);
        }

        feature.geometry.coordinates = groupedPolys;
    });

    return isobandlar;
}

let _kirpmaSinirCache = null;
let _kirpmaSinirPromise = null;

function getKirpmaSinir() {
    if (_kirpmaSinirCache) return Promise.resolve(_kirpmaSinirCache);
    if (!_kirpmaSinirPromise) {
        _kirpmaSinirPromise = fetch('assets/data/kirpma_sinir.geojson')
            .then(res => {
                if (!res.ok) throw new Error('kirpma_sinir.geojson HTTP ' + res.status);
                return res.json();
            })
            .then(fc => {
                const feat = (fc && fc.features && fc.features.length > 0) ? fc.features[0] : null;
                _kirpmaSinirCache = feat;
                return feat;
            })
            .catch(err => {
                console.warn('Kara kırpma sınırı yüklenemedi, kırpmasız çiziliyor:', err);
                return null;
            });
    }
    return _kirpmaSinirPromise;
}

function clipIsobandsToBoundary(isobandlar, sinirFeature) {
    if (!sinirFeature || !isobandlar?.features?.length) return isobandlar;
    const clippedFeatures = [];
    for (const feature of isobandlar.features) {
        try {
            const clipped = turf.intersect(turf.featureCollection([feature, sinirFeature]));
            if (clipped && clipped.geometry) {
                clipped.properties = { ...feature.properties };
                clippedFeatures.push(clipped);
            }
        } catch (err) {
            console.warn('Poligon kırpma hatası, atlandı:', err);
        }
    }
    return { type: 'FeatureCollection', features: clippedFeatures };
}

function enterpolasyonYap(geoJsonData, targetLayer, urunForChart, thematicProp = 'puan') {
    if (targetLayer._interpTimer) {
        clearTimeout(targetLayer._interpTimer);
        targetLayer._interpTimer = null;
    }
    targetLayer._interpReqId = (targetLayer._interpReqId || 0) + 1;
    const reqId = targetLayer._interpReqId;
    targetLayer.clearLayers();
    if (!geoJsonData?.features || geoJsonData.features.length < 3) return;

    // Alt kriterlerde sınıfları (S1..N2), Nihai Uygunlukta ('puan') ise doğrudan sürekli puanı (0-100) enterpole ediyoruz
    const classToNum = { 'S1': 100, 'S2': 75, 'S3': 50, 'N1': 25, 'N2': 0 };

    const temizFeatures = geoJsonData.features
        .map(f => {
            let interpVal;
            const val = f.properties[thematicProp];
            if (thematicProp === 'puan') {
                const rawPuan = parseFloat(String(f.properties.puan ?? '').replace(',', '.'));
                if (!isNaN(rawPuan)) {
                    interpVal = rawPuan;
                } else {
                    const genelSinif = f.properties['Genel Uygunluk Sınıfı'] || f.properties['Sınıf'];
                    interpVal = classToNum[genelSinif] ?? NaN;
                }
            } else if (typeof val === 'string' && classToNum[val.trim()] !== undefined) {
                interpVal = classToNum[val.trim()];
            } else {
                interpVal = parseFloat(String(val).replace(',', '.'));
            }
            return { ...f, properties: { ...f.properties, _interpVal: interpVal } };
        })
        .filter(f => !isNaN(f.properties._interpVal));

    if (temizFeatures.length < 3) return;

    const temizGeoJson = { type: "FeatureCollection", features: temizFeatures };
    const bbox = turf.bbox(temizGeoJson);
    const aralar = [];
    for (let i = 0; i <= 100; i += 5) aralar.push(i);
    aralar.push(101); // 100 değerini garantiye almak için

    targetLayer._interpTimer = setTimeout(() => {
        targetLayer._interpTimer = null;
        try {
            const grid = turf.interpolate(temizGeoJson, 2, { gridType: 'point', property: '_interpVal', units: 'kilometers', weight: 2, bbox });
            let isobandlar = fixIsobandTopology(turf.isobands(grid, aralar, { zProperty: '_interpVal' }), grid, '_interpVal');

            // Her poligona orta değer ata
            isobandlar.features.forEach(feature => {
                const aralikStr = feature.properties._interpVal;
                const parsed = parseIsobandRange(aralikStr);
                const midVal = parsed ? (parsed[0] + parsed[1]) / 2 : 0;
                feature.properties.midVal     = midVal;
                feature.properties.rangeLabel = aralikStr;
            });

            getKirpmaSinir().then(sinirFeature => {
                if (targetLayer._interpReqId !== reqId) return;
                targetLayer.clearLayers();

                const clippedIsobands = clipIsobandsToBoundary(isobandlar, sinirFeature);

                if (urunForChart && thematicProp === 'puan' && typeof calculateAreaAndChart === 'function') { calculateAreaAndChart(clippedIsobands, urunForChart); }

                const geoLayer = L.geoJSON(clippedIsobands, {
                    style: feature => ({
                        fillColor: getColorByScore(feature.properties.midVal),
                        weight: 0.5, opacity: 1, color: 'white', fillOpacity: 0.6
                    }),
                    onEachFeature: (feature, layer) => {
                        const bg = getColorByScore(feature.properties.midVal);
                        layer.bindPopup(`<div style="font-family: 'Inter', sans-serif; text-align:center; min-width: 150px;">
                            <div style="background: ${bg}; color: white; padding: 8px; border-radius: 6px 6px 0 0; font-weight: bold; font-size: 14px;">Alan Sınıfı</div>
                            <div style="padding: 10px; border: 1px solid #ddd; border-top: none; border-radius: 0 0 6px 6px; background: white;">
                                <div style="font-size: 12px; color: #555;">Aralık (${thematicProp === 'Genel Uygunluk Sınıfı' ? 'Puan' : thematicProp})</div>
                                <div style="font-size: 18px; font-weight: bold; color: #333; margin: 4px 0;">${feature.properties.rangeLabel}</div>
                                <div style="font-size: 11px; color: #888;">Ortalama Puan: ${feature.properties.midVal.toFixed(1)}</div>
                                <hr style="border: 0; border-top: 1px solid #eee; margin: 8px 0;" />
                                <div style="font-size: 11px; color: #16a085; font-style: italic;">Detaylı kriterleri görmek için lütfen haritadaki noktalara tıklayın.</div>
                            </div>
                        </div>`);
                    }
                });
                geoLayer.eachLayer(l => l.addTo(targetLayer));
            });

        } catch (err) {
            console.error("Enterpolasyon hatası:", err);
        }
    }, 50);
}

/** İklim verisi için jenerik enterpolasyon */
function enterpolasyonYapGeneric(geoJsonData, targetLayer, propName, min, max) {
    if (targetLayer._interpTimer) {
        clearTimeout(targetLayer._interpTimer);
        targetLayer._interpTimer = null;
    }
    targetLayer.clearLayers();
    if (!geoJsonData?.features || geoJsonData.features.length < 3) return;

    const temizFeatures = geoJsonData.features
        .map(f => ({ ...f, properties: { ...f.properties, [propName]: parseFloat(f.properties[propName]) } }))
        .filter(f => !isNaN(f.properties[propName]));

    if (temizFeatures.length < 3) return;

    const temizGeoJson = { type: "FeatureCollection", features: temizFeatures };
    const bbox = turf.bbox(temizGeoJson);
    const rawStep = (max - min) / 10;
    const step = rawStep > 0 ? rawStep : 1;
    const aralar = Array.from({ length: 11 }, (_, i) => min + i * step);
    aralar.push((max > min ? max : min + 10) + Math.max(step * 0.1, 0.01));

    targetLayer._interpTimer = setTimeout(() => {
        targetLayer._interpTimer = null;
        try {
            const grid = turf.interpolate(temizGeoJson, 5, { gridType: 'point', property: propName, units: 'kilometers', weight: 2, bbox });
            const isobandlar = fixIsobandTopology(turf.isobands(grid, aralar, { zProperty: propName }), grid, propName);

            const geoLayer = L.geoJSON(isobandlar, {
                style(feature) {
                    const parsed = parseIsobandRange(feature.properties[propName]);
                    const val = parsed ? (parsed[0] + parsed[1]) / 2 : 0;
                    return { fillColor: getColorForClimate(val, min, max), weight: 0.5, opacity: 1, color: 'white', fillOpacity: 0.6 };
                },
                onEachFeature(feature, layer) {
                    const etiket = SUTUN_ETIKETLERI[propName] || propName;
                    layer.bindPopup(`<div style="text-align:center"><b>${etiket}</b><br>Değer Aralığı: ${feature.properties[propName]}</div>`);
                }
            });
            geoLayer.eachLayer(l => l.addTo(targetLayer));

        } catch (err) {
            console.error("İklim enterpolasyon hatası:", err);
        }
    }, 50);
}


// =============================================================================
// BÖLÜM 7: FAO ALAN GRAFİĞİ
// =============================================================================



// =============================================================================
// BÖLÜM 8: AHP FONKSİYONLARI
// =============================================================================






// =============================================================================
// BÖLÜM 9: MATRİS FONKSİYONLARI
// =============================================================================

/** Gruba ait matris düğmelerini yükler */
async function loadMatrixGroups(urun) {
    const tablo     = urun === 'aycicek' ? 'ahp_ikili_matris_aycicegi' : 'ahp_ikili_matris_bugday';
    const container = document.getElementById(urun === 'aycicek' ? 'btnContainer_aycicek' : 'btnContainer_bugday');

    try {
        const response = await fetch(`api/api.php?tur=matris_veri_getir&tablo=${tablo}`);
        const data     = await response.json();
        const gruplar  = [...new Set(data.map(item => item.grup_adi))];

        container.innerHTML = '';
        gruplar.forEach(g => {
            const btn = document.createElement('button');
            btn.className  = 'btn-matrix';
            btn.innerText  = '📊 ' + g;
            btn.onclick    = () => openMatrixModal(urun, g);
            container.appendChild(btn);
        });
    } catch (err) {
        console.error('Matris grupları yüklenemedi:', err);
    }
}

/** Seçilen grubun matrisini modal'da açar */
async function openMatrixModal(urun, grup) {
    currentProduct = urun;
    currentGroup   = grup;
    document.getElementById('modalTitle').innerText = `${urun === 'aycicek' ? '🌻' : '🌾'} ${grup}`;

    const tablo = urun === 'aycicek' ? 'ahp_ikili_matris_aycicegi' : 'ahp_ikili_matris_bugday';
    showLoader();

    try {
        const response = await fetch(`api/api.php?tur=matris_veri_getir&tablo=${tablo}`);
        const data     = await response.json();

        matrixData   = data.filter(d => d.grup_adi === grup);
        const kriterSet = new Set();
        matrixData.forEach(d => { kriterSet.add(d.kriter_1); kriterSet.add(d.kriter_2); });
        criteriaList = Array.from(kriterSet).sort();

        renderMatrixTable();
        document.getElementById('matrixModal').style.display = 'block';

    } catch (err) {
        showError('Matris yüklenemedi.', err.message);
    } finally {
        hideLoader();
    }
}

/** Matris tablosunu HTML olarak render eder */
function renderMatrixTable() {
    const table = document.getElementById('dynamicMatrixTable');
    table.innerHTML = '';

    // Başlık satırı
    const thead     = document.createElement('thead');
    const headerRow = document.createElement('tr');
    headerRow.innerHTML = '<th class="matrix-header-yellow">Kriterler</th>';
    criteriaList.forEach(c => {
        headerRow.innerHTML += `<th class="matrix-header-yellow">${c}</th>`;
    });
    headerRow.innerHTML += '<th class="matrix-result-green">Ağırlık</th>';
    thead.appendChild(headerRow);
    table.appendChild(thead);

    // Gövde satırları
    const tbody = document.createElement('tbody');
    criteriaList.forEach((satirKriter, rIndex) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td class="matrix-header-yellow">${satirKriter}</td>`;

        criteriaList.forEach((sutunKriter, cIndex) => {
            const hucre = document.createElement('td');

            if (rIndex === cIndex) {
                // Köşegen — her zaman 1
                hucre.className = 'matrix-cell-diagonal';
                hucre.innerText = '1';
            } else {
                hucre.className = 'matrix-cell-input';

                const dogrudan = matrixData.find(d => d.kriter_1 === satirKriter && d.kriter_2 === sutunKriter);
                const ters     = matrixData.find(d => d.kriter_1 === sutunKriter  && d.kriter_2 === satirKriter);

                let dbDeger  = 1;
                let dbId     = '';
                let isDirect = true;

                if (dogrudan) {
                    dbDeger  = parseFloat(dogrudan.saaty_puani);
                    dbId     = dogrudan.id;
                    isDirect = true;
                } else if (ters) {
                    dbDeger  = 1 / parseFloat(ters.saaty_puani);
                    dbId     = ters.id;
                    isDirect = false;
                }

                const select = document.createElement('select');
                select.dataset.row      = rIndex;
                select.dataset.col      = cIndex;
                select.dataset.dbId     = dbId;
                select.dataset.isDirect = isDirect;
                select.onchange         = function () { onMatrixInputChange(this); };

                AHP_SECENEKLER.forEach(opt => {
                    const option    = document.createElement('option');
                    option.value    = opt.val;
                    option.text     = opt.label;
                    if (Math.abs(opt.val - dbDeger) < 0.001) option.selected = true;
                    select.appendChild(option);
                });

                hucre.appendChild(select);
            }

            tr.appendChild(hucre);
        });

        // Ağırlık hücresi
        const agirlikHucresi = document.createElement('td');
        agirlikHucresi.id        = `weight-${rIndex}`;
        agirlikHucresi.className = 'matrix-result-green';
        agirlikHucresi.innerText = '%0';
        tr.appendChild(agirlikHucresi);

        tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    recalcMatrix();
}

/** Select değişince karşı hücreyi günceller */
function onMatrixInputChange(select) {
    const r          = select.dataset.row;
    const c          = select.dataset.col;
    const val        = parseFloat(select.value);
    const reciprocal = 1 / val;

    const mirrorSelect = document.querySelector(`select[data-row="${c}"][data-col="${r}"]`);
    if (mirrorSelect) {
        const options = Array.from(mirrorSelect.options);
        const enYakin = options.reduce((prev, curr) =>
            Math.abs(parseFloat(curr.value) - reciprocal) < Math.abs(parseFloat(prev.value) - reciprocal) ? curr : prev
        );
        mirrorSelect.value = enYakin.value;
    }

    recalcMatrix();
}

/** Matris ağırlıklarını (Geometrik Ortalama - RGMM) ve tutarlılık oranını yeniden hesaplar */
function recalcMatrix() {
    const boyut = criteriaList.length;
    const matris = Array.from({ length: boyut }, (_, i) =>
        Array.from({ length: boyut }, (_, j) => {
            if (i === j) return 1;
            const select = document.querySelector(`select[data-row="${i}"][data-col="${j}"]`);
            return select ? parseFloat(select.value) : 1;
        })
    );

    // =========================================================
    // YENİ ALGORİTMA: SATIR GEOMETRİK ORTALAMA (SQL İLE BİREBİR)
    // =========================================================
    
    // 1. Her satırın Geometrik Ortalamasını bul: EXP(AVG(LN(x)))
    const geoMeans = matris.map(row => {
        const logSum = row.reduce((sum, val) => sum + Math.log(val), 0);
        return Math.exp(logSum / boyut);
    });

    // 2. Geometrik ortalamaların toplamını bul (Normalizasyon için)
    const sumGeoMeans = geoMeans.reduce((a, b) => a + b, 0);

    // 3. Nihai Ağırlıklar
    const agirliklar = geoMeans.map(gm => gm / sumGeoMeans);

    // Ekrana yaz
    agirliklar.forEach((a, i) => {
        document.getElementById(`weight-${i}`).innerText = '%' + (a * 100).toFixed(2);
    });

    // =========================================================
    // TUTARLILIK ORANI (CR) HESAPLAMASI (Tez Eşitlik 3.5 ile birebir)
    // =========================================================
    let lambdaMax = 0;
    for (let i = 0; i < boyut; i++) {
        let aw = 0;
        for (let j = 0; j < boyut; j++) {
            aw += matris[i][j] * agirliklar[j];
        }
        lambdaMax += aw / agirliklar[i];
    }
    lambdaMax /= boyut;

    const ci = boyut > 1 ? (lambdaMax - boyut) / (boyut - 1) : 0;
    const riTablosu = [0, 0, 0, 0.58, 0.90, 1.12, 1.24, 1.32, 1.41, 1.45, 1.49];
    const ri = riTablosu[boyut] ?? 1.49;
    const cr = boyut > 2 ? ci / ri : 0;

    window.currentCR = cr;

    const crDiv = document.getElementById('crResult');
    crDiv.innerText = `CR: ${(cr * 100).toFixed(2)}%`;
    if (cr <= 0.1) {
        crDiv.innerText += ' (Tutarlı ✅)';
        crDiv.style.color = 'green';
    } else {
        crDiv.innerText += ' (Tutarsız! ❌)';
        crDiv.style.color = 'red';
    }
}

/** Matrisi veritabanına kaydeder */
async function saveMatrixFromModal() {
    if (window.currentCR > 0.1) {
        showError("Tutarlılık oranı 0.1'den büyük olduğu için kayıt yapılamaz. Lütfen karşılaştırmaları gözden geçirin.");
        return;
    }

    const tabloAdi = currentProduct === 'aycicek' ? 'ahp_ikili_matris_aycicegi' : 'ahp_ikili_matris_bugday';
    const islenenIdler = new Set();
    const matrisData   = [];

    document.querySelectorAll('#dynamicMatrixTable select').forEach(sel => {
        const id = sel.dataset.dbId;
        if (id && !islenenIdler.has(id)) {
            islenenIdler.add(id);
            const val       = parseFloat(sel.value);
            const isDirect  = sel.dataset.isDirect === 'true';
            matrisData.push({ id, saaty_puani: isDirect ? val : 1 / val, aciklama: 'Matris Girişi' });
        }
    });

    const payload = {
        matris: matrisData
    };

    showLoader();
    try {
        const response = await fetch(`api/api.php?tur=matris_kaydet&tablo=${tabloAdi}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const result = await response.json();

        if (result.status === 'success') {
            closeModal('matrixModal');
            refreshAllAnalysisLayers();
        } else {
            showError('Kayıt başarısız.', result.message);
        }
    } catch (err) {
        showError('Kayıt sırasında bağlantı hatası.', err.message);
    } finally {
        hideLoader();
    }
}

/** Matris, limit veya fenoloji değişiminde tüm bağımlı harita ve modülleri eşzamanlı yeniler */
function refreshAllAnalysisLayers() {
    if (typeof verimDogrulamaCache !== 'undefined') verimDogrulamaCache = null;

    haritaGetir('uygunluk_birlesik_aycicegi_matris_puan', layerMatrisPtAycicek, layerMatrisPolyAycicek, '#e67e22');
    haritaGetir('uygunluk_birlesik_bugday_matris_puan', layerMatrisPtBugday, layerMatrisPolyBugday, '#9b59b6');

    if (typeof currentProduct !== 'undefined' && typeof aktifKatmanlariAyarla === 'function') {
        if (currentProduct === 'aycicek') {
            aktifKatmanlariAyarla([layerMatrisPolyAycicek, layerMatrisPtAycicek]);
        } else if (currentProduct === 'bugday') {
            aktifKatmanlariAyarla([layerMatrisPolyBugday, layerMatrisPtBugday]);
        }
    }
    if (typeof loadProjectionMap === 'function' && document.getElementById('tab-projeksiyon')?.classList.contains('active')) {
        loadProjectionMap();
    }
    if (typeof loadVerimDogrulama === 'function' && document.getElementById('tab-verim')?.classList.contains('active')) {
        loadVerimDogrulama();
    }
    if (typeof loadIstasyonList === 'function') {
        loadIstasyonList();
    }
}

// =============================================================================
// BÖLÜM 10: VERİM FONKSİYONLARI
// =============================================================================





function createPopupContent(f) {
    return `<table class="popup-table">
        <tr><th colspan="2">Parsel Verim</th></tr>
        <tr><td>Yıl:</td><td>${f.properties.yil}</td></tr>
        <tr><td>İşletme:</td><td>${f.properties.isletme_adi}</td></tr>
        <tr><td>Alan:</td><td>${f.properties.parsel_alan}</td></tr>
        <tr><td>Ürün:</td><td>${f.properties.urun}</td></tr>
        <tr><td>Verim:</td><td>${f.properties.verim}</td></tr>
    </table>`;
}




// =============================================================================
// BÖLÜM 11: İKLİM FONKSİYONLARI
// =============================================================================

async function loadClimatePeriods() {
    try {
        const response = await fetch('api/api.php?tur=iklim_donem_getir');
        allClimatePeriods = await response.json();
    } catch (err) {
        console.error('İklim dönemleri yüklenemedi:', err);
    }
}

/** Seçilen iklim parametresine göre dönem bilgisi tablosunu gösterir */
function renderPeriodGrid(selectedKey) {
    if (!allClimatePeriods.length) return;
    const container = document.getElementById('climatePeriodGrid');

    let hedefUrun = '', urunEtiketi = '';
    if (selectedKey.endsWith('_b') || selectedKey.endsWith('1') || selectedKey.includes('_vs1')) { hedefUrun = 'BUGDAY'; urunEtiketi = 'Buğday'; }
    else { hedefUrun = 'AYCICEGI'; urunEtiketi = 'Ayçiçeği'; }

    let hedefDonem = '', donemEtiketi = '';
    if      (selectedKey.includes('vs')) { hedefDonem = 'VS'; donemEtiketi = 'Vejetatif'; }
    else if (selectedKey.includes('fs')) { hedefDonem = 'FS'; donemEtiketi = 'Çiçeklenme'; }
    else if (selectedKey.includes('rs')) { hedefDonem = 'RS'; donemEtiketi = 'Olgunlaşma'; }
    else if (selectedKey.includes('gc')) { hedefDonem = 'GC'; donemEtiketi = 'Büyüme'; }

    const filtrelenmis = allClimatePeriods.filter(d => d.urun === hedefUrun && d.donem === hedefDonem);
    if (filtrelenmis.length === 0) {
        container.innerHTML = "<p style='font-size:11px;color:red;padding:10px;'>Tarih bilgisi bulunamadı.</p>";
        return;
    }

    filtrelenmis.sort((a, b) => String(b.yil_etiketi).localeCompare(String(a.yil_etiketi)));

    const row = filtrelenmis[0];
    let bitisTarihi = '-';
    let baslangicGosterim = '-';
    if (row.baslangic_tarihi && row.sure_gun) {
        const [yil, ay, gun] = row.baslangic_tarihi.split('-');
        const bitis = new Date(yil, ay - 1, gun);
        bitis.setDate(bitis.getDate() + parseInt(row.sure_gun) - 1);
        
        baslangicGosterim = `${gun}.${ay}`; 
        const bGun = String(bitis.getDate()).padStart(2, '0');
        const bAy = String(bitis.getMonth() + 1).padStart(2, '0');
        bitisTarihi = `${bGun}.${bAy}`;
    }

    let etiket = SUTUN_ETIKETLERI[selectedKey] || selectedKey;
    
    let istasyonSatirlari = '';
    if (rawClimateData && rawClimateData.features) {
        // Siralama: Secilen degere gore buyukten kucuge
        const sortedFeatures = [...rawClimateData.features].sort((a, b) => {
            let valA = parseFloat(a.properties[selectedKey]) || 0;
            let valB = parseFloat(b.properties[selectedKey]) || 0;
            return valB - valA;
        });

        istasyonSatirlari = sortedFeatures.map(f => {
            let val = f.properties[selectedKey];
            if (val === undefined || val === null) return '';
            val = parseFloat(val).toFixed(2);
            let ad = f.properties.istasyon_adi || 'Bilinmiyor';
            let rakim = f.properties.rakim !== undefined ? f.properties.rakim : '-';
            return `<tr style="cursor:pointer;" onclick="zoomToStation(${f.properties.id})">
                <td style="padding: 4px; font-size: 11px;">${ad}</td>
                <td style="padding: 4px; font-size: 11px;">${rakim}</td>
                <td style="padding: 4px; font-size: 11px;"><b>${val}</b></td>
                <td style="padding: 4px; font-size: 11px;">${baslangicGosterim}</td>
                <td style="padding: 4px; font-size: 11px;">${bitisTarihi}</td>
                <td style="padding: 4px; font-size: 11px;">${row.sure_gun}</td>
            </tr>`;
        }).join('');
    }

    container.innerHTML = `
        <h4 style="margin:10px 0 5px 0;">${urunEtiketi} - ${donemEtiketi} Dönemi Detayları</h4>
        <div style="max-height: 400px; overflow-y: auto;">
            <table class="info-grid" style="font-size: 11px; margin-bottom: 0;">
                <thead>
                    <tr>
                        <th style="padding: 6px; font-size: 11px;">İstasyon</th>
                        <th style="padding: 6px; font-size: 11px;">Rakım</th>
                        <th style="padding: 6px; font-size: 11px;">${etiket}</th>
                        <th style="padding: 6px; font-size: 11px;">Başlangıç</th>
                        <th style="padding: 6px; font-size: 11px;">Bitiş</th>
                        <th style="padding: 6px; font-size: 11px;">Süre (Gün)</th>
                    </tr>
                </thead>
                <tbody>${istasyonSatirlari}</tbody>
            </table>
        </div>`;
}

/** İklim istasyon sütunlarını yükler ve seçenek listesini doldurur */
async function loadClimateColumns() {
    showLoader();
    try {
        const response    = await fetch('api/api.php?tur=harita&tablo=istasyon_iklim_master_ozet');
        rawClimateData    = await response.json();
        if (rawClimateData.error) { showError('İklim verisi alınamadı.'); return; }
        updateClimateOptions();
    } catch (err) {
        showError('İklim sütunları yüklenemedi.', err.message);
    } finally {
        hideLoader();
    }
}

/** Ürün filtresine göre iklim parametre seçeneklerini günceller */
function updateClimateOptions() {
    if (!rawClimateData) return;
    const seciliUrun = document.getElementById('iklimUrunFilter').value;
    const select     = document.getElementById('iklimColumn');
    select.innerHTML = '';

    const props  = rawClimateData.features[0].properties;
    const ignore = ['id', 'geom', 'geometry_json', 'istasyon_id', 'istasyon_adi', 'ilce_adi'];

    const secenekler = [];
    for (const key in props) {
        if (ignore.includes(key) || isNaN(parseFloat(props[key]))) continue;

        const isBugday  = key.endsWith('1') || key.endsWith('_b') || (SUTUN_ETIKETLERI[key]?.startsWith('Buğday'));
        const isAycicek = key.endsWith('_ac') || (SUTUN_ETIKETLERI[key]?.startsWith('Ayçiçeği'));

        if ((seciliUrun === 'bugday' && isBugday) || (seciliUrun === 'aycicek' && isAycicek)) {
            let etiket = SUTUN_ETIKETLERI[key] ? `${SUTUN_ETIKETLERI[key]} (${key})` : key.toUpperCase();
            etiket = etiket.replace('Buğday - ', '').replace('Ayçiçeği - ', '');
            secenekler.push({ value: key, text: etiket, sortIndex: getSortIndex(key) });
        }
    }

    secenekler.sort((a, b) => a.sortIndex - b.sortIndex);
    secenekler.forEach(opt => {
        const el = document.createElement('option');
        el.value = opt.value; el.text = opt.text;
        select.appendChild(el);
    });

    updateClimateMap();
}

/** Parametre sıralaması için yardımcı indeks */
function getSortIndex(key) {
    let typeScore = 0;
    if      (key.startsWith('y'))       typeScore = 100;
    else if (key.startsWith('t'))       typeScore = 200;
    else if (key.startsWith('nem'))     typeScore = 300;
    else if (key.startsWith('ruzgar'))  typeScore = 400;
    else if (key.startsWith('gunes'))   typeScore = 500;
    else if (key.startsWith('buhar'))   typeScore = 600;
    else if (key.startsWith('min'))     typeScore = 700;

    let periodScore = 0;
    if      (key.includes('vs')) periodScore = 1;
    else if (key.includes('fs')) periodScore = 2;
    else if (key.includes('rs')) periodScore = 3;
    else if (key.includes('gc')) periodScore = 4;

    return typeScore + periodScore;
}

/** Seçilen iklim parametresini haritada gösterir */
function updateClimateMap() {
    const col = document.getElementById('iklimColumn').value;
    if (!col || !rawClimateData) return;

    layerIklimPuan.clearLayers();
    layerIklimPoly.clearLayers();

    const degerler = rawClimateData.features.map(f => parseFloat(f.properties[col])).filter(v => !isNaN(v));
    const min = Math.min(...degerler);
    const max = Math.max(...degerler);

    L.geoJSON(rawClimateData, {
        pointToLayer(f, latlng) {
            const val   = parseFloat(f.properties[col]);
            const renk  = getColorForClimate(val, min, max);
            return L.circleMarker(latlng, { radius: 6, fillColor: renk, color: "#000", weight: 1, fillOpacity: 1 });
        },
        onEachFeature(f, l) {
            const etiket = SUTUN_ETIKETLERI[col] || col;
            l.bindPopup(`<b>İstasyon:</b> ${f.properties.istasyon_adi}<br><b>${etiket}:</b> ${f.properties[col]}`);
        }
    }).addTo(layerIklimPuan);

    enterpolasyonYapGeneric(rawClimateData, layerIklimPoly, col, min, max);
    if (document.getElementById('tab-iklim') && document.getElementById('tab-iklim').classList.contains('active')) {
        aktifKatmanlariAyarla([layerIklimPoly, layerIklimPuan]);
        
        if (currentLegend) map.removeControl(currentLegend);
        currentLegend = L.control({position: 'topright'});
        currentLegend.onAdd = function (map) {
            let div = L.DomUtil.create('div', 'info legend');
            div.style.background = 'white';
            div.style.padding = '10px';
            div.style.borderRadius = '5px';
            div.style.boxShadow = '0 0 15px rgba(0,0,0,0.2)';
            
            let etiket = SUTUN_ETIKETLERI[col] || col;
            let html = `<strong>${etiket}</strong><br>`;
            
            if (min >= max) {
                html += `<i style="background:#3498db; width: 18px; height: 18px; float: left; margin-right: 8px; opacity: 0.9;"></i> ${min.toFixed(1)}<br>`;
            } else {
                let step = (max - min) / 5;
                let breaks = [min, min + step*1, min + step*2, min + step*3, min + step*4, max];
                const colors = ['#2c7bb6', '#abd9e9', '#ffffbf', '#fdae61', '#d7191c'];
                for (let i = 0; i < 5; i++) {
                    html += `<i style="background:${colors[i]}; width: 18px; height: 18px; float: left; margin-right: 8px; opacity: 0.9;"></i> ${breaks[i].toFixed(1)} - ${breaks[i+1].toFixed(1)}<br>`;
                }
            }
            div.innerHTML = html;
            return div;
        };
        currentLegend.addTo(map);
    }
    renderPeriodGrid(col);
}


// =============================================================================
// BÖLÜM 12: LİMİT YÖNETİM FONKSİYONLARI
// =============================================================================

/** Limit tablosunu modal'da açar */
async function openLimitModal() {
    showLoader();
    try {
        const response = await fetch(`api/api.php?tur=limit_veri_getir&t=${Date.now()}`);
        const data     = await response.json();

        const tbody = document.getElementById('limitTableBody');
        tbody.innerHTML = '';

        data.forEach(row => {
            const tr = document.createElement('tr');
            if (row.urun?.toLowerCase().includes('ayçiçek')) tr.className = 'limit-row-aycicek';
            else if (row.urun?.toLowerCase().includes('buğday'))  tr.className = 'limit-row-bugday';

            tr.innerHTML = `
                <td><b>${row.urun}</b></td>
                <td>${row.parametre}</td>
                <td><span class="badge bg-gray">${row.sinif}</span></td>
                <td><input type="number" step="0.01" class="inp-limit-min" data-id="${row.id}" value="${row.min_deger ?? ''}"></td>
                <td><input type="number" step="0.01" class="inp-limit-max" data-id="${row.id}" value="${row.max_deger ?? ''}"></td>
                <td><input type="text" class="inp-limit-kat" data-id="${row.id}" value="${row.kategorik_deger ?? ''}"></td>
                <td><button class="btn-delete" onclick="deleteLimitRow(${row.id})">🗑️ Sil</button></td>`;
            tbody.appendChild(tr);
        });

        document.getElementById('limitModal').style.display = 'block';
    } catch (err) {
        showError('Limitler yüklenemedi.', err.message);
    } finally {
        hideLoader();
    }
}

/** Limitleri kaydeder ve analiz zincirini çalıştırır */
async function saveLimits() {
    if (!confirm('Analiz zinciri çalıştırılsın mı? Bu işlem birkaç dakika sürebilir.')) return;

    const mins = document.querySelectorAll('.inp-limit-min');
    const maxs = document.querySelectorAll('.inp-limit-max');
    const kats = document.querySelectorAll('.inp-limit-kat');

    const data = Array.from(mins).map((inp, i) => ({
        id: inp.dataset.id,
        min_deger: inp.value,
        max_deger: maxs[i].value,
        kategorik_deger: kats[i].value
    }));

    showLoader();
    try {
        const response = await fetch('api/api.php?tur=limit_guncelle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        alert(result.message);
        if (result.status === 'success') { closeModal('limitModal'); location.reload(); }
    } catch (err) {
        showError('Limit kaydetme hatası.', err.message);
    } finally {
        hideLoader();
    }
}

/** Limit satırını siler */
async function deleteLimitRow(id) {
    if (!confirm('Bu limit kaydı silinsin mi?')) return;
    showLoader();
    try {
        const response = await fetch(`api/api.php?tur=limit_sil&id=${id}`);
        const result   = await response.json();
        if (result.status === 'success') { openLimitModal(); refreshAllAnalysisLayers(); }
        else showError('Silme işlemi başarısız.');
    } catch (err) {
        showError('Silme sırasında hata.', err.message);
    } finally {
        hideLoader();
    }
}

function openAddLimitModal() { document.getElementById('addLimitModal').style.display = 'block'; }

/** Yeni limit kaydı ekler */
async function addNewLimit() {
    const data = {
        urun:            document.getElementById('new_urun').value,
        parametre:       document.getElementById('new_param').value,
        sinif:           document.getElementById('new_sinif').value,
        min_deger:       document.getElementById('new_min').value,
        max_deger:       document.getElementById('new_max').value,
        kategorik_deger: document.getElementById('new_kat').value
    };
    showLoader();
    try {
        const response = await fetch('api/api.php?tur=limit_ekle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        if (result.status === 'success') { closeModal('addLimitModal'); openLimitModal(); refreshAllAnalysisLayers(); }
        else showError('Kayıt eklenemedi.', result.message);
    } catch (err) {
        showError('Ekleme sırasında hata.', err.message);
    } finally {
        hideLoader();
    }
}

/** Limit tablosunu filtreler */
function filterLimitTable() {
    const inputs = document.querySelectorAll('.limit-table thead input');
    const satirlar = document.getElementById('limitTableBody').getElementsByTagName('tr');
    Array.from(satirlar).forEach(tr => {
        const goster = Array.from(inputs).every((inp, idx) => {
            const aranan = inp.value.toUpperCase();
            if (!aranan) return true;
            const td = tr.getElementsByTagName('td')[idx];
            return td && (td.textContent || td.innerText).toUpperCase().includes(aranan);
        });
        tr.style.display = goster ? '' : 'none';
    });
}


// =============================================================================
// BÖLÜM 13: İKLİM DÖNEMİ YÖNETİM FONKSİYONLARI
// =============================================================================

/** İklim dönemlerini modal'da açar */
async function openPeriodModal() {
    showLoader();
    try {
        const response = await fetch(`api/api.php?tur=iklim_donem_getir&t=${Date.now()}`);
        const data     = await response.json();

        const tbody = document.getElementById('periodTableBody');
        tbody.innerHTML = '';

        data.forEach(row => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><input type="text"   class="inp-pd-urun"     data-id="${row.id}" value="${row.urun}"></td>
                <td><input type="text"   class="inp-pd-donem"    data-id="${row.id}" value="${row.donem}"></td>
                <td><input type="text"   class="inp-pd-yil"      data-id="${row.id}" value="${row.yil_etiketi}"></td>
                <td><input type="date"   class="inp-pd-baslangic" data-id="${row.id}" value="${row.baslangic_tarihi}"></td>
                <td><input type="number" class="inp-pd-sure"     data-id="${row.id}" value="${row.sure_gun}"></td>
                <td><button class="btn-delete" onclick="deletePeriodRow(${row.id})">🗑️ Sil</button></td>`;
            tbody.appendChild(tr);
        });

        document.getElementById('periodModal').style.display = 'block';
    } catch (err) {
        showError('Dönemler yüklenemedi.', err.message);
    } finally {
        hideLoader();
    }
}

/** Dönemleri kaydeder */
async function savePeriods() {
    if (!confirm('Değişiklikler kaydedilsin mi?')) return;

    const uruns     = document.querySelectorAll('.inp-pd-urun');
    const donems    = document.querySelectorAll('.inp-pd-donem');
    const yils      = document.querySelectorAll('.inp-pd-yil');
    const baslangics= document.querySelectorAll('.inp-pd-baslangic');
    const sures     = document.querySelectorAll('.inp-pd-sure');

    const data = Array.from(uruns).map((inp, i) => ({
        id:              inp.dataset.id,
        urun:            inp.value,
        donem:           donems[i].value,
        yil_etiketi:     yils[i].value,
        baslangic_tarihi:baslangics[i].value,
        sure_gun:        sures[i].value
    }));

    showLoader();
    try {
        const response = await fetch('api/api.php?tur=iklim_donem_guncelle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        alert(result.message);
        if (result.status === 'success') { openPeriodModal(); refreshAllAnalysisLayers(); }
    } catch (err) {
        showError('Dönem kaydetme hatası.', err.message);
    } finally {
        hideLoader();
    }
}

/** Dönem satırını siler */
async function deletePeriodRow(id) {
    if (!confirm('Bu dönem kaydı silinsin mi?')) return;
    showLoader();
    try {
        const response = await fetch(`api/api.php?tur=iklim_donem_sil&id=${id}`);
        const result   = await response.json();
        if (result.status === 'success') { openPeriodModal(); refreshAllAnalysisLayers(); }
        else showError('Silme işlemi başarısız.');
    } catch (err) {
        showError('Silme sırasında hata.', err.message);
    } finally {
        hideLoader();
    }
}

function openAddPeriodModal() { document.getElementById('addPeriodModal').style.display = 'block'; }

/** Yeni dönem ekler */
async function addNewPeriod() {
    const data = {
        urun:             document.getElementById('pd_urun').value,
        donem:            document.getElementById('pd_donem').value,
        yil_etiketi:      document.getElementById('pd_yil').value,
        baslangic_tarihi: document.getElementById('pd_baslangic').value,
        sure_gun:         document.getElementById('pd_sure').value
    };
    showLoader();
    try {
        const response = await fetch('api/api.php?tur=iklim_donem_ekle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        if (result.status === 'success') { closeModal('addPeriodModal'); openPeriodModal(); refreshAllAnalysisLayers(); }
        else showError('Dönem eklenemedi.', result.message);
    } catch (err) {
        showError('Ekleme sırasında hata.', err.message);
    } finally {
        hideLoader();
    }
}

/** Dönem tablosunu filtreler */
function filterPeriodTable() {
    const inputs  = document.querySelectorAll('#periodModal thead input');
    const satirlar = document.getElementById('periodTableBody').getElementsByTagName('tr');
    Array.from(satirlar).forEach(tr => {
        const goster = Array.from(inputs).every((inp, idx) => {
            const aranan = inp.value.toUpperCase();
            if (!aranan) return true;
            const cellInput = tr.getElementsByTagName('td')[idx]?.querySelector('input');
            return !cellInput || cellInput.value.toUpperCase().includes(aranan);
        });
        tr.style.display = goster ? '' : 'none';
    });
}


// =============================================================================
// BÖLÜM 14: BAŞLATMA
// =============================================================================

window.onload = function () {
    // Matris gruplarını yükle
    loadMatrixGroups('aycicek');  loadMatrixGroups('bugday');

    // İklim dönemlerini önceden yükle (renderPeriodGrid için)
    loadClimatePeriods();

    // İklim sütun verilerini yükle
    loadClimateColumns();

    // Harita katmanlarını yükle
    haritaGetir('istasyon_iklim_master_ozet',             layerIstasyon,         null,                    'black');
    haritaGetir('uygunluk_birlesik_bugday_matris_puan',   layerMatrisPtBugday,   layerMatrisPolyBugday,   '#9b59b6');

    // Başlangıç sekmesi (ayçiçeği katmanını changeThematic üzerinden yükler)
    openTab('matris_aycicek');
};



// =============================================================================
// VERİM HARİTASI
// =============================================================================
function loadVerimHaritasi() {
    if (typeof window.loadVerimDogrulama === 'function') {
        window.loadVerimDogrulama();
        return;
    }
    const urun = document.getElementById('verimUrunSelect').value;
    
    if (urun === 'aycicek') {
        aktifKatmanlariAyarla([layerVerimAycicek]);
        haritaGetir('verim_uygunluk_birlesik_aycicegi', layerVerimAycicek, null, '#f39c12');
    } else {
        aktifKatmanlariAyarla([layerVerimBugday]);
        haritaGetir('verim_uygunluk_birlesik_bugday', layerVerimBugday, null, '#8e44ad');
    }
}




window.zoomToStation = function(id) {
    if (!layerIstasyon) return;
    layerIstasyon.eachLayer(function(group) {
        if (group.eachLayer) {
            group.eachLayer(function(layer) {
                if (layer.feature && layer.feature.properties.id == id) {
                    map.flyTo(layer.getLatLng(), 15, { duration: 1 });
                    layer.openPopup();
                }
            });
        } else {
            if (group.feature && group.feature.properties.id == id) {
                map.flyTo(group.getLatLng(), 15, { duration: 1 });
                group.openPopup();
            }
        }
    });
};

async function loadToprakHarita() {
    if(layerToprak.getLayers().length > 0) return; // Zaten yüklüyse tekrar yükleme
    document.body.style.cursor = 'wait';
    try {
        const res = await fetch('api/api.php?tur=harita&tablo=toprak');
        const data = await res.json();
        if(!data || !data.features) return;
        L.geoJSON(data, {
            style: { color: '#8e44ad', weight: 2, fillOpacity: 0.4 },
            onEachFeature: function(feature, layer) {
                const p = feature.properties;
                const ecDsm = (p.ec !== null && p.ec !== undefined && !isNaN(parseFloat(p.ec)))
                    ? (parseFloat(p.ec) / 1000.0).toFixed(3) + ' dS/m'
                    : '-';
                let html = '<div style="font-size:12px;"><b>Toprak (ID: ' + p.id + ')</b><br>';
                html += '<b>pH:</b> ' + p.ph + '<br>';
                html += '<b>Tuzluluk (EC):</b> ' + ecDsm + '<br>';
                html += '<b>Org. Madde:</b> ' + p.om + '%<br>';
                html += '<b>Kil:</b> ' + p.f__kil + '%<br>';
                html += '<b>Kum:</b> ' + p.f_kum + '%<br>';
                html += '<b>Silt:</b> ' + p.f_silt + '%<br>';
                html += '<b>Tekstür:</b> ' + p.texture + '<br>';
                html += '<b>Ort. Eğim:</b> ' + (p.ortalama_egim ?? p.egim ?? '-') + '%<br>';
                html += '<b>Ort. Bakı:</b> ' + (p.ortalama_baki_yon || p.aspect_direction || p.aspect || '-') + '<br>';
                html += '<b>Derinlik:</b> ' + p.derinlik_val + '<br></div>';
                layer.bindPopup(html);
            }
        }).addTo(layerToprak);
    } catch(err) {
        console.error("Toprak haritası yüklenemedi", err);
    }
    document.body.style.cursor = 'default';
}

window.zoomToToprak = function(id) {
    layerToprak.eachLayer(layer => {
        let targetLayer = null;
        if(layer.feature && layer.feature.properties.id == id) {
            targetLayer = layer;
        } else if (layer.eachLayer) {
            // Because L.geoJSON wraps everything in a LayerGroup
            layer.eachLayer(subLayer => {
                if(subLayer.feature && subLayer.feature.properties.id == id) {
                    targetLayer = subLayer;
                }
            });
        }
        if (targetLayer) {
            if (typeof targetLayer.getBounds === 'function') {
                map.flyToBounds(targetLayer.getBounds(), {duration: 1.5, maxZoom: 15});
            } else if (typeof targetLayer.getLatLng === 'function') {
                map.flyTo(targetLayer.getLatLng(), 15, {duration: 1.5});
            }
            targetLayer.openPopup();
        }
    });
};

window.applyTableFilters = function(type) {
    let tbodyId, filterPrefix, dataAttrs;
    if (type === 'istasyon') {
        tbodyId = 'istasyonListBody';
        filterPrefix = 'filter-istasyon-';
        dataAttrs = ['id', 'ad', 'rakim'];
    } else {
        tbodyId = 'toprakListBody';
        filterPrefix = 'filter-toprak-';
        dataAttrs = ['id', 'ph', 'ec', 'om', 'egim', 'derinlik', 'texture', 'baki', 'kil', 'kum', 'silt'];
    }

    const tbody = document.getElementById(tbodyId);
    if(!tbody) return;

    let rules = [];
    dataAttrs.forEach(attr => {
        const input = document.getElementById(filterPrefix + attr);
        if (input && input.value.trim() !== '') {
            rules.push({ attr: attr, query: input.value.trim().toLocaleLowerCase('tr-TR') });
        }
    });

    const rows = tbody.querySelectorAll('tr');
    let visibleIds = new Set();
    
    function evalRule(valStr, query) {
        if (!query) return true;
        const normValStr = String(valStr).replace(',', '.');
        const normQuery = String(query).replace(',', '.');
        let numVal = parseFloat(normValStr);
        let isNum = !isNaN(numVal);
        
        if (normQuery.startsWith('>=')) {
            let qNum = parseFloat(normQuery.substring(2));
            return isNum && numVal >= qNum;
        } else if (normQuery.startsWith('<=')) {
            let qNum = parseFloat(normQuery.substring(2));
            return isNum && numVal <= qNum;
        } else if (normQuery.startsWith('>')) {
            let qNum = parseFloat(normQuery.substring(1));
            return isNum && numVal > qNum;
        } else if (normQuery.startsWith('<')) {
            let qNum = parseFloat(normQuery.substring(1));
            return isNum && numVal < qNum;
        } else if (normQuery.startsWith('=')) {
            let qStr = normQuery.substring(1).trim();
            let qNum = parseFloat(qStr);
            if(isNum && !isNaN(qNum) && valStr !== '') return numVal === qNum;
            return valStr.includes(query.substring(1).trim());
        } else {
            return valStr.includes(query);
        }
    }

    rows.forEach(tr => {
        let pass = true;
        for (let rule of rules) {
            let rowVal = tr.dataset[rule.attr] || '';
            if (!evalRule(rowVal, rule.query)) {
                pass = false;
                break;
            }
        }
        if (pass) {
            tr.style.display = '';
            visibleIds.add(tr.dataset.id);
        } else {
            tr.style.display = 'none';
        }
    });

    let targetLayerGroup = (type === 'istasyon') ? layerIstasyon : layerToprak;
    if (!targetLayerGroup) return;

    let bounds = L.latLngBounds();
    let hasVisible = false;
    let defaultFill = (type === 'istasyon') ? 1 : 0.4;
    let defaultWeight = (type === 'istasyon') ? 2 : 2;

    function updateLayer(layer) {
        let props = layer.feature && layer.feature.properties ? layer.feature.properties : {};
        let id = String(props.id || props.istasyonid || '').toLocaleLowerCase('tr-TR');
        let isVisible = visibleIds.has(id);
        
        if (layer.getElement) {
            let el = layer.getElement();
            if (el) el.style.display = isVisible ? '' : 'none';
        }

        if (isVisible) {
            if(layer.setStyle) layer.setStyle({opacity: 1, fillOpacity: defaultFill, weight: defaultWeight});
            if(layer.setOpacity) layer.setOpacity(1);
            if (layer.getBounds) bounds.extend(layer.getBounds());
            else if (layer.getLatLng) bounds.extend(layer.getLatLng());
            hasVisible = true;
        } else {
            if(layer.setStyle) layer.setStyle({opacity: 0, fillOpacity: 0, weight: 0});
            if(layer.setOpacity) layer.setOpacity(0);
        }
    }

    targetLayerGroup.eachLayer(group => {
        if (group.eachLayer) {
            group.eachLayer(layer => updateLayer(layer));
        } else {
            updateLayer(group);
        }
    });

    if (hasVisible && rules.length > 0) {
        map.flyToBounds(bounds, {duration: 1.0, maxZoom: 12, padding: [20, 20]});
    }
};

// ================= STATS & EXPORT LOGIC =================
let suitabilityChartInstance = null;

function openStatsModal() {
    document.getElementById('statsModal').style.display = 'block';
    
    // Check if we have active data
    if (!window.currentActiveGeoJSON || !window.currentActiveGeoJSON.features || window.currentActiveGeoJSON.features.length === 0) {
        document.getElementById('statsSummaryList').innerHTML = '<li>Aktif katmanda gösterilecek veri bulunamadı. Lütfen sol taraftan bir katman yükleyin.</li>';
        if (suitabilityChartInstance) {
            suitabilityChartInstance.destroy();
            suitabilityChartInstance = null;
        }
        return;
    }

    const data = window.currentActiveGeoJSON.features;
    let counts = {};
    let total = data.length;
    let propertyToCount = null;

    const activeTabEl = document.querySelector('.tab-content.active');
    if (activeTabEl) {
        const activeTabId = activeTabEl.id; 
        let selectId = null;
        if (activeTabId === 'tab-matris_aycicek') selectId = 'thematicSelect_aycicek';
        else if (activeTabId === 'tab-matris_bugday') selectId = 'thematicSelect_bugday';
        else if (activeTabId === 'tab-projeksiyon') selectId = 'thematicSelect_projeksiyon';
        else if (activeTabId === 'tab-verim') {
            propertyToCount = 'gercek_verim_sinifi';
            document.getElementById('statsTitle').innerText = 'Gerçek Verim Sınıf Dağılımı (≤ 5 km)';
        }
        
        if (selectId) {
            const dropdown = document.getElementById(selectId);
            if (dropdown && dropdown.value) {
                if (dropdown.value === 'puan') {
                    propertyToCount = 'Genel Uygunluk Sınıfı';
                    document.getElementById('statsTitle').innerText = 'Nihai Uygunluk (AHP) Sınıf Dağılımı';
                } else {
                    propertyToCount = dropdown.value; 
                    document.getElementById('statsTitle').innerText = propertyToCount + ' Dağılımı';
                }
            }
        }
    }

    if (!propertyToCount) {
        propertyToCount = 'texture';
        document.getElementById('statsTitle').innerText = 'Genel Veri Dağılımı';
    }

    const normKey = (s) => s ? s.toString().toLowerCase().replace(/[^a-z0-9]/g, '') : '';
    const getPropByNormKey = (props, expectedKey) => {
        const target = normKey(expectedKey);
        for (let k in props) {
            if (normKey(k) === target) return props[k];
        }
        return undefined;
    };

    // Count occurrences
    data.forEach(f => {
        let val = getPropByNormKey(f.properties, propertyToCount);
        if (val === undefined || val === null || val === '') val = getPropByNormKey(f.properties, 'Sınıf');
        if (val === undefined || val === null || val === '') val = 'Bilinmiyor';
        
        if (typeof val === 'string') val = val.trim();
        counts[val] = (counts[val] || 0) + 1;
    });

    const labels = Object.keys(counts);
    const chartData = Object.values(counts);
    const backgroundColors = labels.map(label => getColorByClass(label));

    // Update list
    let listHtml = '';
    labels.forEach((label, idx) => {
        let perc = ((chartData[idx] / total) * 100).toFixed(1);
        listHtml += `<li style="margin-bottom:8px;">
            <span style="display:inline-block;width:12px;height:12px;background:${backgroundColors[idx]};margin-right:5px;border-radius:50%;"></span>
            <b>${label}:</b> ${chartData[idx]} Nokta/Parsel (%${perc})
        </li>`;
    });
    listHtml += `<li style="margin-top:15px; border-top:1px solid #ddd; padding-top:10px;"><b>Toplam:</b> ${total} Kayıt</li>`;
    document.getElementById('statsSummaryList').innerHTML = listHtml;

    // Draw Chart
    const ctx = document.getElementById('suitabilityChart').getContext('2d');
    if (suitabilityChartInstance) {
        suitabilityChartInstance.destroy();
    }
    
    suitabilityChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: chartData,
                backgroundColor: backgroundColors,
                borderWidth: 2,
                borderColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '60%',
            plugins: {
                legend: { position: 'right' },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            let val = context.raw;
                            let perc = ((val / total) * 100).toFixed(1);
                            return ` ${context.label}: ${val} (%${perc})`;
                        }
                    }
                }
            }
        }
    });
}

function closeStatsModal() {
    document.getElementById('statsModal').style.display = 'none';
}

function exportActiveLayerToCSV() {
    if (!window.currentActiveGeoJSON || !window.currentActiveGeoJSON.features || window.currentActiveGeoJSON.features.length === 0) {
        alert("Dışa aktarılacak aktif bir harita verisi bulunamadı!");
        return;
    }

    const data = window.currentActiveGeoJSON.features;
    if (data.length === 0) return;

    // Get all unique property keys (excluding internal keys)
    const keys = new Set();
    data.forEach(f => {
        Object.keys(f.properties).forEach(k => {
            if (!k.startsWith('_')) keys.add(k);
        });
    });
    
    const headers = Array.from(keys);
    
    // CSV string builder
    let csvContent = "\uFEFF" + headers.join(",") + "\r\n"; // BOM for excel utf-8

    data.forEach(f => {
        let row = headers.map(header => {
            let val = f.properties[header];
            if (val === null || val === undefined) val = '';
            val = String(val).replace(/"/g, '""'); // escape quotes
            return `"${val}"`;
        });
        csvContent += row.join(",") + "\r\n";
    });

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    let fileName = (window.currentActiveTablo || "export") + "_" + new Date().toISOString().slice(0,10) + ".csv";
    link.setAttribute("download", fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function exportActiveLayerToGeoJSON() {
    if (!window.currentActiveGeoJSON || !window.currentActiveGeoJSON.features || window.currentActiveGeoJSON.features.length === 0) {
        alert("Dışa aktarılacak aktif bir harita verisi bulunamadı!");
        return;
    }

    const cleanGeoJSON = {
        ...window.currentActiveGeoJSON,
        features: window.currentActiveGeoJSON.features.map(f => {
            const cleanProps = {};
            for (const [k, v] of Object.entries(f.properties || {})) {
                if (!k.startsWith('_')) cleanProps[k] = v;
            }
            return { ...f, properties: cleanProps };
        })
    };

    const blob = new Blob([JSON.stringify(cleanGeoJSON)], { type: "application/geo+json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    let fileName = (window.currentActiveTablo || "export") + "_" + new Date().toISOString().slice(0,10) + ".geojson";
    link.setAttribute("download", fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

