// =============================================================================
// 6 SEKMELİ GELİŞMİŞ ANALİZ DASHBOARD'U (v3) - assets/js/dashboard.js
// =============================================================================
let dashData = null;
let activeTab = 'ozet';

// Sekme içi filtre durumları (Varsayılan her yerde Buğday)
let contribCrop = 'bugday';
let soilDistMode = 'tex';
let soilRegDistMode = 'tex';
let soilThematicKey = 'ph';
let soilThematicCrop = 'BUGDAY';
let ahpCrop = 'bu';
let freqCrop = 'bu';
let whatIfCrop = 'bugday';
let kriterMapCrop = 'bugday';
let verimCrop = 'bugday';
let projFilter = { senaryo: 'ssp585', model: 'Topluluk', donem: '2080-2099' };
let phenCrop = 'bugday';
let critSeriesCrop = 'bugday';
let projPointCrop = 'bugday';
let projShowAllRows = false;
let trajFilter = 'all';
let limitCrop = 'BUGDAY';
let stStudioMode = 'range';
let stPhenCrop = 'BUGDAY';
let stPhenPhase = 'FS';
let selectedStationYear = 2024;
let activeStationMeta = null;
let activeStationSeries = null;

const charts = {};
const dataCache = {};
const miniMaps = {};

const phenBandsPlugin = {
    id: 'phenBandsPlugin',
    beforeDatasetsDraw(chart) {
        const bands = (chart.options && chart.options.plugins && chart.options.plugins.phenBands) || [];
        const xScale = chart.scales && chart.scales.x;
        const area = chart.chartArea;
        if (!bands.length || !xScale || !area) return;
        const ctx = chart.ctx;
        const nTicks = (chart.data && chart.data.labels) ? chart.data.labels.length : 0;
        const stepHalf = nTicks > 1 ? Math.abs(xScale.getPixelForValue(1) - xScale.getPixelForValue(0)) / 2 : 0;

        ctx.save();
        bands.forEach(b => {
            if (b.startIdx < 0 || b.endIdx < b.startIdx) return;
            const rawX1 = xScale.getPixelForValue(b.startIdx) - stepHalf;
            const rawX2 = xScale.getPixelForValue(b.endIdx) + stepHalf;
            const x1 = Math.max(area.left, rawX1);
            const x2 = Math.min(area.right, rawX2);
            const w = x2 - x1;
            if (w <= 1) return;

            ctx.fillStyle = b.bg;
            ctx.fillRect(x1, area.top, w, area.bottom - area.top);

            ctx.strokeStyle = b.border;
            ctx.lineWidth = 1;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(x1, area.top);
            ctx.lineTo(x1, area.bottom);
            ctx.stroke();
            ctx.setLineDash([]);

            if (w >= 46) {
                ctx.fillStyle = b.textColor || '#0f172a';
                ctx.font = 'bold 11px Inter, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(b.label, x1 + w / 2, area.top + 14);
            }
        });
        ctx.restore();
    }
};

const faoYBandsPlugin = {
    id: 'faoYBandsPlugin',
    beforeDatasetsDraw(chart) {
        const bands = (chart.options && chart.options.plugins && chart.options.plugins.faoYBands) || [];
        const yScale = chart.scales && chart.scales.y;
        const area = chart.chartArea;
        if (!bands.length || !yScale || !area) return;
        const ctx = chart.ctx;
        const yMin = yScale.min;
        const yMax = yScale.max;

        ctx.save();
        bands.forEach(b => {
            const lo = Math.max(yMin, b.min);
            const hi = Math.min(yMax, b.max);
            if (hi <= lo) return;

            const yTop = yScale.getPixelForValue(hi);
            const yBot = yScale.getPixelForValue(lo);
            const h = yBot - yTop;
            if (h < 1) return;

            const st = FAO_CLS_STYLE[b.cls] || FAO_CLS_STYLE.N2;
            ctx.fillStyle = st.bandBg;
            ctx.fillRect(area.left, yTop, area.right - area.left, h);

            if (lo > yMin + 1e-6 && lo < yMax - 1e-6) {
                ctx.strokeStyle = st.line;
                ctx.lineWidth = 1;
                ctx.setLineDash([4, 3]);
                ctx.beginPath();
                ctx.moveTo(area.left, yBot);
                ctx.lineTo(area.right, yBot);
                ctx.stroke();
                ctx.setLineDash([]);
            }

            if (h >= 16) {
                const bw = 24;
                const bh = 14;
                const bx = area.right - bw - 6;
                const by = (yTop + yBot) / 2 - bh / 2;
                ctx.fillStyle = st.badgeBg;
                ctx.beginPath();
                if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 4);
                else ctx.rect(bx, by, bw, bh);
                ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 10px Inter, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(b.cls, bx + bw / 2, by + bh / 2 + 0.5);
            }
        });
        ctx.restore();
    }
};

const refLinesPlugin = {
    id: 'refLinesPlugin',
    afterDatasetsDraw(chart) {
        const lines = (chart.options && chart.options.plugins && chart.options.plugins.refLines) || [];
        const yScale = chart.scales && chart.scales.y;
        const area = chart.chartArea;
        if (!lines.length || !yScale || !area) return;
        const ctx = chart.ctx;

        ctx.save();
        lines.forEach(ln => {
            if (ln.value === null || ln.value === undefined || !Number.isFinite(Number(ln.value))) return;
            if (ln.value < yScale.min || ln.value > yScale.max) return;
            const py = yScale.getPixelForValue(ln.value);

            ctx.strokeStyle = ln.color || '#0f172a';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.moveTo(area.left, py);
            ctx.lineTo(area.right, py);
            ctx.stroke();
            ctx.setLineDash([]);

            if (ln.label) {
                ctx.font = 'bold 10.5px Inter, sans-serif';
                const tw = ctx.measureText(ln.label).width;
                const bw = tw + 10;
                const bh = 16;
                const bx = area.right - bw - 4;
                const by = Math.max(area.top + 2, Math.min(area.bottom - bh - 2, py - bh / 2));
                ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
                ctx.strokeStyle = ln.color || '#0f172a';
                ctx.lineWidth = 1;
                ctx.beginPath();
                if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 4);
                else ctx.rect(bx, by, bw, bh);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = ln.color || '#0f172a';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(ln.label, bx + bw / 2, by + bh / 2 + 0.5);
            }
        });
        ctx.restore();
    }
};

const FAO_CLS_STYLE = {
    S1: { bandBg: 'rgba(26, 150, 65, 0.16)',  solid: '#1a9641', badgeBg: 'rgba(26, 150, 65, 0.88)',  line: 'rgba(26, 150, 65, 0.55)' },
    S2: { bandBg: 'rgba(166, 217, 106, 0.22)', solid: '#65a30d', badgeBg: 'rgba(101, 163, 13, 0.88)', line: 'rgba(101, 163, 13, 0.55)' },
    S3: { bandBg: 'rgba(253, 174, 97, 0.20)',  solid: '#ea580c', badgeBg: 'rgba(234, 88, 12, 0.88)',  line: 'rgba(234, 88, 12, 0.50)' },
    N1: { bandBg: 'rgba(215, 25, 28, 0.13)',   solid: '#d7191c', badgeBg: 'rgba(215, 25, 28, 0.85)',  line: 'rgba(215, 25, 28, 0.45)' },
    N2: { bandBg: 'rgba(139, 0, 0, 0.17)',   solid: '#8B0000', badgeBg: 'rgba(139, 0, 0, 0.88)',  line: 'rgba(139, 0, 0, 0.50)' }
};

const FAO_CLIMATE_LIMITS = {
    BUGDAY: {
        TVS: [{cls:'N2',min:-50,max:2},{cls:'N1',min:2,max:4},{cls:'S3',min:4,max:6},{cls:'S2',min:6,max:8},{cls:'S1',min:8,max:12},{cls:'S2',min:12,max:18},{cls:'S3',min:18,max:24},{cls:'N1',min:24,max:28},{cls:'N2',min:28,max:100}],
        TFS: [{cls:'N2',min:-50,max:8},{cls:'N1',min:8,max:12},{cls:'S3',min:12,max:14},{cls:'S2',min:14,max:16},{cls:'S1',min:16,max:22},{cls:'S2',min:22,max:26},{cls:'S3',min:26,max:32},{cls:'N1',min:32,max:36},{cls:'N2',min:36,max:100}],
        TRS: [{cls:'N1',min:-50,max:14},{cls:'S3',min:14,max:16},{cls:'S2',min:16,max:18},{cls:'S1',min:18,max:24},{cls:'S2',min:24,max:30},{cls:'S3',min:30,max:36},{cls:'N1',min:36,max:100}],
        TGC: [{cls:'N2',min:-50,max:8},{cls:'N1',min:8,max:10},{cls:'S3',min:10,max:12},{cls:'S2',min:12,max:15},{cls:'S1',min:15,max:20},{cls:'S2',min:20,max:23},{cls:'S3',min:23,max:25},{cls:'N1',min:25,max:30},{cls:'N2',min:30,max:100}],
        YVS: [{cls:'N1',min:0,max:90},{cls:'S3',min:90,max:120},{cls:'S2',min:120,max:150},{cls:'S1',min:150,max:9999}],
        YFS: [{cls:'N1',min:0,max:30},{cls:'S3',min:30,max:60},{cls:'S2',min:60,max:90},{cls:'S1',min:90,max:9999}],
        YRS: [{cls:'N1',min:0,max:5},{cls:'S3',min:5,max:15},{cls:'S1',min:15,max:25},{cls:'S2',min:25,max:40},{cls:'S3',min:40,max:55},{cls:'N1',min:55,max:9999}],
        YGC: [{cls:'N2',min:0,max:150},{cls:'N1',min:150,max:250},{cls:'S3',min:250,max:350},{cls:'S2',min:350,max:450},{cls:'S1',min:450,max:700},{cls:'S2',min:700,max:1000},{cls:'S3',min:1000,max:1250},{cls:'N1',min:1250,max:1500},{cls:'N2',min:1500,max:9999}]
    },
    AYCICEGI: {
        TVS: [{cls:'N2',min:-50,max:15},{cls:'S3',min:15,max:20},{cls:'S2',min:20,max:22},{cls:'S1',min:22,max:26},{cls:'S2',min:26,max:32},{cls:'S3',min:32,max:36},{cls:'N1',min:36,max:39},{cls:'N2',min:39,max:100}],
        TFS: [{cls:'N1',min:-50,max:15},{cls:'S3',min:15,max:20},{cls:'S2',min:20,max:26},{cls:'S1',min:26,max:30},{cls:'S2',min:30,max:32},{cls:'S3',min:32,max:34},{cls:'N1',min:34,max:39},{cls:'N2',min:39,max:100}],
        TRS: [{cls:'N1',min:-50,max:15},{cls:'S3',min:15,max:20},{cls:'S2',min:20,max:26},{cls:'S1',min:26,max:30},{cls:'S2',min:30,max:32},{cls:'S3',min:32,max:34},{cls:'N1',min:34,max:39},{cls:'N2',min:39,max:100}],
        TGC: [{cls:'N1',min:-50,max:15},{cls:'S3',min:15,max:20},{cls:'S2',min:20,max:24},{cls:'S1',min:24,max:26},{cls:'S2',min:26,max:32},{cls:'S3',min:32,max:36},{cls:'N1',min:36,max:39},{cls:'N2',min:39,max:100}],
        YVS: [{cls:'N2',min:0,max:25},{cls:'N1',min:25,max:50},{cls:'S3',min:50,max:100},{cls:'S2',min:100,max:150},{cls:'S1',min:150,max:200},{cls:'S2',min:200,max:300},{cls:'S3',min:300,max:400},{cls:'N1',min:400,max:500},{cls:'N2',min:500,max:9999}],
        YFS: [{cls:'N1',min:0,max:50},{cls:'S3',min:50,max:100},{cls:'S2',min:100,max:150},{cls:'S1',min:150,max:200},{cls:'S2',min:200,max:400},{cls:'S3',min:400,max:500},{cls:'N1',min:500,max:9999}],
        YRS: [{cls:'S1',min:0,max:20},{cls:'S2',min:20,max:50},{cls:'S3',min:50,max:100},{cls:'N1',min:100,max:9999}],
        YGC: [{cls:'N2',min:0,max:100},{cls:'N1',min:100,max:200},{cls:'S3',min:200,max:300},{cls:'S2',min:300,max:400},{cls:'S1',min:400,max:500},{cls:'S2',min:500,max:700},{cls:'S3',min:700,max:800},{cls:'N1',min:800,max:900},{cls:'N2',min:900,max:9999}]
    }
};

function classifyClimateFao(crop, param, val) {
    if (val === null || val === undefined || !Number.isFinite(Number(val))) return null;
    const n = Number(val);
    const list = (FAO_CLIMATE_LIMITS[crop] && FAO_CLIMATE_LIMITS[crop][param]) || [];
    const hit = list.find(b => n >= b.min && n < b.max);
    return hit ? hit.cls : null;
}

function computeFaoYBounds(vals, intervals, isRain) {
    const valid = vals.filter(v => v !== null && v !== undefined && Number.isFinite(Number(v))).map(Number);
    const s1 = intervals.find(b => b.cls === 'S1') || intervals[0];
    const s1Top = s1.max >= 9000 ? (s1.min + Math.max(40, s1.min * 0.45)) : s1.max;
    const dataMin = valid.length ? Math.min(...valid) : s1.min;
    const dataMax = valid.length ? Math.max(...valid) : s1Top;
    if (isRain) {
        return {
            min: 0,
            max: Math.ceil(Math.max(dataMax * 1.15, s1Top * 1.12, 30) / 10) * 10
        };
    }
    return {
        min: Math.floor(Math.min(dataMin - 2, s1.min - 4)),
        max: Math.ceil(Math.max(dataMax + 2, s1Top + 4))
    };
}

async function loadStaticJson(relPath) {
    if (dataCache[relPath]) return dataCache[relPath];
    const res = await fetch(`${relPath}?v=23`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status} (${relPath})`);
    const parsed = await res.json();
    dataCache[relPath] = parsed;
    return parsed;
}

async function loadStationSeries(stId) {
    const all = await loadStaticJson('data/istasyon_gunluk_all.json');
    return (all && all[String(stId)]) || null;
}

function renderMiniMap({ id, features, selectedId, accentColor = '#2563eb', getId, getLabel, getDotColor, onSelect }) {
    const el = document.getElementById(id);
    if (!el || typeof L === 'undefined') return;

    if (!miniMaps[id]) {
        const map = L.map(id, { zoomControl: true, attributionControl: true, scrollWheelZoom: false }).setView([41.32, 27.35], 8);
        if (map.attributionControl) map.attributionControl.setPrefix(false);
        const esriLight = L.layerGroup([
            L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', { maxZoom: 20, maxNativeZoom: 16, attribution: 'Tiles &copy; <a href="https://www.esri.com/" target="_blank" rel="noopener">Esri</a>' }),
            L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', { maxZoom: 20, maxNativeZoom: 16, attribution: 'Labels &copy; <a href="https://www.esri.com/" target="_blank" rel="noopener">Esri</a>' })
        ]).addTo(map);
        const blankWhite = L.layerGroup();
        const esriHybrid = L.layerGroup([
            L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 20, maxNativeZoom: 19, attribution: 'Tiles &copy; <a href="https://www.esri.com/" target="_blank" rel="noopener">Esri</a> &mdash; Source: Esri, Maxar, Earthstar Geographics ve GIS User Community' }),
            L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { maxZoom: 20, maxNativeZoom: 19, attribution: 'Labels &copy; <a href="https://www.esri.com/" target="_blank" rel="noopener">Esri</a>' })
        ]);
        const esriImagery = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 20, maxNativeZoom: 19, attribution: 'Tiles &copy; <a href="https://www.esri.com/" target="_blank" rel="noopener">Esri</a> &mdash; Source: Esri, Maxar, Earthstar Geographics ve GIS User Community' });
        const osmStreets  = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 20, maxNativeZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors' });
        const oTopo       = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 20, maxNativeZoom: 17, attribution: 'Map data: &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors, SRTM | Map style: &copy; <a href="https://opentopomap.org" target="_blank" rel="noopener">OpenTopoMap</a>' });
        L.control.layers({
            '⚪ Açık gri (Esri)': esriLight,
            '⬜ Düz Beyaz (Altlıksız)': blankWhite,
            '🛰️ Hibrit (Esri)': esriHybrid,
            '🌍 Uydu (Esri)': esriImagery,
            '🗺️ Sokak (OSM)': osmStreets,
            '⛰️ Topoğrafya (OpenTopoMap)': oTopo
        }, null, { collapsed: true, position: 'topright' }).addTo(map);

        const FitControl = L.Control.extend({
            options: { position: 'topleft' },
            onAdd: function () {
                const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
                const btn = L.DomUtil.create('button', 'leaflet-fit-btn', container);
                btn.type = 'button';
                btn.innerHTML = '⌖';
                btn.title = 'Tüm Veri Alanına Odakla';
                L.DomEvent.disableClickPropagation(btn);
                btn.onclick = () => {
                    const st = miniMaps[id];
                    if (st && st.bounds && st.bounds.isValid()) {
                        st.map.fitBounds(st.bounds, { padding: [22, 22] });
                    }
                };
                return container;
            }
        });
        new FitControl().addTo(map);

        const layer = L.layerGroup().addTo(map);
        miniMaps[id] = { map, layer, bounds: null, fitted: false };
    }

    const state = miniMaps[id];
    const { map, layer } = state;
    layer.clearLayers();

    let selLatLon = null;
    let selLabel = '';
    const allLatLngs = [];
    const sid = String(selectedId);

    (features || []).forEach(f => {
        const coords = f.geometry && f.geometry.coordinates;
        if (!coords || coords.length < 2) return;
        const fid = String(getId(f));
        const lat = Number(coords[1]), lon = Number(coords[0]);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
        allLatLngs.push([lat, lon]);
        const lbl = getLabel(f);
        if (fid === sid) {
            selLatLon = [lat, lon];
            selLabel = lbl;
            return;
        }
        const dotColor = getDotColor ? getDotColor(f) : '#38bdf8';
        const mk = L.circleMarker([lat, lon], {
            radius: 4.8,
            weight: 1.1,
            color: '#1e293b',
            opacity: 0.75,
            fillColor: dotColor,
            fillOpacity: 0.90
        });
        mk.bindTooltip(lbl, { direction: 'top', offset: [0, -4] });
        mk.on('click', () => { if (onSelect) onSelect(fid); });
        mk.addTo(layer);
    });

    if (selLatLon) {
        const selMk = L.circleMarker(selLatLon, {
            radius: 8.5,
            weight: 2.5,
            color: '#ffffff',
            fillColor: accentColor,
            fillOpacity: 1
        });
        selMk.bindTooltip(selLabel, { permanent: true, direction: 'top', offset: [0, -8] });
        selMk.addTo(layer);
    }

    if (allLatLngs.length) {
        state.bounds = L.latLngBounds(allLatLngs);
    }
    setTimeout(() => {
        map.invalidateSize();
        if (!state.fitted && el.offsetWidth > 0 && state.bounds && state.bounds.isValid()) {
            map.fitBounds(state.bounds, { padding: [22, 22], animate: false });
            state.fitted = true;
        }
    }, 90);
}

function fmtTr(val, dec = 2) {
    const n = Number(val);
    if (!Number.isFinite(n)) return String(val ?? '-');
    return n.toLocaleString('tr-TR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
}

function fmtDelta(val, dec = 2, unit = '') {
    const n = Number(val);
    if (!Number.isFinite(n)) return '-';
    const s = (n > 0 ? '+' : '') + fmtTr(n, dec) + (unit ? ' ' + unit : '');
    const cls = n > 0.005 ? 'delta-pos' : (n < -0.005 ? 'delta-neg' : 'delta-zero');
    return `<span class="${cls}">${s}</span>`;
}

function faoScore(cls) {
    const c = String(cls || '').trim();
    if (c === 'S1') return 100;
    if (c === 'S2') return 75;
    if (c === 'S3') return 50;
    if (c === 'N1') return 25;
    return 0;
}

function clsFromScore(puan) {
    const p = Number(puan);
    if (p >= 80) return 'S1';
    if (p >= 60) return 'S2';
    if (p >= 40) return 'S3';
    if (p >= 20) return 'N1';
    return 'N2';
}

function clsPill(cls) {
    const c = String(cls || 'N2').trim();
    const safe = ['S1', 'S2', 'S3', 'N1', 'N2'].includes(c) ? c : (c === 'N' ? 'N1' : 'N2');
    return `<span class="cls-pill cls-${safe}">${c}</span>`;
}

function regionFromKod(kod) {
    const k = String(kod || '').trim();
    if (k.startsWith('E')) return 'Edirne';
    if (k.startsWith('K')) return 'Kırklareli';
    if (k.startsWith('T')) return 'Tekirdağ';
    if (k.startsWith('İ') || k.startsWith('I')) return 'İstanbul (Avrupa)';
    return 'Çanakkale (Gelibolu)';
}

function fmtCriterionVal(raw, unit) {
    if (raw === null || raw === undefined || raw === '') return '-';
    const num = Number(raw);
    if (Number.isFinite(num)) {
        const dec = (unit === 'dS/m') ? 3 : 2;
        return fmtTr(num, dec) + (unit ? ' ' + unit : '');
    }
    return String(raw);
}

function killChart(key) {
    if (charts[key]) {
        charts[key].destroy();
        charts[key] = null;
    }
}

function makeChart(key, canvasId, config) {
    killChart(key);
    const el = document.getElementById(canvasId);
    if (!el) return;
    charts[key] = new Chart(el, config);
}

// =============================================================================
// SEKME YÖNETİMİ
// =============================================================================
window.openDashTab = function (tabId) {
    activeTab = tabId;
    document.querySelectorAll('.dash-panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.dash-tab-btn').forEach(b => b.classList.remove('active'));
    const panel = document.getElementById('dtab-' + tabId);
    const btn = document.getElementById('tbtn-' + tabId);
    if (panel) panel.classList.add('active');
    if (btn) btn.classList.add('active');

    if (dashData) renderTabContent(tabId);
    if (window.scrollY > 120) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setTimeout(() => {
        Object.entries(miniMaps).forEach(([mapId, st]) => {
            const c = document.getElementById(mapId);
            if (st && st.map && c && c.offsetWidth > 0) {
                st.map.invalidateSize();
                if (!st.fitted && st.bounds && st.bounds.isValid()) {
                    st.map.fitBounds(st.bounds, { padding: [22, 22], animate: false });
                    st.fitted = true;
                }
            }
        });
    }, 130);
};

function renderTabContent(tabId) {
    if (tabId === 'ozet') renderTabOzet();
    else if (tabId === 'mevcut') renderTabMevcut();
    else if (tabId === 'kriterler') renderTabKriterler();
    else if (tabId === 'verim') renderTabVerim();
    else if (tabId === 'projeksiyon') renderTabProjeksiyon();
    else if (tabId === 'yontem') renderTabYontem();
}

// =============================================================================
// SEKME 1: ÖZET & SONUÇ
// =============================================================================
function renderTabOzet() {
    const bu245 = dashData.projections.bugday_ensemble.find(x => x.senaryo === 'ssp245' && x.donem === '2080-2099');
    const bu585 = dashData.projections.bugday_ensemble.find(x => x.senaryo === 'ssp585' && x.donem === '2080-2099');
    const ay245 = dashData.projections.aycicegi_ensemble.find(x => x.senaryo === 'ssp245' && x.donem === '2080-2099');
    const ay585 = dashData.projections.aycicegi_ensemble.find(x => x.senaryo === 'ssp585' && x.donem === '2080-2099');

    const bars = [
        { lbl: 'Buğday Geçmiş Dönem', d: dashData.baseline.bugday },
        { lbl: 'Buğday SSP2-4.5',     d: bu245 },
        { lbl: 'Buğday SSP5-8.5',     d: bu585 },
        { lbl: 'Ayç. Geçmiş Dönem',   d: dashData.baseline.aycicegi },
        { lbl: 'Ayç. SSP2-4.5',       d: ay245 },
        { lbl: 'Ayç. SSP5-8.5',       d: ay585 }
    ];
    const pct = (n) => Number(((Number(n) / 283) * 100).toFixed(1));
    makeChart('c1_classShare', 'c1_classShare', {
        type: 'bar',
        data: {
            labels: bars.map(b => b.lbl),
            datasets: [
                { label: 'S1: Çok Uygun',  data: bars.map(b => pct(b.d.s1)), raw: bars.map(b => b.d.s1), backgroundColor: '#1a9641' },
                { label: 'S2: Orta Uygun', data: bars.map(b => pct(b.d.s2)), raw: bars.map(b => b.d.s2), backgroundColor: '#a6d96a' },
                { label: 'S3: Az Uygun',   data: bars.map(b => pct(b.d.s3)), raw: bars.map(b => b.d.s3), backgroundColor: '#fdae61' }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { x: { stacked: true }, y: { stacked: true, max: 100, ticks: { callback: v => '%' + v } } },
            plugins: {
                tooltip: {
                    callbacks: { label: ctx => `${ctx.dataset.label}: ${ctx.dataset.raw[ctx.dataIndex]} nokta (%${fmtTr(ctx.parsed.y, 1)})` }
                }
            }
        }
    });

    document.querySelector('#tblExecSummary tbody').innerHTML = dashData.executive_summary.map(r => `
        <tr><td style="font-weight:700;">${r.boyut}</td><td>${r.bugday}</td><td>${r.aycicegi}</td><td style="color:#475569;">${r.yorum}</td></tr>
    `).join('');

    document.querySelector('#tblProvincial tbody').innerHTML = dashData.provincial_detail.map(r => {
        const badgeCls = r.risk.includes('Çok') ? 'b-high' : (r.risk.includes('Yüksek') || r.risk.includes('Orta-Yüksek') ? 'b-med' : 'b-low');
        const ayD = (r.ay_delta > 0 ? '+' : '') + fmtTr(r.ay_delta, 2);
        const buD = (r.bu_delta > 0 ? '+' : '') + fmtTr(r.bu_delta, 2);
        return `
            <tr>
                <td style="font-weight:700;">${r.bolge} (${r.n})</td>
                <td><b>${fmtTr(r.ay_mevcut, 2)}</b> → <b>${fmtTr(r.ay_2099, 2)}</b> (${ayD})<br><span style="color:#64748b;font-size:11px;">${r.ay_mevcut_cls} → ${r.ay_2099_cls}</span></td>
                <td><b>${fmtTr(r.bu_mevcut, 2)}</b> → <b>${fmtTr(r.bu_2099, 2)}</b> (${buD})<br><span style="color:#64748b;font-size:11px;">${r.bu_mevcut_cls} → ${r.bu_2099_cls}</span></td>
                <td><span class="badge ${badgeCls}">${r.risk}</span></td>
                <td><b>${r.strateji}:</b> ${r.eylem}</td>
            </tr>
        `;
    }).join('');
}

// =============================================================================
// SEKME 2: GEÇMİŞ DÖNEM (2014–2024)
// =============================================================================
window.setContribCrop = function (crop) {
    contribCrop = crop;
    document.getElementById('btnC2Bu').classList.toggle('active', crop === 'bugday');
    document.getElementById('btnC2Ay').classList.toggle('active', crop === 'aycicegi');
    renderContribChart();
};

window.setSoilDistMode = function (mode) {
    soilDistMode = mode;
    document.getElementById('btnSoilTex').classList.toggle('active', mode === 'tex');
    document.getElementById('btnSoilDep').classList.toggle('active', mode === 'dep');
    renderSoilDistChart();
};

window.setSoilRegDistMode = function (mode) {
    soilRegDistMode = mode;
    document.getElementById('btnSoilRegTex').classList.toggle('active', mode === 'tex');
    document.getElementById('btnSoilRegDep').classList.toggle('active', mode === 'dep');
    renderSoilRegDistChart();
};

function renderContribChart() {
    const rows = dashData.baseline_regional;
    const isBu = contribCrop === 'bugday';
    makeChart('c2_contrib', 'c2_contrib', {
        type: 'bar',
        data: {
            labels: rows.map(r => r.bolge),
            datasets: [
                { label: 'İklim Katkısı (maks 77,20)',      data: rows.map(r => isBu ? r.bu_iklim : r.ay_iklim), backgroundColor: '#2563eb' },
                { label: 'Toprak Katkısı (maks 16,93)',     data: rows.map(r => isBu ? r.bu_toprak : r.ay_toprak), backgroundColor: '#8d6e63' },
                { label: 'Topoğrafya Katkısı (maks 5,87)',  data: rows.map(r => isBu ? r.bu_topo : r.ay_topo), backgroundColor: '#16a34a' }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { x: { stacked: true }, y: { stacked: true, max: 100, title: { display: true, text: 'Puan Katkısı' } } },
            plugins: { tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${fmtTr(ctx.parsed.y, 2)} puan` } } }
        }
    });
}

function renderSoilDistChart() {
    if (soilDistMode === 'tex') {
        document.getElementById('titleC2SoilDist').textContent = '283 Noktanın Toprak Bünyesi (Tekstür) Dağılımı';
        document.getElementById('subC2SoilDist').textContent = 'Killi Tın (78), Kumlu Killi Tın (55) ve Kil (51) bölgedeki başlıca toprak bünyeleridir';
        const rows = dashData.soil_charts.texture_dist;
        makeChart('c2_soilDist', 'c2_soilDist', {
            type: 'bar',
            data: {
                labels: rows.map(r => r.ad),
                datasets: [{ label: 'Nokta Sayısı (n)', data: rows.map(r => r.n), backgroundColor: '#8d6e63' }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: { callbacks: { label: ctx => `${ctx.parsed.x} nokta (%${fmtTr((ctx.parsed.x / 283) * 100, 1)})` } }
                }
            }
        });
    } else {
        document.getElementById('titleC2SoilDist').textContent = '283 Noktanın Toprak Derinliği Sınıf Dağılımı';
        document.getElementById('subC2SoilDist').textContent = 'Noktaların yarısı Derin (A: 143, %50,5), %23,0\'ı Sığ (C: 65) sınıfındadır';
        const rows = dashData.soil_charts.depth_dist;
        makeChart('c2_soilDist', 'c2_soilDist', {
            type: 'bar',
            data: {
                labels: rows.map(r => r.ad),
                datasets: [{ label: 'Nokta Sayısı (n)', data: rows.map(r => r.n), backgroundColor: ['#1a9641', '#a6d96a', '#fdae61', '#d7191c'] }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: { callbacks: { label: ctx => `${ctx.parsed.y} nokta (%${fmtTr((ctx.parsed.y / 283) * 100, 1)})` } }
                }
            }
        });
    }
}

function renderSoilRegDistChart() {
    const sc = dashData.soil_charts;
    if (soilRegDistMode === 'tex') {
        document.getElementById('titleC2SoilRegDist').textContent = 'İl / Alt Bölge Bazlı Toprak Tekstürü Dağılımı';
        document.getElementById('subC2SoilRegDist').textContent = 'Edirne ve Kırklareli\'nde kumlu tın (SL/SCL), Tekirdağ ve İstanbul\'da ağır killi (CL/C) bünye artar';
        const rows = sc.regional_texture || [];
        const pct = (val, n) => Number(((val / Math.max(1, n)) * 100).toFixed(1));
        makeChart('c2_soilRegDist', 'c2_soilRegDist', {
            type: 'bar',
            data: {
                labels: rows.map(r => `${r.bolge} (${r.n})`),
                datasets: [
                    { label: 'Killi Tın (CL)',        data: rows.map(r => pct(r.CL, r.n)),    raw: rows.map(r => r.CL),    backgroundColor: '#78350f' },
                    { label: 'Kumlu Killi Tın (SCL)', data: rows.map(r => pct(r.SCL, r.n)),   raw: rows.map(r => r.SCL),   backgroundColor: '#b45309' },
                    { label: 'Kil (C)',               data: rows.map(r => pct(r.C, r.n)),     raw: rows.map(r => r.C),     backgroundColor: '#451a03' },
                    { label: 'Kumlu Tın (SL)',        data: rows.map(r => pct(r.SL, r.n)),    raw: rows.map(r => r.SL),    backgroundColor: '#f59e0b' },
                    { label: 'Tın (L)',               data: rows.map(r => pct(r.L, r.n)),     raw: rows.map(r => r.L),     backgroundColor: '#10b981' },
                    { label: 'Siltli Tın (SiL)',      data: rows.map(r => pct(r.SiL, r.n)),   raw: rows.map(r => r.SiL),   backgroundColor: '#0284c7' },
                    { label: 'Diğer (SC/SiC/LS)',     data: rows.map(r => pct(r.Diger, r.n)), raw: rows.map(r => r.Diger), backgroundColor: '#94a3b8' }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: { x: { stacked: true }, y: { stacked: true, max: 100, ticks: { callback: v => '%' + v } } },
                plugins: {
                    tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${ctx.dataset.raw[ctx.dataIndex]} nokta (%${fmtTr(ctx.parsed.y, 1)})` } }
                }
            }
        });
    } else {
        document.getElementById('titleC2SoilRegDist').textContent = 'İl / Alt Bölge Bazlı Toprak Derinliği Dağılımı';
        document.getElementById('subC2SoilRegDist').textContent = 'Edirne ve Kırklareli\'nde derin (A) profiller baskınken, Gelibolu\'da sığ/çok sığ (C/D) profiller yoğundur';
        const rows = sc.regional_depth || [];
        const pct = (val, n) => Number(((val / Math.max(1, n)) * 100).toFixed(1));
        makeChart('c2_soilRegDist', 'c2_soilRegDist', {
            type: 'bar',
            data: {
                labels: rows.map(r => `${r.bolge} (${r.n})`),
                datasets: [
                    { label: 'A — Derin (>90 cm)',       data: rows.map(r => pct(r.A, r.n)), raw: rows.map(r => r.A), backgroundColor: '#1a9641' },
                    { label: 'B — Orta (50–90 cm)',      data: rows.map(r => pct(r.B, r.n)), raw: rows.map(r => r.B), backgroundColor: '#a6d96a' },
                    { label: 'C — Sığ (20–50 cm)',       data: rows.map(r => pct(r.C, r.n)), raw: rows.map(r => r.C), backgroundColor: '#fdae61' },
                    { label: 'D — Çok Sığ (<20 cm)',     data: rows.map(r => pct(r.D, r.n)), raw: rows.map(r => r.D), backgroundColor: '#d7191c' }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: { x: { stacked: true }, y: { stacked: true, max: 100, ticks: { callback: v => '%' + v } } },
                plugins: {
                    tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${ctx.dataset.raw[ctx.dataIndex]} nokta (%${fmtTr(ctx.parsed.y, 1)})` } }
                }
            }
        });
    }
}

window.renderStationKarne = async function () {
    const sel = document.getElementById('selStation');
    const body = document.getElementById('stationKarneBody');
    if (!sel || !body) return;
    try {
        const gj = await loadStaticJson('data/harita_istasyon_iklim.json');
        const features = (gj.features || []).slice().sort((a, b) =>
            String(a.properties.istasyon_adi).localeCompare(String(b.properties.istasyon_adi), 'tr')
        );
        if (!sel.options.length) {
            sel.innerHTML = features.map(f => {
                const p = f.properties;
                return `<option value="${p.id}">${p.istasyon_adi} (No: ${p.id} · Rakım ${p.rakim} m)</option>`;
            }).join('');
            const defOpt = features.find(f => String(f.properties.id) === '17056') || features.find(f => String(f.properties.id) === '17050') || features[0];
            if (defOpt) sel.value = String(defOpt.properties.id);
        }
        const f = features.find(x => String(x.properties.id) === String(sel.value)) || features[0];
        const p = f.properties;
        const badgeEl = document.getElementById('stickyStationBadge');
        if (badgeEl) {
            badgeEl.innerHTML = `Rakım: <b>${p.rakim} m</b> &nbsp;·&nbsp; Buğday GC: <b>${fmtTr(p.tgc_b, 2)} °C / ${fmtTr(p.ygc_b, 1)} mm</b> &nbsp;·&nbsp; Ayçiçeği FS: <b>${fmtTr(p.tfs_ac, 2)} °C / ${fmtTr(p.yfs_ac, 1)} mm</b>`;
        }
        renderMiniMap({
            id: 'mapKarneStation',
            features,
            selectedId: p.id,
            accentColor: '#2563eb',
            getId: x => x.properties.id,
            getLabel: x => `${x.properties.istasyon_adi} (${x.properties.id})`,
            getDotColor: () => '#60a5fa',
            onSelect: (fid) => { sel.value = fid; renderStationKarne(); }
        });
        const stSeries = await loadStationSeries(p.id).catch(() => null);
        const yearly = (stSeries && Array.isArray(stSeries.yearly)) ? stSeries.yearly : [];

        const avgMetric = (rows, key) => {
            const vals = rows.map(y => y[key]).filter(v => v !== null && v !== undefined && Number.isFinite(Number(v)));
            return vals.length ? vals.reduce((s, v) => s + Number(v), 0) / vals.length : null;
        };

        let rainRows = yearly.filter(y => y.yil < 2024 && y.n_days >= 292 && y.rain !== null && y.rain !== undefined);
        let rainSubPrefix = 'tam yıl ort.';
        if (!rainRows.length) {
            rainRows = yearly.filter(y => y.n_days >= 250 && y.rain !== null && y.rain !== undefined);
            rainSubPrefix = 'yıl ort.';
        }
        if (!rainRows.length) {
            rainRows = yearly.filter(y => y.rain !== null && y.rain !== undefined);
            rainSubPrefix = 'gözlem yılı ort.';
        }
        const avgYearRain = avgMetric(rainRows, 'rain');
        let rainSpanText = '-';
        if (rainRows.length) {
            const rMinYr = Math.min(...rainRows.map(y => Number(y.yil)));
            const rMaxYr = Math.max(...rainRows.map(y => Number(y.yil)));
            const spanStr = (rMinYr === rMaxYr) ? `${rMinYr}` : `${rMinYr}–${rMaxYr}`;
            rainSpanText = `${rainRows.length} ${rainSubPrefix} (${spanStr})`;
        }

        let tempRows = yearly.filter(y => y.n_days >= 250 && y.tmean !== null && y.tmean !== undefined);
        if (!tempRows.length) tempRows = yearly.filter(y => y.tmean !== null && y.tmean !== undefined);
        const avgYearTemp = avgMetric(tempRows, 'tmean');

        let recTmax = null, recDateStr = '';
        if (stSeries && Array.isArray(stSeries.daily)) {
            for (const r of stSeries.daily) {
                const tx = r[2];
                if (tx !== null && tx !== undefined && Number.isFinite(Number(tx))) {
                    const nTx = Number(tx);
                    if (recTmax === null || nTx > recTmax) {
                        recTmax = nTx;
                        recDateStr = r[0] || '';
                    }
                }
            }
        }
        const recDateTr = recDateStr ? recDateStr.split('-').reverse().join('.') : '';

        let hotRows = yearly.filter(y => y.n_days >= 250 && y.g30 !== null && y.g30 !== undefined);
        if (!hotRows.length) hotRows = yearly.filter(y => y.g30 !== null && y.g30 !== undefined);
        const avgG30 = avgMetric(hotRows, 'g30');
        const avgG35 = avgMetric(hotRows, 'g35');

        body.innerHTML = `
            <div class="karne-kpis">
                <div class="mini-kpi"><div class="mini-kpi-lbl">İstasyon &amp; Rakım</div><div class="mini-kpi-val">${p.istasyon_adi}</div><div class="mini-kpi-sub">Kod: ${p.id} · ${p.rakim} m</div></div>
                <div class="mini-kpi"><div class="mini-kpi-lbl">Yıllık Ort. Yağış</div><div class="mini-kpi-val">${avgYearRain !== null ? fmtTr(avgYearRain, 1) + ' mm/yıl' : 'Veri Yok'}</div><div class="mini-kpi-sub">${rainSpanText}</div></div>
                <div class="mini-kpi"><div class="mini-kpi-lbl">Ort. Sıcaklık &amp; Rekor</div><div class="mini-kpi-val">${avgYearTemp !== null ? fmtTr(avgYearTemp, 2) + ' °C' : 'Veri Yok'}</div><div class="mini-kpi-sub">Rekor Tmax: ${recTmax !== null ? fmtTr(recTmax, 1) + ' °C' + (recDateTr ? ' (' + recDateTr + ')' : '') : '-'}</div></div>
                <div class="mini-kpi"><div class="mini-kpi-lbl">Yıllık Ort. Sıcak Gün</div><div class="mini-kpi-val">${avgG30 !== null ? fmtTr(avgG30, 1) + ' gün/yıl' : 'Veri Yok'}</div><div class="mini-kpi-sub">≥30°C · Aşırı ≥35°C: ${avgG35 !== null ? fmtTr(avgG35, 1) + ' gün' : '-'}</div></div>
            </div>
            <div class="table-wrap">
                <table class="dash-table">
                    <thead><tr><th>Fenolojik Evre</th><th>Buğday Tmean (°C)</th><th>Buğday Yağış (mm)</th><th>Ayçiçeği Tmax (°C)</th><th>Ayçiçeği Yağış (mm)</th></tr></thead>
                    <tbody>
                        <tr><td><b>Vejetatif Gelişim (VS)</b></td><td>${fmtTr(p.tvs_b, 2)} °C</td><td>${fmtTr(p.yvs_b, 1)} mm</td><td>${fmtTr(p.tvs_ac, 2)} °C</td><td>${fmtTr(p.yvs_ac, 1)} mm</td></tr>
                        <tr><td><b>Çiçeklenme / Döllenme (FS)</b></td><td>${fmtTr(p.tfs_b, 2)} °C</td><td>${fmtTr(p.yfs_b, 1)} mm</td><td>${fmtTr(p.tfs_ac, 2)} °C</td><td>${fmtTr(p.yfs_ac, 1)} mm</td></tr>
                        <tr><td><b>Olgunlaşma / Dane Dolumu (RS)</b></td><td>${fmtTr(p.trs_b, 2)} °C</td><td>${fmtTr(p.yrs_b, 1)} mm</td><td>${fmtTr(p.trs_ac, 2)} °C</td><td>${fmtTr(p.yrs_ac, 1)} mm</td></tr>
                        <tr class="row-subtotal"><td>Toplam Büyüme Döngüsü (GC)</td><td>${fmtTr(p.tgc_b, 2)} °C</td><td>${fmtTr(p.ygc_b, 1)} mm</td><td>${fmtTr(p.tgc_ac, 2)} °C</td><td>${fmtTr(p.ygc_ac, 1)} mm</td></tr>
                    </tbody>
                </table>
            </div>
        `;
        loadAndRenderStationStudio(p);
    } catch (e) {
        body.textContent = 'İstasyon verisi yüklenemedi: ' + e.message;
    }
};

window.setStationStudioMode = function (mode) {
    stStudioMode = mode;
    document.getElementById('btnStModeRange').classList.toggle('active', mode === 'range');
    document.getElementById('btnStModeYearly').classList.toggle('active', mode === 'yearly');
    document.getElementById('btnStModePhen').classList.toggle('active', mode === 'phenology');
    document.getElementById('stPanelRange').classList.toggle('active', mode === 'range');
    document.getElementById('stPanelYearly').classList.toggle('active', mode === 'yearly');
    document.getElementById('stPanelPhen').classList.toggle('active', mode === 'phenology');
    renderActiveStationStudioCharts();
};

window.selectStationYear = function (yr) {
    for (let y = 2014; y <= 2024; y++) {
        const b = document.getElementById('btnStYr' + y);
        if (b) b.classList.toggle('active', yr !== 'all' && Number(yr) === y);
    }
    const bAll = document.getElementById('btnStYrAll');
    if (bAll) bAll.classList.toggle('active', yr === 'all');

    const sEl = document.getElementById('stDateStart');
    const eEl = document.getElementById('stDateEnd');
    if (yr === 'all') {
        sEl.value = '2014-01-01';
        eEl.value = '2024-11-14';
    } else {
        const yNum = Number(yr);
        selectedStationYear = yNum;
        sEl.value = `${yNum}-01-01`;
        eEl.value = (yNum === 2024) ? '2024-11-14' : `${yNum}-12-31`;
    }
    renderStationRangeChart();
};

function renderStationCropSeasonCharts() {
    if (!activeStationSeries) return;
    const daily = activeStationSeries.daily || [];
    const yr = selectedStationYear || 2024;

    const buildCropBandChart = ({ canvasId, chartKey, titleId, ribbonId, titleText, startDate, endDate, tempIdx, tempLabel, phases }) => {
        const titleEl = document.getElementById(titleId);
        const ribEl = document.getElementById(ribbonId);
        if (titleEl) titleEl.textContent = titleText;

        const rows = daily.filter(r => r[0] >= startDate && r[0] <= endDate);
        if (!rows.length) {
            if (ribEl) ribEl.innerHTML = '<span class="phase-chip">Bu sezon için istasyonda yeterli günlük kayıt yok</span>';
            killChart(chartKey);
            return;
        }

        const bands = [];
        const chips = [];
        const rowPhaseNames = rows.map(() => '');

        let gcSumT = 0, gcCntT = 0, gcRain = 0;
        rows.forEach(r => {
            if (r[tempIdx] !== null && r[tempIdx] !== undefined) { gcSumT += r[tempIdx]; gcCntT++; }
            if (r[3] !== null && r[3] !== undefined) gcRain += r[3];
        });

        phases.forEach(ph => {
            let sIdx = -1, eIdx = -1, sumT = 0, cntT = 0, sumR = 0;
            rows.forEach((r, idx) => {
                if (r[0] >= ph.from && r[0] <= ph.to) {
                    if (sIdx === -1) sIdx = idx;
                    eIdx = idx;
                    rowPhaseNames[idx] = ph.label;
                    if (r[tempIdx] !== null && r[tempIdx] !== undefined) { sumT += r[tempIdx]; cntT++; }
                    if (r[3] !== null && r[3] !== undefined) sumR += r[3];
                }
            });
            if (sIdx >= 0 && eIdx >= sIdx) {
                bands.push({
                    startIdx: sIdx,
                    endIdx: eIdx,
                    label: ph.shortLabel,
                    bg: ph.bg,
                    border: ph.border,
                    textColor: ph.textColor
                });
                const tStr = cntT ? `${fmtTr(sumT / cntT, 1)} °C` : '-';
                chips.push(`<span class="phase-chip ${ph.chipCls}">${ph.label} (${ph.dates}): ${tStr} · ${fmtTr(sumR, 1)} mm</span>`);
            }
        });
        chips.push(`<span class="phase-chip ph-gc">Toplam Döngü (GC): ${gcCntT ? fmtTr(gcSumT / gcCntT, 1) + ' °C' : '-'} · ${fmtTr(gcRain, 1)} mm</span>`);
        if (ribEl) ribEl.innerHTML = chips.join('');

        const xLabels = rows.map(r => `${r[0].slice(8, 10)}.${r[0].slice(5, 7)}`);
        makeChart(chartKey, canvasId, {
            data: {
                labels: xLabels,
                datasets: [
                    { type: 'bar',  label: 'Günlük Yağış (mm)', data: rows.map(r => r[3] ?? 0), backgroundColor: '#2563eb', yAxisID: 'yR', order: 2 },
                    { type: 'line', label: tempLabel,           data: rows.map(r => r[tempIdx]), borderColor: '#dc2626', backgroundColor: '#dc2626', borderWidth: 2.2, pointRadius: 0, spanGaps: true, tension: 0.15, yAxisID: 'yT', order: 1 }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                layout: { padding: { top: 6 } },
                scales: {
                    x: { ticks: { maxTicksLimit: 14 } },
                    yR: { type: 'linear', position: 'left', min: 0, title: { display: true, text: 'Günlük Yağış (mm)' } },
                    yT: { type: 'linear', position: 'right', grid: { drawOnChartArea: false }, title: { display: true, text: tempLabel } }
                },
                plugins: {
                    phenBands: bands,
                    tooltip: {
                        callbacks: {
                            title: (items) => {
                                const idx = items[0].dataIndex;
                                const ph = rowPhaseNames[idx] ? ` — ${rowPhaseNames[idx]}` : '';
                                return `${rows[idx][0]}${ph}`;
                            }
                        }
                    }
                }
            },
            plugins: [phenBandsPlugin]
        });
    };

    const harvY = (yr === 2014) ? 2015 : yr;
    const sowY  = harvY - 1;
    const buNote = (yr === 2014) ? '2014–2015 Sezonu (İlk Tam Kışlık Döngü)' : `${sowY}–${harvY} Sezonu`;

    buildCropBandChart({
        canvasId: 'c2_stCropBu',
        chartKey: 'c2_stCropBu',
        titleId: 'titleC2CropBu',
        ribbonId: 'ribbonC2CropBu',
        titleText: `🌾 Ekmeklik Kışlık Buğday — ${buNote} Günlük Ortalama Sıcaklık (Tmean) & Yağış ve Ara Dönemler (10 Kas – 09 Tem)`,
        startDate: `${sowY}-11-10`,
        endDate:   `${harvY}-07-09`,
        tempIdx: 1,
        tempLabel: 'Ort. Sıcaklık Tmean (°C)',
        phases: [
            { label: 'Vejetatif (VS)',    shortLabel: 'Vejetatif (VS)', dates: '10 Kas–09 Mar', from: `${sowY}-11-10`,  to: `${harvY}-03-09`, bg: 'rgba(13, 148, 136, 0.11)',  border: 'rgba(13, 148, 136, 0.55)',  textColor: '#0f766e', chipCls: 'ph-vs' },
            { label: 'Ara Dönem (Bahar)', shortLabel: 'Ara Dönem',      dates: '10 Mar–30 Nis', from: `${harvY}-03-10`, to: `${harvY}-04-30`, bg: 'rgba(148, 163, 184, 0.14)', border: 'rgba(100, 116, 139, 0.50)', textColor: '#475569', chipCls: 'ph-gap' },
            { label: 'Çiçeklenme (FS)',   shortLabel: 'Çiçeklenme (FS)',dates: '01 May–14 Haz', from: `${harvY}-05-01`, to: `${harvY}-06-14`, bg: 'rgba(245, 158, 11, 0.16)', border: 'rgba(217, 119, 6, 0.65)',   textColor: '#b45309', chipCls: 'ph-fs' },
            { label: 'Olgunlaşma (RS)',   shortLabel: 'Olgunlaşma (RS)',dates: '15 Haz–09 Tem', from: `${harvY}-06-15`, to: `${harvY}-07-09`, bg: 'rgba(220, 38, 38, 0.13)',  border: 'rgba(220, 38, 38, 0.60)',   textColor: '#b91c1c', chipCls: 'ph-rs' }
        ]
    });

    buildCropBandChart({
        canvasId: 'c2_stCropAy',
        chartKey: 'c2_stCropAy',
        titleId: 'titleC2CropAy',
        ribbonId: 'ribbonC2CropAy',
        titleText: `🌻 Yağlık Ayçiçeği — ${yr} Sezonu Günlük Maksimum Sıcaklık (Tmax) & Yağış ve Ara Dönemler (15 Mar – 17 Tem)`,
        startDate: `${yr}-03-15`,
        endDate:   `${yr}-07-17`,
        tempIdx: 2,
        tempLabel: 'Maks. Sıcaklık Tmax (°C)',
        phases: [
            { label: 'Vejetatif (VS)',    shortLabel: 'Vejetatif (VS)', dates: '15 Mar–18 May', from: `${yr}-03-15`, to: `${yr}-05-18`, bg: 'rgba(13, 148, 136, 0.11)',  border: 'rgba(13, 148, 136, 0.55)',  textColor: '#0f766e', chipCls: 'ph-vs' },
            { label: 'Çiçeklenme (FS)',   shortLabel: 'Çiçeklenme (FS)',dates: '19 May–07 Haz', from: `${yr}-05-19`, to: `${yr}-06-07`, bg: 'rgba(245, 158, 11, 0.18)', border: 'rgba(217, 119, 6, 0.70)',   textColor: '#b45309', chipCls: 'ph-fs' },
            { label: 'Ara Dönem',         shortLabel: 'Ara Dönem',      dates: '08 Haz–27 Haz', from: `${yr}-06-08`, to: `${yr}-06-27`, bg: 'rgba(148, 163, 184, 0.14)', border: 'rgba(100, 116, 139, 0.50)', textColor: '#475569', chipCls: 'ph-gap' },
            { label: 'Olgunlaşma (RS)',   shortLabel: 'Olgunlaşma (RS)',dates: '28 Haz–17 Tem', from: `${yr}-06-28`, to: `${yr}-07-17`, bg: 'rgba(220, 38, 38, 0.13)',  border: 'rgba(220, 38, 38, 0.60)',   textColor: '#b91c1c', chipCls: 'ph-rs' }
        ]
    });
}

window.setStationPhenCrop = function (crop) {
    stPhenCrop = crop;
    document.getElementById('btnStPhenBu').classList.toggle('active', crop === 'BUGDAY');
    document.getElementById('btnStPhenAy').classList.toggle('active', crop === 'AYCICEGI');
    renderStationPhenCharts();
};

window.setStationPhenPhase = function (ph) {
    stPhenPhase = ph;
    ['FS', 'VS', 'RS', 'GC', 'ALL'].forEach(k => {
        const b = document.getElementById('btnStPh_' + k);
        if (b) b.classList.toggle('active', k === ph);
    });
    renderStationPhenCharts();
};

async function loadAndRenderStationStudio(stProps) {
    activeStationMeta = stProps;
    const titleEl = document.getElementById('titleStStudio');
    if (titleEl) titleEl.textContent = `📈 ${stProps.istasyon_adi} (${stProps.id} · Rakım ${stProps.rakim} m) — İklim Zaman Serisi Stüdyosu`;
    try {
        activeStationSeries = await loadStationSeries(stProps.id);
        renderActiveStationStudioCharts();
    } catch (e) {
        const subEl = document.getElementById('subStStudio');
        if (subEl) subEl.textContent = 'İstasyon günlük serisi yüklenemedi: ' + e.message;
    }
}

function renderActiveStationStudioCharts() {
    if (!activeStationSeries) return;
    if (stStudioMode === 'range') renderStationRangeChart();
    else if (stStudioMode === 'yearly') renderStationYearlyCharts();
    else if (stStudioMode === 'phenology') renderStationPhenCharts();
}

window.renderStationRangeChart = function () {
    if (!activeStationSeries) return;
    const sEl = document.getElementById('stDateStart');
    const eEl = document.getElementById('stDateEnd');
    let dStart = sEl.value || '2024-01-01';
    let dEnd   = eEl.value || '2024-11-14';
    if (dStart > dEnd) { const tmp = dStart; dStart = dEnd; dEnd = tmp; }
    const endYr = Number(dEnd.slice(0, 4));
    if (dStart.slice(0, 4) === dEnd.slice(0, 4) && endYr >= 2014 && endYr <= 2024) {
        selectedStationYear = endYr;
    }

    const rows = (activeStationSeries.daily || []).filter(r => r[0] >= dStart && r[0] <= dEnd);
    let sumRain = 0, sumTm = 0, cntTm = 0, maxTx = -999, cnt30 = 0, cnt35 = 0;
    rows.forEach(r => {
        if (r[1] !== null && r[1] !== undefined) { sumTm += r[1]; cntTm++; }
        if (r[2] !== null && r[2] !== undefined) {
            if (r[2] > maxTx) maxTx = r[2];
            if (r[2] >= 30) cnt30++;
            if (r[2] >= 35) cnt35++;
        }
        if (r[3] !== null && r[3] !== undefined) sumRain += r[3];
    });
    const avgTm = cntTm > 0 ? (sumTm / cntTm) : null;

    document.getElementById('stRangeKpis').innerHTML = `
        <div class="mini-kpi"><div class="mini-kpi-lbl">Seçili Aralık &amp; Gün</div><div class="mini-kpi-val">${rows.length} gün</div><div class="mini-kpi-sub">${dStart} → ${dEnd}</div></div>
        <div class="mini-kpi"><div class="mini-kpi-lbl">Toplam QC Yağış</div><div class="mini-kpi-val">${fmtTr(sumRain, 1)} mm</div><div class="mini-kpi-sub">Şüpheli taşmalar ayıklanmıştır</div></div>
        <div class="mini-kpi"><div class="mini-kpi-lbl">Dönem Ort. Sıcaklığı</div><div class="mini-kpi-val">${avgTm !== null ? fmtTr(avgTm, 2) + ' °C' : 'Veri Yok'}</div><div class="mini-kpi-sub">En Yüksek Tmax: ${maxTx > -900 ? fmtTr(maxTx, 1) + ' °C' : '-'}</div></div>
        <div class="mini-kpi"><div class="mini-kpi-lbl">Sıcak Gün Sayısı</div><div class="mini-kpi-val">≥30°C: ${cnt30} gün</div><div class="mini-kpi-sub">Aşırı (≥35°C): ${cnt35} gün</div></div>
    `;

    const isMonthly = rows.length > 400;
    const subEl = document.getElementById('subStStudio');
    if (subEl) {
        subEl.textContent = isMonthly
            ? `Aylık Özet Modu (${rows.length} gün → aylara toplulaştırıldı) · 4 katmanlı QC temizlemeli gözlem verisi`
            : `Günlük Gözlem Modu (${rows.length} gün) · 4 katmanlı QC temizlemeli günlük Tmean, Tmax ve Yağış`;
    }

    let labels = [], tmeanData = [], tmaxData = [], rainData = [];
    if (isMonthly) {
        const buckets = new Map();
        rows.forEach(r => {
            const ym = r[0].slice(0, 7);
            if (!buckets.has(ym)) buckets.set(ym, { tmS: 0, tmN: 0, txS: 0, txN: 0, prS: 0 });
            const b = buckets.get(ym);
            if (r[1] !== null) { b.tmS += r[1]; b.tmN++; }
            if (r[2] !== null) { b.txS += r[2]; b.txN++; }
            if (r[3] !== null) { b.prS += r[3]; }
        });
        buckets.forEach((b, ym) => {
            labels.push(ym);
            tmeanData.push(b.tmN ? Number((b.tmS / b.tmN).toFixed(2)) : null);
            tmaxData.push(b.txN ? Number((b.txS / b.txN).toFixed(2)) : null);
            rainData.push(Number(b.prS.toFixed(1)));
        });
    } else {
        labels = rows.map(r => r[0]);
        tmeanData = rows.map(r => r[1]);
        tmaxData  = rows.map(r => r[2]);
        rainData  = rows.map(r => r[3] ?? 0);
    }

    makeChart('c2_stRange', 'c2_stRange', {
        data: {
            labels,
            datasets: [
                { type: 'bar',  label: isMonthly ? 'Aylık Yağış (mm)' : 'Günlük Yağış (mm)', data: rainData,  backgroundColor: '#3b82f6', yAxisID: 'yR', order: 3 },
                { type: 'line', label: 'Maks. Sıcaklık Tmax (°C)', data: tmaxData,  borderColor: '#dc2626', backgroundColor: '#dc2626', borderWidth: 2, pointRadius: isMonthly ? 2.5 : 0, spanGaps: true, yAxisID: 'yT', order: 1 },
                { type: 'line', label: 'Ort. Sıcaklık Tmean (°C)', data: tmeanData, borderColor: '#f59e0b', backgroundColor: '#f59e0b', borderWidth: 2, pointRadius: isMonthly ? 2 : 0,   spanGaps: true, yAxisID: 'yT', order: 2 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            scales: {
                yR: { type: 'linear', position: 'left',  min: 0, title: { display: true, text: isMonthly ? 'Aylık Yağış (mm)' : 'Günlük Yağış (mm)' } },
                yT: { type: 'linear', position: 'right', grid: { drawOnChartArea: false }, title: { display: true, text: 'Sıcaklık (°C)' } }
            }
        }
    });

    renderStationCropSeasonCharts();
};

function renderStationYearlyCharts() {
    const yrs = activeStationSeries.yearly || [];
    const lbls = yrs.map(y => Number(y.yil) === 2024 ? '2024*' : String(y.yil));
    makeChart('c2_stYearly', 'c2_stYearly', {
        data: {
            labels: lbls,
            datasets: [
                { type: 'bar',  label: 'Yıllık Yağış (mm)',  data: yrs.map(y => y.rain),  backgroundColor: '#3b82f6', yAxisID: 'yR', order: 3 },
                { type: 'line', label: 'Ort. Tmax (°C)',     data: yrs.map(y => y.tmax),  borderColor: '#dc2626', borderWidth: 2.5, pointRadius: 3.5, yAxisID: 'yT', order: 1 },
                { type: 'line', label: 'Ort. Tmean (°C)',    data: yrs.map(y => y.tmean), borderColor: '#f59e0b', borderWidth: 2.5, pointRadius: 3.5, yAxisID: 'yT', order: 2 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                yR: { type: 'linear', position: 'left', min: 0, title: { display: true, text: 'Yağış (mm)' } },
                yT: { type: 'linear', position: 'right', grid: { drawOnChartArea: false }, title: { display: true, text: 'Sıcaklık (°C)' } }
            }
        }
    });

    makeChart('c2_stYearlyHot', 'c2_stYearlyHot', {
        type: 'bar',
        data: {
            labels: lbls,
            datasets: [
                { label: 'Sıcak Gün (≥ 30 °C)',       data: yrs.map(y => y.g30), backgroundColor: '#f59e0b' },
                { label: 'Aşırı Sıcak Gün (≥ 35 °C)', data: yrs.map(y => y.g35), backgroundColor: '#b91c1c' }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { min: 0, title: { display: true, text: 'Gün Sayısı / Yıl' } } }
        }
    });
}

function renderStationPhenCharts() {
    if (!activeStationSeries) return;
    const isBu = stPhenCrop === 'BUGDAY';
    const rows = (activeStationSeries.phenology && activeStationSeries.phenology[stPhenCrop]) || [];
    const lbls = rows.map(r => r.yil);
    const cropTitle = isBu ? 'Buğday' : 'Ayçiçeği';
    const tempType = isBu ? 'Tmean' : 'Tmax';
    const phaseMeta = {
        VS:  { name: 'Vejetatif Gelişim (VS)',     tCode: 'TVS', yCode: 'YVS', tKey: 'tvs', yKey: 'yvs' },
        FS:  { name: 'Çiçeklenme / Döllenme (FS)', tCode: 'TFS', yCode: 'YFS', tKey: 'tfs', yKey: 'yfs' },
        RS:  { name: 'Olgunlaşma (RS)',            tCode: 'TRS', yCode: 'YRS', tKey: 'trs', yKey: 'yrs' },
        GC:  { name: 'Toplam Döngü (GC)',          tCode: 'TGC', yCode: 'YGC', tKey: 'tgc', yKey: 'ygc' }
    };

    const legendEl = document.getElementById('stPhenFaoLegend');
    const tblEl = document.getElementById('stPhenFaoTable');

    if (stPhenPhase !== 'ALL' && phaseMeta[stPhenPhase]) {
        const pm = phaseMeta[stPhenPhase];
        const tBands = FAO_CLIMATE_LIMITS[stPhenCrop][pm.tCode];
        const yBands = FAO_CLIMATE_LIMITS[stPhenCrop][pm.yCode];

        document.getElementById('titleC2StPhenTemp').textContent = `🌡️ ${cropTitle} (${tempType}) — ${pm.name} Sıcaklık Seyri ve FAO Eşikleri (°C)`;
        document.getElementById('titleC2StPhenRain').textContent = `💧 ${cropTitle} — ${pm.name} Yağış Seyri ve FAO Eşikleri (mm)`;

        if (legendEl) {
            const limList = (dashData && dashData.fao_limits_table && dashData.fao_limits_table[stPhenCrop]) || [];
            const fmtRow = (code, label, unit) => {
                const row = limList.find(x => x.kod === code);
                if (!row) return '';
                const chips = ['S1', 'S2', 'S3', 'N1', 'N2']
                    .filter(c => row[c] && row[c] !== '—')
                    .map(c => `<span class="phen-fao-chip">${clsPill(c)} <span>${row[c]} ${unit}</span></span>`)
                    .join('');
                return `<div class="phen-fao-row"><span class="phen-fao-row-lbl">${label}:</span>${chips}</div>`;
            };
            legendEl.innerHTML =
                fmtRow(pm.tCode, `🌡️ ${pm.tCode} (${tempType}) Eşikleri`, '°C') +
                fmtRow(pm.yCode, `💧 ${pm.yCode} Yağış Eşikleri`, 'mm');
        }

        const tVals = rows.map(r => r[pm.tKey]);
        const tClasses = tVals.map(v => classifyClimateFao(stPhenCrop, pm.tCode, v));
        const tBounds = computeFaoYBounds(tVals, tBands, false);

        makeChart('c2_stPhenTemp', 'c2_stPhenTemp', {
            type: 'line',
            data: {
                labels: lbls,
                datasets: [{
                    label: `${pm.tCode} (${tempType})`,
                    data: tVals,
                    borderColor: '#1e293b',
                    backgroundColor: '#1e293b',
                    borderWidth: 2.3,
                    pointRadius: 6,
                    pointHoverRadius: 8,
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 1.8,
                    pointBackgroundColor: tClasses.map(c => (FAO_CLS_STYLE[c] ? FAO_CLS_STYLE[c].solid : '#64748b')),
                    spanGaps: true,
                    tension: 0.2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { min: tBounds.min, max: tBounds.max, title: { display: true, text: 'Sıcaklık (°C)' } }
                },
                plugins: {
                    legend: { display: false },
                    faoYBands: tBands,
                    tooltip: {
                        callbacks: {
                            label: (ctx) => {
                                const c = tClasses[ctx.dataIndex];
                                return `${pm.tCode}: ${fmtTr(ctx.parsed.y, 2)} °C${c ? ' · ' + c + ' (' + faoScore(c) + ' puan)' : ''}`;
                            }
                        }
                    }
                }
            },
            plugins: [faoYBandsPlugin]
        });

        const yVals = rows.map(r => r[pm.yKey]);
        const yClasses = yVals.map(v => classifyClimateFao(stPhenCrop, pm.yCode, v));
        const yBounds = computeFaoYBounds(yVals, yBands, true);

        makeChart('c2_stPhenRain', 'c2_stPhenRain', {
            type: 'bar',
            data: {
                labels: lbls,
                datasets: [{
                    label: `${pm.yCode} Yağış`,
                    data: yVals,
                    backgroundColor: yClasses.map(c => (FAO_CLS_STYLE[c] ? FAO_CLS_STYLE[c].solid : '#64748b')),
                    borderColor: '#0f172a',
                    borderWidth: 1,
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { min: yBounds.min, max: yBounds.max, title: { display: true, text: 'Yağış (mm)' } }
                },
                plugins: {
                    legend: { display: false },
                    faoYBands: yBands,
                    tooltip: {
                        callbacks: {
                            label: (ctx) => {
                                const c = yClasses[ctx.dataIndex];
                                return `${pm.yCode}: ${fmtTr(ctx.parsed.y, 1)} mm${c ? ' · ' + c + ' (' + faoScore(c) + ' puan)' : ''}`;
                            }
                        }
                    }
                }
            },
            plugins: [faoYBandsPlugin]
        });
    } else {
        document.getElementById('titleC2StPhenTemp').textContent = `🌡️ ${cropTitle} (${tempType}) Fenolojik Sıcaklık Seyri (°C)`;
        document.getElementById('titleC2StPhenRain').textContent = `💧 ${cropTitle} Fenolojik Yağış Seyri (mm)`;
        if (legendEl) {
            legendEl.innerHTML = `<div class="phen-fao-row"><span><b>Bilgi:</b> Tüm 4 evre karşılaştırma görünümündesiniz. Her evrenin yatay <b>S1 / S2 / S3 / N1 / N2</b> FAO uygunluk eşik bantlarını grafik üzerinde görmek için yukarıdan <b>Çiçeklenme (FS)</b>, <b>Vejetatif (VS)</b>, <b>Olgunlaşma (RS)</b> veya <b>Toplam (GC)</b> butonunu seçin; tüm sınıflar aşağıdaki yıllık matriste listelenmektedir.</span></div>`;
        }

        makeChart('c2_stPhenTemp', 'c2_stPhenTemp', {
            type: 'line',
            data: {
                labels: lbls,
                datasets: [
                    { label: 'Olgunlaşma (RS)', data: rows.map(r => r.trs), param: 'TRS', borderColor: '#dc2626', borderWidth: 2.5, spanGaps: true, tension: 0.2 },
                    { label: 'Çiçeklenme (FS)', data: rows.map(r => r.tfs), param: 'TFS', borderColor: '#ea580c', borderWidth: 2.5, spanGaps: true, tension: 0.2 },
                    { label: 'Büyüme (GC)',     data: rows.map(r => r.tgc), param: 'TGC', borderColor: '#2563eb', borderWidth: 2.5, spanGaps: true, tension: 0.2 },
                    { label: 'Vejetatif (VS)',  data: rows.map(r => r.tvs), param: 'TVS', borderColor: '#0d9488', borderWidth: 2.5, spanGaps: true, tension: 0.2 }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: { y: { title: { display: true, text: 'Sıcaklık (°C)' } } },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: ctx => {
                                const c = classifyClimateFao(stPhenCrop, ctx.dataset.param, ctx.parsed.y);
                                return `${ctx.dataset.label}: ${fmtTr(ctx.parsed.y, 2)} °C${c ? ' [' + c + ']' : ''}`;
                            }
                        }
                    }
                }
            }
        });

        makeChart('c2_stPhenRain', 'c2_stPhenRain', {
            type: 'bar',
            data: {
                labels: lbls,
                datasets: [
                    { label: 'Vejetatif (YVS)',  data: rows.map(r => r.yvs), param: 'YVS', backgroundColor: '#0284c7' },
                    { label: 'Çiçeklenme (YFS)', data: rows.map(r => r.yfs), param: 'YFS', backgroundColor: '#f59e0b' },
                    { label: 'Olgunlaşma (YRS)', data: rows.map(r => r.yrs), param: 'YRS', backgroundColor: '#dc2626' },
                    { label: 'Toplam (YGC)',     data: rows.map(r => r.ygc), param: 'YGC', backgroundColor: '#1e3a8a' }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: { y: { min: 0, title: { display: true, text: 'Yağış (mm)' } } },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: ctx => {
                                const c = classifyClimateFao(stPhenCrop, ctx.dataset.param, ctx.parsed.y);
                                return `${ctx.dataset.label}: ${fmtTr(ctx.parsed.y, 1)} mm${c ? ' [' + c + ']' : ''}`;
                            }
                        }
                    }
                }
            }
        });
    }

    if (tblEl) {
        const hl = (ph) => (stPhenPhase === ph ? 'phen-col-hl' : '');
        const cellHtml = (val, dec, unit, param, ph) => {
            if (val === null || val === undefined || !Number.isFinite(Number(val))) {
                return `<td class="${hl(ph)}">-</td>`;
            }
            const c = classifyClimateFao(stPhenCrop, param, val);
            return `<td class="${hl(ph)}"><span class="phen-cell-val">${fmtTr(val, dec)}${unit} ${c ? clsPill(c) : ''}</span></td>`;
        };
        const bodyRows = rows.map(r => `
            <tr>
                <td><b>${r.yil}</b></td>
                ${cellHtml(r.tvs, 2, '°', 'TVS', 'VS')}
                ${cellHtml(r.yvs, 1, ' mm', 'YVS', 'VS')}
                ${cellHtml(r.tfs, 2, '°', 'TFS', 'FS')}
                ${cellHtml(r.yfs, 1, ' mm', 'YFS', 'FS')}
                ${cellHtml(r.trs, 2, '°', 'TRS', 'RS')}
                ${cellHtml(r.yrs, 1, ' mm', 'YRS', 'RS')}
                ${cellHtml(r.tgc, 2, '°', 'TGC', 'GC')}
                ${cellHtml(r.ygc, 1, ' mm', 'YGC', 'GC')}
            </tr>
        `).join('');

        let avgRow = '';
        if (activeStationMeta) {
            const suf = isBu ? '_b' : '_ac';
            avgRow = `
                <tr class="row-subtotal">
                    <td>10 Yıl Ort. (Model)</td>
                    ${cellHtml(activeStationMeta['tvs' + suf], 2, '°', 'TVS', 'VS')}
                    ${cellHtml(activeStationMeta['yvs' + suf], 1, ' mm', 'YVS', 'VS')}
                    ${cellHtml(activeStationMeta['tfs' + suf], 2, '°', 'TFS', 'FS')}
                    ${cellHtml(activeStationMeta['yfs' + suf], 1, ' mm', 'YFS', 'FS')}
                    ${cellHtml(activeStationMeta['trs' + suf], 2, '°', 'TRS', 'RS')}
                    ${cellHtml(activeStationMeta['yrs' + suf], 1, ' mm', 'YRS', 'RS')}
                    ${cellHtml(activeStationMeta['tgc' + suf], 2, '°', 'TGC', 'GC')}
                    ${cellHtml(activeStationMeta['ygc' + suf], 1, ' mm', 'YGC', 'GC')}
                </tr>
            `;
        }

        tblEl.innerHTML = `
            <table class="dash-table">
                <thead>
                    <tr>
                        <th>Sezon Yılı</th>
                        <th class="${hl('VS')}">TVS (°C)</th><th class="${hl('VS')}">YVS</th>
                        <th class="${hl('FS')}">TFS (°C)</th><th class="${hl('FS')}">YFS</th>
                        <th class="${hl('RS')}">TRS (°C)</th><th class="${hl('RS')}">YRS</th>
                        <th class="${hl('GC')}">TGC (°C)</th><th class="${hl('GC')}">YGC</th>
                    </tr>
                </thead>
                <tbody>${bodyRows}${avgRow}</tbody>
            </table>
        `;
    }
}

window.setSoilThematic = function (key) {
    soilThematicKey = key;
    ['ph', 'om', 'ec', 'egim', 'tekstur', 'derinlik', 'baki'].forEach(k => {
        const b = document.getElementById('btnSoilTh_' + k);
        if (b) b.classList.toggle('active', k === key);
    });
    renderSoilKarne();
};

window.setSoilThematicCrop = function (crop) {
    soilThematicCrop = crop;
    const bBu = document.getElementById('btnSoilThCropBu');
    const bAy = document.getElementById('btnSoilThCropAy');
    if (bBu) bBu.classList.toggle('active', crop === 'BUGDAY');
    if (bAy) bAy.classList.toggle('active', crop === 'AYCICEGI');
    renderSoilKarne();
};

const FAO_SUIT_CLASSES = ['S1', 'S2', 'S3', 'N1', 'N2'];
const FAO_SUIT_META = {
    S1: { color: '#1a9641', label: 'Çok Uygun' },
    S2: { color: '#a6d96a', label: 'Orta Uygun' },
    S3: { color: '#fdae61', label: 'Az Uygun' },
    N1: { color: '#d7191c', label: 'Uygun Değil' },
    N2: { color: '#8B0000', label: 'Hiç Uygun Değil' }
};

function getSoilFaoRangeMap(crop, faoKod) {
    const out = { S1: '—', S2: '—', S3: '—', N1: '—', N2: '—' };
    if (!faoKod || !dashData || !dashData.fao_limits_table) return out;
    const row = (dashData.fao_limits_table[crop] || []).find(r => r.kod === faoKod);
    if (!row) return out;
    FAO_SUIT_CLASSES.forEach(c => {
        let txt = String(row[c] || '—').trim();
        if (faoKod === 'PH' && crop === 'BUGDAY' && txt === '6,5 – 7 / 7 – 7,5') txt = '6,5 – 7,5';
        out[c] = txt;
    });
    return out;
}

function shortFaoTick(cls, rangeTxt) {
    const t = String(rangeTxt || '—').trim();
    if (t === '—') return [cls, '—'];
    const compact = t.length > 16 ? t.slice(0, 15).trim() + '…' : t;
    return [cls, compact];
}

const SOIL_THEMATIC_CFG = {
    ph: {
        type: 'num', faoKod: 'PH', clsKey: 'Toprak pH Sınıfı',
        title: 'Toprak Reaksiyonu (pH) — Dağılım ve Bölgesel Özet (n = 283)', unit: '', dec: 2,
        getVal: p => Number(p.ph),
        bins: [
            { label: '< 5,5 (Kuvvetli Asidik)',   test: v => v < 5.5,              color: '#dc2626' },
            { label: '5,5 – 6,5 (Hafif Asidik)',   test: v => v >= 5.5 && v < 6.5,  color: '#f59e0b' },
            { label: '6,5 – 7,5 (Nötr / İdeal)',   test: v => v >= 6.5 && v <= 7.5, color: '#16a34a' },
            { label: '7,5 – 8,2 (Hafif Alkali)',   test: v => v > 7.5 && v <= 8.2,  color: '#0284c7' },
            { label: '> 8,2 (Kuvvetli Alkali)',    test: v => v > 8.2,              color: '#6d28d9' }
        ]
    },
    om: {
        type: 'num', faoKod: 'OM', clsKey: 'Organik Madde Sınıfı',
        title: 'Organik Madde (OM, %) — Dağılım ve Bölgesel Özet (n = 283)', unit: '%', dec: 2,
        getVal: p => Number(p.om),
        bins: [
            { label: '< %1,0 (Çok Düşük)',  test: v => v < 1.0,              color: '#dc2626' },
            { label: '%1,0 – 1,5 (Düşük)',  test: v => v >= 1.0 && v < 1.5,  color: '#f59e0b' },
            { label: '%1,5 – 2,0 (Orta)',   test: v => v >= 1.5 && v < 2.0,  color: '#eab308' },
            { label: '%2,0 – 3,0 (İyi)',    test: v => v >= 2.0 && v < 3.0,  color: '#84cc16' },
            { label: '≥ %3,0 (Yüksek)',     test: v => v >= 3.0,             color: '#15803d' }
        ]
    },
    ec: {
        type: 'num', faoKod: 'EC', clsKey: 'Tuzluluk (EC) Sınıfı',
        title: 'Elektriksel İletkenlik (EC, dS/m) — Tuzluluk Dağılımı (n = 283)', unit: 'dS/m', dec: 3,
        getVal: p => Number(p.ec || 0) / 1000.0,
        bins: [
            { label: '< 0,10 dS/m (Çok Düşük)',  test: v => v < 0.10,               color: '#16a34a' },
            { label: '0,10 – 0,20 dS/m',         test: v => v >= 0.10 && v < 0.20,  color: '#65a30d' },
            { label: '0,20 – 0,40 dS/m',         test: v => v >= 0.20 && v < 0.40,  color: '#eab308' },
            { label: '0,40 – 1,00 dS/m',         test: v => v >= 0.40 && v < 1.00,  color: '#f97316' },
            { label: '≥ 1,00 dS/m (Tuzlu)',      test: v => v >= 1.00,              color: '#dc2626' }
        ]
    },
    egim: {
        type: 'num', faoKod: 'EGIM', clsKey: 'Eğim Sınıfı',
        title: 'Arazi Eğimi (%, 100 m Tampon Ort.) — Dağılım ve Özet (n = 283)', unit: '%', dec: 2,
        getVal: p => Number(p.ortalama_egim || p.egim || 0),
        bins: [
            { label: '< %3 (Düz / Hafif)',   test: v => v < 3,             color: '#16a34a' },
            { label: '%3 – 6 (Hafif Eğimli)',test: v => v >= 3 && v < 6,   color: '#84cc16' },
            { label: '%6 – 12 (Orta)',       test: v => v >= 6 && v < 12,  color: '#f59e0b' },
            { label: '%12 – 20 (Dik)',       test: v => v >= 12 && v < 20, color: '#ea580c' },
            { label: '≥ %20 (Çok Dik)',      test: v => v >= 20,           color: '#b91c1c' }
        ]
    },
    tekstur: {
        type: 'cat', faoKod: 'TEKSTUR', clsKey: 'Toprak Tekstür Sınıfı',
        title: 'Toprak Tekstürü (Bünye) — Sınıf Dağılımı (n = 283)',
        getCat: p => (String(p.texture || '').trim() || String(p.t || 'Diğer').trim()),
        colors: { 'C L': '#78350f', 'S C L': '#b45309', 'C': '#451a03', 'S L': '#f59e0b', 'L': '#10b981', 'Si L': '#0284c7', 'S C': '#ea580c', 'Si C': '#7c3aed', 'Si C L': '#0d9488', 'L S': '#eab308', 'S': '#fbbf24' }
    },
    derinlik: {
        type: 'cat', faoKod: 'DERINLIK', clsKey: 'Toprak Derinliği Sınıfı',
        title: 'Toprak Derinliği — Sınıf Dağılımı (n = 283)',
        getCat: p => {
            const d = String(p.derinlik_val || '').trim();
            const mp = { A: 'A — Derin (>90 cm)', B: 'B — Orta (50–90 cm)', C: 'C — Sığ (20–50 cm)', D: 'D — Çok Sığ (<20 cm)' };
            return mp[d] || d;
        },
        colors: { 'A — Derin (>90 cm)': '#1a9641', 'B — Orta (50–90 cm)': '#a6d96a', 'C — Sığ (20–50 cm)': '#fdae61', 'D — Çok Sığ (<20 cm)': '#d7191c' }
    },
    baki: {
        type: 'cat', faoKod: 'BAKI', clsKey: 'Bakı Sınıfı',
        title: 'Arazi Bakısı (100 m Ortalama Yön) — Dağılım (n = 283)',
        getCat: p => String(p.ortalama_baki_yon || p.aspect_direction || 'Belirsiz').trim(),
        colors: { 'Güney': '#1a9641', 'Güneydoğu': '#65a30d', 'Güneybatı': '#84cc16', 'Doğu': '#0284c7', 'Batı': '#2563eb', 'Kuzeydoğu': '#f59e0b', 'Kuzeybatı': '#ea580c', 'Kuzey': '#dc2626', 'Düz': '#64748b' }
    }
};

function renderSoilThematicStatsAndChart(features, cropPropsById = {}) {
    const cfg = SOIL_THEMATIC_CFG[soilThematicKey] || SOIL_THEMATIC_CFG.ph;
    const titleEl = document.getElementById('titleSoilThematic');
    const legEl = document.getElementById('soilMapLegend');
    const statsEl = document.getElementById('soilThematicStats');
    const isFao = Boolean(cfg.clsKey && cfg.faoKod);
    const cropLabel = soilThematicCrop === 'BUGDAY' ? 'Buğday' : 'Ayçiçeği';

    if (titleEl) {
        if (isFao) {
            const baseTitle = cfg.title.split(' — ')[0];
            titleEl.textContent = `${baseTitle} — ${cropLabel} FAO Uygunluk Sınıf Dağılımı (n = 283)`;
        } else {
            titleEl.textContent = cfg.title;
        }
    }

    if (isFao) {
        const ranges = getSoilFaoRangeMap(soilThematicCrop, cfg.faoKod);
        const getCls = (id) => {
            const cp = cropPropsById[String(id)];
            const raw = cp ? String(cp[cfg.clsKey] || '').trim() : '';
            return FAO_SUIT_CLASSES.includes(raw) ? raw : 'N2';
        };
        const clsCounts = {};
        FAO_SUIT_CLASSES.forEach(c => { clsCounts[c] = 0; });
        features.forEach(f => { clsCounts[getCls(f.properties.id)]++; });
        const totalN = Math.max(1, features.length);
        const s12Count = clsCounts.S1 + clsCounts.S2;

        if (legEl) {
            legEl.innerHTML = FAO_SUIT_CLASSES.map(c => {
                const rTxt = ranges[c];
                const cnt = clsCounts[c];
                const dimStyle = (rTxt === '—' && cnt === 0) ? 'opacity:0.5;' : '';
                const rPart = rTxt !== '—' ? ` (${rTxt})` : ' (Tanımsız)';
                return `<span class="legend-item" style="${dimStyle}"><span class="legend-dot" style="background:${FAO_SUIT_META[c].color};"></span><b>${c}</b>${rPart}: ${cnt}</span>`;
            }).join('');
        }

        makeChart('c2_soilThematicDist', 'c2_soilThematicDist', {
            type: 'bar',
            data: {
                labels: FAO_SUIT_CLASSES.map(c => shortFaoTick(c, ranges[c])),
                datasets: [{
                    label: 'Nokta Sayısı',
                    data: FAO_SUIT_CLASSES.map(c => clsCounts[c]),
                    backgroundColor: FAO_SUIT_CLASSES.map(c => FAO_SUIT_META[c].color),
                    borderColor: '#1e293b',
                    borderWidth: 0.8,
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            title: (items) => {
                                const c = FAO_SUIT_CLASSES[items[0].dataIndex];
                                const rTxt = ranges[c];
                                return `${c} — ${FAO_SUIT_META[c].label}${rTxt !== '—' ? ' (' + rTxt + ')' : ''}`;
                            },
                            label: ctx => `${ctx.parsed.y} nokta (%${fmtTr((ctx.parsed.y / totalN) * 100, 1)})`
                        }
                    }
                },
                scales: { y: { min: 0, title: { display: true, text: 'Nokta Sayısı (n = 283)' } } }
            }
        });

        if (cfg.type === 'num') {
            const vals = features.map(f => ({
                kod: f.properties.kod,
                bolge: regionFromKod(f.properties.kod),
                v: cfg.getVal(f.properties),
                cls: getCls(f.properties.id)
            })).filter(x => Number.isFinite(x.v));
            const sorted = vals.slice().sort((a, b) => a.v - b.v);
            const n = sorted.length;
            const q = (p) => {
                const pos = (n - 1) * p;
                const lo = Math.floor(pos), hi = Math.ceil(pos);
                return sorted[lo].v + (sorted[hi].v - sorted[lo].v) * (pos - lo);
            };
            const minIt = sorted[0], maxIt = sorted[n - 1];
            const q1 = q(0.25), med = q(0.50), q3 = q(0.75);
            const mean = vals.reduce((s, x) => s + x.v, 0) / n;
            const sd = Math.sqrt(vals.reduce((s, x) => s + Math.pow(x.v - mean, 2), 0) / n);
            const uStr = cfg.unit ? ' ' + cfg.unit : '';

            const regOrder = ['Tekirdağ', 'Edirne', 'Kırklareli', 'İstanbul (Avrupa)', 'Çanakkale (Gelibolu)'];
            const regRows = regOrder.map(reg => {
                const items = vals.filter(x => x.bolge === reg);
                if (!items.length) return '';
                const arr = items.map(x => x.v).sort((a, b) => a - b);
                const rMean = arr.reduce((s, v) => s + v, 0) / arr.length;
                const rMed  = arr[Math.floor(arr.length / 2)];
                const rS12  = items.filter(x => x.cls === 'S1' || x.cls === 'S2').length;
                const rS12Pct = (rS12 / items.length) * 100;
                return `<tr><td><b>${reg}</b> (${arr.length})</td><td>${fmtTr(arr[0], cfg.dec)}</td><td>${fmtTr(rMed, cfg.dec)}</td><td><b>${fmtTr(rMean, cfg.dec)}</b></td><td>${fmtTr(arr[arr.length - 1], cfg.dec)}</td><td><b>%${fmtTr(rS12Pct, 1)}</b> (${rS12})</td></tr>`;
            }).join('');

            if (statsEl) {
                statsEl.innerHTML = `
                    <div class="stat-strip-6">
                        <div class="mini-kpi"><div class="mini-kpi-lbl">En Küçük (Min)</div><div class="mini-kpi-val">${fmtTr(minIt.v, cfg.dec)}${uStr}</div><div class="mini-kpi-sub">Nokta: ${minIt.kod} · ${minIt.cls}</div></div>
                        <div class="mini-kpi"><div class="mini-kpi-lbl">%25 Çeyrek (Q1)</div><div class="mini-kpi-val">${fmtTr(q1, cfg.dec)}${uStr}</div><div class="mini-kpi-sub">Alt %25 sınırı</div></div>
                        <div class="mini-kpi"><div class="mini-kpi-lbl">Ortanca (Medyan)</div><div class="mini-kpi-val">${fmtTr(med, cfg.dec)}${uStr}</div><div class="mini-kpi-sub">Merkezi değer</div></div>
                        <div class="mini-kpi"><div class="mini-kpi-lbl">Ortalama ± SS</div><div class="mini-kpi-val">${fmtTr(mean, cfg.dec)}${uStr}</div><div class="mini-kpi-sub">±${fmtTr(sd, cfg.dec)} std. sapma</div></div>
                        <div class="mini-kpi"><div class="mini-kpi-lbl">%75 Çeyrek (Q3)</div><div class="mini-kpi-val">${fmtTr(q3, cfg.dec)}${uStr}</div><div class="mini-kpi-sub">Üst %25 sınırı</div></div>
                        <div class="mini-kpi"><div class="mini-kpi-lbl">En Büyük (Max)</div><div class="mini-kpi-val">${fmtTr(maxIt.v, cfg.dec)}${uStr}</div><div class="mini-kpi-sub">Nokta: ${maxIt.kod} · ${maxIt.cls}</div></div>
                    </div>
                    <div class="table-wrap">
                        <table class="dash-table">
                            <thead><tr><th>Alt Bölge (n)</th><th>Min</th><th>Ortanca</th><th>Ortalama</th><th>Max</th><th>S1+S2 Payı (${cropLabel})</th></tr></thead>
                            <tbody>${regRows}</tbody>
                        </table>
                    </div>
                `;
            }
        } else {
            const catMap = {};
            features.forEach(f => {
                const cName = cfg.getCat(f.properties);
                const faoC = getCls(f.properties.id);
                if (!catMap[cName]) catMap[cName] = { cnt: 0, fao: faoC };
                catMap[cName].cnt++;
            });
            const entries = Object.entries(catMap).sort((a, b) => b[1].cnt - a[1].cnt);
            const top = entries[0] || ['-', { cnt: 0, fao: 'S1' }];

            if (statsEl) {
                statsEl.innerHTML = `
                    <div class="karne-kpis" style="margin-top:10px;">
                        <div class="mini-kpi"><div class="mini-kpi-lbl">Baskın Sınıf</div><div class="mini-kpi-val">${top[0]}</div><div class="mini-kpi-sub">${top[1].cnt} nokta (%${fmtTr((top[1].cnt / totalN) * 100, 1)}) · ${top[1].fao}</div></div>
                        <div class="mini-kpi"><div class="mini-kpi-lbl">S1 + S2 Uygunluk Payı</div><div class="mini-kpi-val">%${fmtTr((s12Count / totalN) * 100, 1)}</div><div class="mini-kpi-sub">${s12Count} / ${totalN} nokta (${cropLabel})</div></div>
                        <div class="mini-kpi"><div class="mini-kpi-lbl">Toplam Ham Sınıf</div><div class="mini-kpi-val">${entries.length} sınıf</div><div class="mini-kpi-sub">En seyrek: ${entries[entries.length - 1][0]} (${entries[entries.length - 1][1].cnt})</div></div>
                    </div>
                    <div class="table-wrap" style="max-height:175px; overflow-y:auto;">
                        <table class="dash-table">
                            <thead><tr><th>Ham Sınıf</th><th>FAO Sınıfı (${cropLabel})</th><th>Nokta Sayısı (n)</th><th>Bölge Payı (%)</th></tr></thead>
                            <tbody>
                                ${entries.map(([k, info]) => `
                                    <tr>
                                        <td><b>${k}</b></td>
                                        <td>${clsPill(info.fao)}</td>
                                        <td>${info.cnt}</td>
                                        <td>%${fmtTr((info.cnt / totalN) * 100, 1)}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                `;
            }
        }
        return;
    }

    // Yardımcı / Model dışı sayısal kriter (Kireç %) için tanımlayıcı dağılım
    const vals = features.map(f => ({ kod: f.properties.kod, bolge: regionFromKod(f.properties.kod), v: cfg.getVal(f.properties) }))
        .filter(x => Number.isFinite(x.v));
    const sorted = vals.slice().sort((a, b) => a.v - b.v);
    const n = sorted.length;
    const q = (p) => {
        const pos = (n - 1) * p;
        const lo = Math.floor(pos), hi = Math.ceil(pos);
        return sorted[lo].v + (sorted[hi].v - sorted[lo].v) * (pos - lo);
    };
    const minIt = sorted[0], maxIt = sorted[n - 1];
    const q1 = q(0.25), med = q(0.50), q3 = q(0.75);
    const mean = vals.reduce((s, x) => s + x.v, 0) / n;
    const sd = Math.sqrt(vals.reduce((s, x) => s + Math.pow(x.v - mean, 2), 0) / n);
    const uStr = cfg.unit ? ' ' + cfg.unit : '';

    const binCounts = cfg.bins.map(b => vals.filter(x => b.test(x.v)).length);
    if (legEl) {
        legEl.innerHTML = cfg.bins.map((b, i) =>
            `<span class="legend-item"><span class="legend-dot" style="background:${b.color};"></span>${b.label} (${binCounts[i]})</span>`
        ).join('') + `<span class="legend-item" style="color:#64748b;">ℹ️ Kireç 15 AHP/FAO kriteri dışındadır; pH yorumunda yardımcı parametre olarak izlenir.</span>`;
    }

    makeChart('c2_soilThematicDist', 'c2_soilThematicDist', {
        type: 'bar',
        data: {
            labels: cfg.bins.map(b => b.label.split(' (')[0]),
            datasets: [{ label: 'Nokta Sayısı', data: binCounts, backgroundColor: cfg.bins.map(b => b.color) }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: { callbacks: { label: ctx => `${ctx.parsed.y} nokta (%${fmtTr((ctx.parsed.y / n) * 100, 1)})` } }
            },
            scales: { y: { min: 0, title: { display: true, text: 'Nokta Sayısı (n = 283)' } } }
        }
    });

    const regOrder = ['Tekirdağ', 'Edirne', 'Kırklareli', 'İstanbul (Avrupa)', 'Çanakkale (Gelibolu)'];
    const regRows = regOrder.map(reg => {
        const arr = vals.filter(x => x.bolge === reg).map(x => x.v).sort((a, b) => a - b);
        if (!arr.length) return '';
        const rMean = arr.reduce((s, v) => s + v, 0) / arr.length;
        const rMed  = arr[Math.floor(arr.length / 2)];
        return `<tr><td><b>${reg}</b> (${arr.length})</td><td>${fmtTr(arr[0], cfg.dec)}</td><td>${fmtTr(rMed, cfg.dec)}</td><td><b>${fmtTr(rMean, cfg.dec)}</b></td><td>${fmtTr(arr[arr.length - 1], cfg.dec)}</td></tr>`;
    }).join('');

    if (statsEl) {
        statsEl.innerHTML = `
            <div class="stat-strip-6">
                <div class="mini-kpi"><div class="mini-kpi-lbl">En Küçük (Min)</div><div class="mini-kpi-val">${fmtTr(minIt.v, cfg.dec)}${uStr}</div><div class="mini-kpi-sub">Nokta: ${minIt.kod}</div></div>
                <div class="mini-kpi"><div class="mini-kpi-lbl">%25 Çeyrek (Q1)</div><div class="mini-kpi-val">${fmtTr(q1, cfg.dec)}${uStr}</div><div class="mini-kpi-sub">Alt %25 sınırı</div></div>
                <div class="mini-kpi"><div class="mini-kpi-lbl">Ortanca (Medyan)</div><div class="mini-kpi-val">${fmtTr(med, cfg.dec)}${uStr}</div><div class="mini-kpi-sub">Merkezi değer</div></div>
                <div class="mini-kpi"><div class="mini-kpi-lbl">Ortalama ± SS</div><div class="mini-kpi-val">${fmtTr(mean, cfg.dec)}${uStr}</div><div class="mini-kpi-sub">±${fmtTr(sd, cfg.dec)} std. sapma</div></div>
                <div class="mini-kpi"><div class="mini-kpi-lbl">%75 Çeyrek (Q3)</div><div class="mini-kpi-val">${fmtTr(q3, cfg.dec)}${uStr}</div><div class="mini-kpi-sub">Üst %25 sınırı</div></div>
                <div class="mini-kpi"><div class="mini-kpi-lbl">En Büyük (Max)</div><div class="mini-kpi-val">${fmtTr(maxIt.v, cfg.dec)}${uStr}</div><div class="mini-kpi-sub">Nokta: ${maxIt.kod}</div></div>
            </div>
            <div class="table-wrap">
                <table class="dash-table">
                    <thead><tr><th>Alt Bölge (n)</th><th>Min</th><th>Ortanca</th><th>Ortalama</th><th>Max</th></tr></thead>
                    <tbody>${regRows}</tbody>
                </table>
            </div>
        `;
    }
}

window.renderSoilKarne = async function () {
    const sel = document.getElementById('selSoilPoint');
    const body = document.getElementById('soilKarneBody');
    if (!sel || !body) return;
    try {
        const [topGj, buGj, ayGj] = await Promise.all([
            loadStaticJson('data/harita_toprak.json'),
            loadStaticJson('data/harita_bugday.json'),
            loadStaticJson('data/harita_aycicegi.json')
        ]);
        const features = (topGj.features || []).slice().sort((a, b) =>
            String(a.properties.kod).localeCompare(String(b.properties.kod), 'tr', { numeric: true })
        );
        if (!sel.options.length) {
            sel.innerHTML = features.map(f => {
                const p = f.properties;
                return `<option value="${p.id}">${p.kod} — ${regionFromKod(p.kod)} (id=${p.id})</option>`;
            }).join('');
            const t06 = features.find(f => String(f.properties.id) === '205' || f.properties.kod === 'T06');
            if (t06) sel.value = String(t06.properties.id);
        }
        const pid = String(sel.value);
        const tf = features.find(x => String(x.properties.id) === pid) || features[0];
        const tp = tf.properties;

        const buById = {}, ayById = {};
        (buGj.features || []).forEach(x => { buById[String(x.properties.id)] = x.properties; });
        (ayGj.features || []).forEach(x => { ayById[String(x.properties.id)] = x.properties; });
        const bp = buById[pid] || {};
        const ap = ayById[pid] || {};
        const cropPropsById = (soilThematicCrop === 'BUGDAY') ? buById : ayById;

        const cfg = SOIL_THEMATIC_CFG[soilThematicKey] || SOIL_THEMATIC_CFG.ph;
        renderMiniMap({
            id: 'mapKarneSoil',
            features,
            selectedId: tp.id,
            accentColor: '#0f172a',
            getId: x => x.properties.id,
            getLabel: x => {
                const p = x.properties;
                const valTxt = cfg.type === 'num'
                    ? `${fmtTr(cfg.getVal(p), cfg.dec)}${cfg.unit ? ' ' + cfg.unit : ''}`
                    : cfg.getCat(p);
                if (cfg.clsKey) {
                    const cp = cropPropsById[String(p.id)];
                    const cls = cp ? String(cp[cfg.clsKey] || '').trim() : '';
                    return `${p.kod} (${regionFromKod(p.kod)}) · ${valTxt}${cls ? ' [' + cls + ']' : ''}`;
                }
                return `${p.kod} (${regionFromKod(p.kod)}) · ${valTxt}`;
            },
            getDotColor: x => {
                const p = x.properties;
                if (cfg.clsKey) {
                    const cp = cropPropsById[String(p.id)];
                    const cls = cp ? String(cp[cfg.clsKey] || '').trim() : '';
                    return (FAO_SUIT_META[cls] && FAO_SUIT_META[cls].color) || '#64748b';
                }
                const v = cfg.getVal(p);
                const b = cfg.bins.find(bn => bn.test(v));
                return b ? b.color : '#64748b';
            },
            onSelect: (fid) => { sel.value = fid; renderSoilKarne(); }
        });

        renderSoilThematicStatsAndChart(features, cropPropsById);

        const phVal = Number(tp.ph || 0);
        const phNote = phVal < 6.5 ? 'Asidik' : (phVal <= 7.5 ? 'Nötr / İdeal' : (phVal <= 8.2 ? 'Hafif Alkali' : 'Kuvvetli Alkali'));
        const omVal = Number(tp.om || 0);
        const omNote = omVal >= 2.0 ? 'Yeterli / İyi' : (omVal >= 1.0 ? 'Orta-Düşük' : 'Düşük');
        const kil = Number(tp.f__kil || 0), silt = Number(tp.f_silt || 0), kum = Number(tp.f_kum || 0);
        const ecDs = Number(tp.ec || 0) / 1000.0;
        const ecNote = ecDs <= 0.40 ? 'Tuzsuz' : (ecDs <= 2.0 ? 'Hafif Tuzlu' : 'Yüksek Tuzluluk');
        const egimOrt = Number(tp.ortalama_egim || tp.egim || 0);
        const bakiYon = tp.ortalama_baki_yon || tp.aspect_direction || '-';
        const bakiDeg = tp.ortalama_baki !== null && tp.ortalama_baki !== undefined ? fmtTr(tp.ortalama_baki, 0) + '°' : '-';
        const depMap = { A: 'Derin (>90 cm)', B: 'Orta (50–90 cm)', C: 'Sığ (20–50 cm)', D: 'Çok Sığ (<20 cm)' };
        const depTxt = depMap[String(tp.derinlik_val || '').trim()] || tp.derinlik_val || '-';

        const wByCode = {};
        (dashData.ahp_weights_exact || []).forEach(w => { wByCode[w.kod] = w; });
        const critRows = [
            { kod: 'w_toprak_ph',       ad: 'Toprak Reaksiyonu (pH)',    val: fmtTr(phVal, 2),                 desc: `${phNote} (Kireç: %${fmtTr(tp['kireç'], 2)})` },
            { kod: 'w_toprak_om',       ad: 'Organik Madde (OM)',        val: `%${fmtTr(omVal, 2)}`,           desc: omNote },
            { kod: 'w_toprak_ec',       ad: 'Elektriksel İletkenlik (EC)',val: `${fmtTr(ecDs, 3)} dS/m`,       desc: `${ecNote} (Ham: ${fmtTr(tp.ec, 1)} µS/cm)` },
            { kod: 'w_toprak_tekstur',  ad: 'Toprak Tekstürü (Bünye)',   val: tp.texture || '-',               desc: `${tp.t || '-'} (Kil %${fmtTr(kil,1)} · Silt %${fmtTr(silt,1)} · Kum %${fmtTr(kum,1)})` },
            { kod: 'w_toprak_derinlik', ad: 'Toprak Derinliği',          val: `${tp.derinlik_val} (${tp.td} cm)`, desc: depTxt },
            { kod: 'w_topo_egim',       ad: 'Arazi Eğimi',               val: `%${fmtTr(egimOrt, 2)}`,         desc: `100 m tampon ortalama eğimi (noktasal: %${fmtTr(tp.egim, 2)})` },
            { kod: 'w_topo_baki',       ad: 'Arazi Bakısı (Yön)',        val: bakiYon,                         desc: `100 m ortalama bakı açısı: ${bakiDeg}` }
        ];

        let sumBu7 = 0, sumAy7 = 0;
        const rowsHtml = critRows.map(cr => {
            const wm = wByCode[cr.kod];
            const cKey = wm ? wm.cls_key : '';
            const wVal = wm ? wm.w : 0;
            const buCls = bp[cKey] || '-';
            const ayCls = ap[cKey] || '-';
            const buK = wVal * faoScore(buCls);
            const ayK = wVal * faoScore(ayCls);
            sumBu7 += buK;
            sumAy7 += ayK;
            return `
                <tr>
                    <td><b>${cr.ad}</b></td>
                    <td><b>${cr.val}</b></td>
                    <td>${cr.desc}</td>
                    <td>${clsPill(buCls)} &nbsp;<b>${fmtTr(buK, 2)} p</b></td>
                    <td>${clsPill(ayCls)} &nbsp;<b>${fmtTr(ayK, 2)} p</b></td>
                </tr>
            `;
        }).join('');

        body.innerHTML = `
            <div class="karne-kpis">
                <div class="mini-kpi"><div class="mini-kpi-lbl">Nokta &amp; Bölge</div><div class="mini-kpi-val">${tp.kod} (id=${tp.id})</div><div class="mini-kpi-sub">${regionFromKod(tp.kod)}</div></div>
                <div class="mini-kpi"><div class="mini-kpi-lbl">Toprak Reaksiyonu (pH)</div><div class="mini-kpi-val">${fmtTr(phVal, 2)}</div><div class="mini-kpi-sub">${phNote} · Kireç %${fmtTr(tp['kireç'], 1)}</div></div>
                <div class="mini-kpi"><div class="mini-kpi-lbl">Organik Madde (OM)</div><div class="mini-kpi-val">%${fmtTr(omVal, 2)}</div><div class="mini-kpi-sub">${omNote}</div></div>
                <div class="mini-kpi"><div class="mini-kpi-lbl">Tuzluluk (EC)</div><div class="mini-kpi-val">${fmtTr(ecDs, 3)} dS/m</div><div class="mini-kpi-sub">${ecNote}</div></div>
            </div>
            <div class="comp-bar-wrap">
                <div style="font-size:11.5px; font-weight:700; color:#334155; margin-bottom:4px;">Toprak Bünye Bileşimi — Tekstür: ${tp.texture || tp.t} (${tp.t || '-'}) · Derinlik: ${tp.derinlik_val} (${tp.td} cm)</div>
                <div class="comp-bar">
                    <div class="comp-seg-kil" style="width:${kil}%" title="Kil %${fmtTr(kil,1)}"></div>
                    <div class="comp-seg-silt" style="width:${silt}%" title="Silt %${fmtTr(silt,1)}"></div>
                    <div class="comp-seg-kum" style="width:${kum}%" title="Kum %${fmtTr(kum,1)}"></div>
                </div>
                <div class="comp-legend">
                    <span>🟫 Kil: %${fmtTr(kil, 1)}</span>
                    <span>🟦 Silt: %${fmtTr(silt, 1)}</span>
                    <span>🟨 Kum: %${fmtTr(kum, 1)}</span>
                </div>
            </div>
            <div class="table-wrap">
                <table class="dash-table">
                    <thead><tr><th>Model Toprak &amp; Topoğrafya Kriteri</th><th>Ölçüm Değeri</th><th>Özellik / Açıklama</th><th>Buğday (Sınıf · Katkı)</th><th>Ayçiçeği (Sınıf · Katkı)</th></tr></thead>
                    <tbody>
                        ${rowsHtml}
                        <tr class="row-subtotal">
                            <td colspan="3">Toprak + Topoğrafya Toplam Katkısı (Maks. 22,80 puan)</td>
                            <td><b>${fmtTr(sumBu7, 2)} p</b></td>
                            <td><b>${fmtTr(sumAy7, 2)} p</b></td>
                        </tr>
                    </tbody>
                </table>
            </div>
        `;
    } catch (e) {
        body.textContent = 'Toprak noktası yüklenemedi: ' + e.message;
    }
};

function renderTabMevcut() {
    const bu = dashData.baseline.bugday;
    const ay = dashData.baseline.aycicegi;
    makeChart('c2_allBu', 'c2_allBu', {
        type: 'doughnut',
        data: {
            labels: [`S1 Çok Uygun (${bu.s1} nokta)`, `S2 Orta Uygun (${bu.s2} nokta)`],
            datasets: [{ data: [Number(bu.s1), Number(bu.s2)], backgroundColor: ['#1a9641', '#a6d96a'], borderWidth: 2 }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'right' },
                tooltip: { callbacks: { label: ctx => `${ctx.label} — %${fmtTr((ctx.parsed / 283) * 100, 1)}` } }
            }
        }
    });

    makeChart('c2_allAy', 'c2_allAy', {
        type: 'doughnut',
        data: {
            labels: [`S2 Orta Uygun (${ay.s2} nokta)`, `S3 Az Uygun (${ay.s3} nokta)`],
            datasets: [{ data: [Number(ay.s2), Number(ay.s3)], backgroundColor: ['#a6d96a', '#fdae61'], borderWidth: 2 }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'right' },
                tooltip: { callbacks: { label: ctx => `${ctx.label} — %${fmtTr((ctx.parsed / 283) * 100, 1)}` } }
            }
        }
    });

    const regs = dashData.baseline_regional;
    makeChart('c2_regScores', 'c2_regScores', {
        type: 'bar',
        data: {
            labels: regs.map(r => r.bolge),
            datasets: [
                { label: 'Kışlık Buğday Ort. Puan',  data: regs.map(r => r.bu_ort), backgroundColor: '#1a9641', extra: regs.map(r => `S1:${r.bu_s1}, S2:${r.bu_s2}`) },
                { label: 'Yağlık Ayçiçeği Ort. Puan',data: regs.map(r => r.ay_ort), backgroundColor: '#f59e0b', extra: regs.map(r => `S2:${r.ay_s2}, S3:${r.ay_s3}`) }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { min: 45, max: 90, title: { display: true, text: 'Ortalama Puan' } } },
            plugins: { tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${fmtTr(ctx.parsed.y, 2)} (${ctx.dataset.extra[ctx.dataIndex]})` } } }
        }
    });

    renderContribChart();

    const clim = dashData.climate_yearly;
    makeChart('c2_climTrend', 'c2_climTrend', {
        data: {
            labels: clim.map(r => Number(r.yil) === 2024 ? '2024*' : String(r.yil)),
            datasets: [
                { type: 'bar',  label: 'Yıllık Yağış (mm)',    data: clim.map(r => Number(r.ort_yagis)),    backgroundColor: clim.map(r => Number(r.yil) === 2024 ? '#93c5fd' : '#3b82f6'), yAxisID: 'yR', order: 2 },
                { type: 'line', label: 'Ort. Sıcaklık (°C)', data: clim.map(r => Number(r.ort_sicaklik)), borderColor: '#dc2626', backgroundColor: '#dc2626', borderWidth: 3, pointRadius: 4, yAxisID: 'yT', order: 1 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                yR: { type: 'linear', position: 'left',  min: 0,  max: 900, title: { display: true, text: 'Yağış (mm)' } },
                yT: { type: 'linear', position: 'right', min: 13, max: 17.5, grid: { drawOnChartArea: false }, title: { display: true, text: 'Sıcaklık (°C)' } }
            }
        }
    });

    makeChart('c2_hotDays', 'c2_hotDays', {
        type: 'bar',
        data: {
            labels: clim.map(r => Number(r.yil) === 2024 ? '2024*' : String(r.yil)),
            datasets: [
                { label: 'Sıcak Gün (≥ 30 °C)',       data: clim.map(r => Number(r.ort_gun_30)), backgroundColor: '#f59e0b' },
                { label: 'Aşırı Sıcak Gün (≥ 35 °C)', data: clim.map(r => Number(r.ort_gun_35)), backgroundColor: '#b91c1c' }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { min: 0, max: 95, title: { display: true, text: 'Ortalama Gün / Yıl' } } }
        }
    });

    renderRegionalCropClimatology();

    renderSoilDistChart();
    renderSoilRegDistChart();

    const rs = dashData.soil_charts.regional_soil_topo;
    makeChart('c2_soilReg', 'c2_soilReg', {
        type: 'bar',
        data: {
            labels: rs.map(r => `${r.bolge} (${r.n})`),
            datasets: [
                { label: 'Ortalama Eğim (%)',        data: rs.map(r => r.egim), backgroundColor: '#16a34a' },
                { label: 'Toprak pH',                data: rs.map(r => r.ph),   backgroundColor: '#2563eb' },
                { label: 'Organik Madde OM (%)',     data: rs.map(r => r.om),   backgroundColor: '#8d6e63' }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { min: 0, max: 15, title: { display: true, text: 'Ortalama Değer' } } }
        }
    });

    document.querySelector('#tblSoilStats tbody').innerHTML = dashData.soil_stats.map(s => `
        <tr><td style="font-weight:700;">${s.kriter}</td><td>${s.min_max}</td><td>${s.medyan}</td><td>${s.ort_ss}</td><td>${s.yorum}</td></tr>
    `).join('');

    renderStationKarne();
    renderSoilKarne();
}

function renderRegionalCropClimatology() {
    const regClim = dashData.regional_crop_daily_climatology;
    if (!regClim) return;

    const drawClimatologyBandChart = ({ rows, canvasId, chartKey, ribbonId, tempLabel, isCrossYear, phases }) => {
        const ribEl = document.getElementById(ribbonId);
        if (!rows || !rows.length) {
            if (ribEl) ribEl.innerHTML = '<span class="phase-chip">Klimatoloji verisi bulunamadı</span>';
            killChart(chartKey);
            return;
        }
        const sortKey = (md) => (isCrossYear && md >= '11-10') ? ('0-' + md) : ((isCrossYear ? '1-' : '') + md);

        const bands = [];
        const chips = [];
        const rowPhaseNames = rows.map(() => '');

        let gcSumT = 0, gcCntT = 0, gcRain = 0;
        rows.forEach(r => {
            if (r[1] !== null && r[1] !== undefined) { gcSumT += r[1]; gcCntT++; }
            if (r[2] !== null && r[2] !== undefined) gcRain += r[2];
        });

        phases.forEach(ph => {
            const skFrom = sortKey(ph.from);
            const skTo   = sortKey(ph.to);
            let sIdx = -1, eIdx = -1, sumT = 0, cntT = 0, sumR = 0;
            rows.forEach((r, idx) => {
                const k = sortKey(r[0]);
                if (k >= skFrom && k <= skTo) {
                    if (sIdx === -1) sIdx = idx;
                    eIdx = idx;
                    rowPhaseNames[idx] = ph.label;
                    if (r[1] !== null && r[1] !== undefined) { sumT += r[1]; cntT++; }
                    if (r[2] !== null && r[2] !== undefined) sumR += r[2];
                }
            });
            if (sIdx >= 0 && eIdx >= sIdx) {
                bands.push({
                    startIdx: sIdx,
                    endIdx: eIdx,
                    label: ph.shortLabel,
                    bg: ph.bg,
                    border: ph.border,
                    textColor: ph.textColor
                });
                const tStr = cntT ? `${fmtTr(sumT / cntT, 1)} °C` : '-';
                chips.push(`<span class="phase-chip ${ph.chipCls}">${ph.label} (${ph.dates}): ${tStr} · ${fmtTr(sumR, 1)} mm</span>`);
            }
        });
        chips.push(`<span class="phase-chip ph-gc">10-11 Yıllık GC Ort.: ${gcCntT ? fmtTr(gcSumT / gcCntT, 2) + ' °C' : '-'} · ${fmtTr(gcRain, 1)} mm</span>`);
        if (ribEl) ribEl.innerHTML = chips.join('');

        const xLabels = rows.map(r => `${r[0].slice(3, 5)}.${r[0].slice(0, 2)}`);
        makeChart(chartKey, canvasId, {
            data: {
                labels: xLabels,
                datasets: [
                    { type: 'bar',  label: 'Günlük Ort. Yağış (mm)', data: rows.map(r => r[2] ?? 0), backgroundColor: '#2563eb', yAxisID: 'yR', order: 2 },
                    { type: 'line', label: tempLabel,                 data: rows.map(r => r[1]), borderColor: '#dc2626', backgroundColor: '#dc2626', borderWidth: 2.5, pointRadius: 0, spanGaps: true, tension: 0.25, yAxisID: 'yT', order: 1 }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                layout: { padding: { top: 6 } },
                scales: {
                    x: { ticks: { maxTicksLimit: 14 } },
                    yR: { type: 'linear', position: 'left', min: 0, title: { display: true, text: 'Günlük Ort. Yağış (mm)' } },
                    yT: { type: 'linear', position: 'right', grid: { drawOnChartArea: false }, title: { display: true, text: tempLabel } }
                },
                plugins: {
                    phenBands: bands,
                    tooltip: {
                        callbacks: {
                            title: (items) => {
                                const idx = items[0].dataIndex;
                                const md = rows[idx][0];
                                const ph = rowPhaseNames[idx] ? ` — ${rowPhaseNames[idx]}` : '';
                                return `${md.slice(3, 5)}.${md.slice(0, 2)} (45 İstasyon Ort.)${ph}`;
                            },
                            label: (ctx) => `${ctx.dataset.label}: ${fmtTr(ctx.parsed.y, 2)}`
                        }
                    }
                }
            },
            plugins: [phenBandsPlugin]
        });
    };

    drawClimatologyBandChart({
        rows: regClim.bugday || [],
        canvasId: 'c2_regClimBu',
        chartKey: 'c2_regClimBu',
        ribbonId: 'ribbonC2RegBu',
        tempLabel: 'Ort. Sıcaklık Tmean (°C)',
        isCrossYear: true,
        phases: [
            { label: 'Vejetatif (VS)',    shortLabel: 'Vejetatif (VS)', dates: '10 Kas–09 Mar', from: '11-10', to: '03-09', bg: 'rgba(13, 148, 136, 0.11)',  border: 'rgba(13, 148, 136, 0.55)',  textColor: '#0f766e', chipCls: 'ph-vs' },
            { label: 'Ara Dönem (Bahar)', shortLabel: 'Ara Dönem',      dates: '10 Mar–30 Nis', from: '03-10', to: '04-30', bg: 'rgba(148, 163, 184, 0.14)', border: 'rgba(100, 116, 139, 0.50)', textColor: '#475569', chipCls: 'ph-gap' },
            { label: 'Çiçeklenme (FS)',   shortLabel: 'Çiçeklenme (FS)',dates: '01 May–14 Haz', from: '05-01', to: '06-14', bg: 'rgba(245, 158, 11, 0.16)', border: 'rgba(217, 119, 6, 0.65)',   textColor: '#b45309', chipCls: 'ph-fs' },
            { label: 'Olgunlaşma (RS)',   shortLabel: 'Olgunlaşma (RS)',dates: '15 Haz–09 Tem', from: '06-15', to: '07-09', bg: 'rgba(220, 38, 38, 0.13)',  border: 'rgba(220, 38, 38, 0.60)',   textColor: '#b91c1c', chipCls: 'ph-rs' }
        ]
    });

    drawClimatologyBandChart({
        rows: regClim.aycicegi || [],
        canvasId: 'c2_regClimAy',
        chartKey: 'c2_regClimAy',
        ribbonId: 'ribbonC2RegAy',
        tempLabel: 'Maks. Sıcaklık Tmax (°C)',
        isCrossYear: false,
        phases: [
            { label: 'Vejetatif (VS)',    shortLabel: 'Vejetatif (VS)', dates: '15 Mar–18 May', from: '03-15', to: '05-18', bg: 'rgba(13, 148, 136, 0.11)',  border: 'rgba(13, 148, 136, 0.55)',  textColor: '#0f766e', chipCls: 'ph-vs' },
            { label: 'Çiçeklenme (FS)',   shortLabel: 'Çiçeklenme (FS)',dates: '19 May–07 Haz', from: '05-19', to: '06-07', bg: 'rgba(245, 158, 11, 0.18)', border: 'rgba(217, 119, 6, 0.70)',   textColor: '#b45309', chipCls: 'ph-fs' },
            { label: 'Ara Dönem',         shortLabel: 'Ara Dönem',      dates: '08 Haz–27 Haz', from: '06-08', to: '06-27', bg: 'rgba(148, 163, 184, 0.14)', border: 'rgba(100, 116, 139, 0.50)', textColor: '#475569', chipCls: 'ph-gap' },
            { label: 'Olgunlaşma (RS)',   shortLabel: 'Olgunlaşma (RS)',dates: '28 Haz–17 Tem', from: '06-28', to: '07-17', bg: 'rgba(220, 38, 38, 0.13)',  border: 'rgba(220, 38, 38, 0.60)',   textColor: '#b91c1c', chipCls: 'ph-rs' }
        ]
    });
}

// =============================================================================
// SEKME 3: KRİTERLER & AHP (VARSAYILAN BUĞDAY + WHAT-IF SİMÜLATÖRÜ)
// =============================================================================
window.setAhpCrop = function (crop) {
    ahpCrop = crop;
    document.getElementById('btnC3WBu').classList.toggle('active', crop === 'bu');
    document.getElementById('btnC3WAy').classList.toggle('active', crop === 'ay');
    renderAhp15Chart();
};

window.setFreqCrop = function (crop) {
    freqCrop = crop;
    document.getElementById('btnC3Bu').classList.toggle('active', crop === 'bu');
    document.getElementById('btnC3Ay').classList.toggle('active', crop === 'ay');
    renderFreqChart();
};

window.setWhatIfCrop = function (crop) {
    whatIfCrop = crop;
    document.getElementById('btnWiBu').classList.toggle('active', crop === 'bugday');
    document.getElementById('btnWiAy').classList.toggle('active', crop === 'aycicegi');
    renderWhatIfChart();
};

window.applyWhatIfPreset = function (preset) {
    const sT = document.getElementById('wiSliderT');
    const sP = document.getElementById('wiSliderP');
    const sS = document.getElementById('wiSliderS');
    const sG = document.getElementById('wiSliderG');
    const map = {
        w0: [38.6, 38.6, 16.9, 5.9],
        w1: [42.5, 42.5, 11.2, 3.8],
        w2: [34.7, 34.7, 22.8, 7.8],
        w3: [22.0, 22.0, 48.0, 8.0],
        eq: [25.0, 25.0, 25.0, 25.0]
    };
    const v = map[preset] || map.w0;
    sT.value = v[0]; sP.value = v[1]; sS.value = v[2]; sG.value = v[3];
    renderWhatIfChart();
};

window.onWhatIfSlider = function (changedKey) {
    const els = {
        T: document.getElementById('wiSliderT'),
        P: document.getElementById('wiSliderP'),
        S: document.getElementById('wiSliderS'),
        G: document.getElementById('wiSliderG')
    };
    const keys = ['T', 'P', 'S', 'G'];
    if (changedKey && els[changedKey]) {
        const val = Math.max(0, Math.min(100, Number(els[changedKey].value)));
        const rem = 100 - val;
        const others = keys.filter(k => k !== changedKey);
        const otherVals = others.map(k => Math.max(0, Number(els[k].value)));
        const otherSum = otherVals.reduce((a, b) => a + b, 0);
        let assigned = 0;
        others.forEach((k, idx) => {
            let nextV = otherSum > 0 ? (otherVals[idx] / otherSum) * rem : rem / 3;
            nextV = Math.round(nextV * 10) / 10;
            if (idx === others.length - 1) {
                nextV = Math.max(0, Number((rem - assigned).toFixed(1)));
            } else {
                assigned += nextV;
            }
            els[k].value = nextV;
        });
    }
    renderWhatIfChart();
};

async function renderWhatIfChart() {
    const strip = document.getElementById('whatIfKpiStrip');
    const sT = Number(document.getElementById('wiSliderT').value);
    const sP = Number(document.getElementById('wiSliderP').value);
    const sS = Number(document.getElementById('wiSliderS').value);
    const sG = Number(document.getElementById('wiSliderG').value);
    const tot = Math.max(0.001, sT + sP + sS + sG);

    const pT = (sT / tot) * 100, pP = (sP / tot) * 100, pS = (sS / tot) * 100, pG = (sG / tot) * 100;
    document.getElementById('wiLblT').textContent = '%' + fmtTr(pT, 1);
    document.getElementById('wiLblP').textContent = '%' + fmtTr(pP, 1);
    document.getElementById('wiLblS').textContent = '%' + fmtTr(pS, 1);
    document.getElementById('wiLblG').textContent = '%' + fmtTr(pG, 1);
    document.getElementById('wiNormNote').textContent =
        `Normalize edilmiş grup payları (%100 toplam): Sıcaklık %${fmtTr(pT, 1)} · Yağış %${fmtTr(pP, 1)} · Toprak %${fmtTr(pS, 1)} · Topoğrafya %${fmtTr(pG, 1)}`;

    try {
        const gj = await loadStaticJson(`data/harita_${whatIfCrop}.json`);
        const weights = dashData.ahp_weights_exact || [];
        const baseGrp = { T: 0, P: 0, S: 0, G: 0 };
        weights.forEach(c => { baseGrp[c.grup] = (baseGrp[c.grup] || 0) + c.w; });
        const targetShare = { T: pT / 100, P: pP / 100, S: pS / 100, G: pG / 100 };

        const adjW = weights.map(c => ({
            cls_key: c.cls_key,
            w0: c.w,
            w1: c.w * (targetShare[c.grup] / Math.max(1e-9, baseGrp[c.grup]))
        }));

        let sumW0 = 0, sumSim = 0, sameCls = 0;
        const cnt0 = { S1: 0, S2: 0, S3: 0, N: 0 };
        const cnt1 = { S1: 0, S2: 0, S3: 0, N: 0 };
        const bucketCls = (c) => (c === 'N1' || c === 'N2') ? 'N' : c;

        const feats = gj.features || [];
        feats.forEach(f => {
            const p = f.properties;
            let sc0 = 0, sc1 = 0;
            adjW.forEach(w => {
                const pt = faoScore(p[w.cls_key]);
                sc0 += w.w0 * pt;
                sc1 += w.w1 * pt;
            });
            const c0 = clsFromScore(sc0);
            const c1 = clsFromScore(sc1);
            sumW0 += sc0;
            sumSim += sc1;
            if (c0 === c1) sameCls++;
            cnt0[bucketCls(c0)]++;
            cnt1[bucketCls(c1)]++;
        });

        const n = feats.length || 283;
        const avg0 = sumW0 / n;
        const avg1 = sumSim / n;
        const diffAvg = avg1 - avg0;
        const samePct = (sameCls / n) * 100;
        const changedN = n - sameCls;

        strip.innerHTML = `
            <div class="mini-kpi"><div class="mini-kpi-lbl">Temel Model → Simülasyon Ort.</div><div class="mini-kpi-val">${fmtTr(avg0, 2)} → ${fmtTr(avg1, 2)}</div><div class="mini-kpi-sub">Fark: ${fmtDelta(diffAvg, 2, 'puan')}</div></div>
            <div class="mini-kpi"><div class="mini-kpi-lbl">Aynı Sınıfta Kalan</div><div class="mini-kpi-val">%${fmtTr(samePct, 1)}</div><div class="mini-kpi-sub">${sameCls} / ${n} nokta kararlı</div></div>
            <div class="mini-kpi"><div class="mini-kpi-lbl">Sınıfı Değişen Nokta</div><div class="mini-kpi-val">${changedN} nokta</div><div class="mini-kpi-sub">${whatIfCrop === 'bugday' ? 'Buğday' : 'Ayçiçeği'} geneli</div></div>
            <div class="mini-kpi"><div class="mini-kpi-lbl">S1 / S2 Değişimi</div><div class="mini-kpi-val">S1: ${cnt0.S1}→${cnt1.S1}</div><div class="mini-kpi-sub">S2: ${cnt0.S2}→${cnt1.S2} · S3: ${cnt0.S3}→${cnt1.S3}</div></div>
        `;

        makeChart('c3_whatIf', 'c3_whatIf', {
            type: 'bar',
            data: {
                labels: ['S1 (Çok Uygun)', 'S2 (Orta Uygun)', 'S3 (Az Uygun)', 'N1/N2 (Uygun Değil)'],
                datasets: [
                    { label: 'Geçmiş Dönem Model (W0)', data: [cnt0.S1, cnt0.S2, cnt0.S3, cnt0.N], backgroundColor: '#94a3b8' },
                    { label: 'Canlı Simülasyon',   data: [cnt1.S1, cnt1.S2, cnt1.S3, cnt1.N], backgroundColor: whatIfCrop === 'bugday' ? '#16a34a' : '#d97706' }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: { y: { min: 0, max: 285, title: { display: true, text: 'Nokta Sayısı (n = 283)' } } },
                plugins: { tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${ctx.parsed.y} nokta (%${fmtTr((ctx.parsed.y / n) * 100, 1)})` } } }
            }
        });
    } catch (e) {
        strip.innerHTML = `<div class="mini-kpi">What-If hesaplanamadı: ${e.message}</div>`;
    }
}

function renderAhp15Chart() {
    const isBu = ahpCrop === 'bu';
    document.getElementById('titleC3Ahp15').textContent = `15 Alt Kriterin AHP Önem Ağırlıkları (%) — ${isBu ? 'Ekmeklik Buğday' : 'Yağlık Ayçiçeği'}`;
    const w = dashData.ahp_weights;
    const grpClr = { 'İklim (Sıcaklık)': '#dc2626', 'İklim (Yağış)': '#2563eb', 'Toprak': '#8d6e63', 'Topografya': '#16a34a' };
    makeChart('c3_ahpWeights', 'c3_ahpWeights', {
        type: 'bar',
        data: {
            labels: w.map((x, i) => `${i + 1}. ${x.ad}`),
            datasets: [{ label: `${isBu ? 'Buğday' : 'Ayçiçeği'} Küresel Ağırlığı (%)`, data: w.map(x => Number(x.pct)), backgroundColor: w.map(x => grpClr[x.grup] || '#64748b') }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            scales: { x: { max: 25, ticks: { callback: v => '%' + v } } },
            plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => `${w[ctx.dataIndex].grup}: %${fmtTr(ctx.parsed.x, 2)}` } } }
        }
    });
}

function renderFreqChart() {
    const cf = dashData.criteria_freq;
    const isAy = freqCrop === 'ay';
    document.getElementById('subC3Freq').textContent = isAy
        ? 'Ayçiçeğinde çiçeklenme yağışı (YFS) 283/283 noktada N1; büyüme yağışı (YGC) 207 noktada N1'
        : 'Kışlık buğdayda TFS 283/283 S1 ve YVS 281/283 S1; TGC (216 S3) ve YFS (132 S3) ana sınırlayıcılardır';
    const pct = (n) => Number(((n / 283) * 100).toFixed(1));
    makeChart('c3_criteriaFreq', 'c3_criteriaFreq', {
        type: 'bar',
        data: {
            labels: cf.map(r => r.kod),
            datasets: [
                { label: 'S1 (Çok Uygun)',  data: cf.map(r => pct((isAy ? r.ay : r.bu)[0])), raw: cf.map(r => (isAy ? r.ay : r.bu)[0]), backgroundColor: '#1a9641' },
                { label: 'S2 (Orta Uygun)', data: cf.map(r => pct((isAy ? r.ay : r.bu)[1])), raw: cf.map(r => (isAy ? r.ay : r.bu)[1]), backgroundColor: '#a6d96a' },
                { label: 'S3 (Az Uygun)',   data: cf.map(r => pct((isAy ? r.ay : r.bu)[2])), raw: cf.map(r => (isAy ? r.ay : r.bu)[2]), backgroundColor: '#fdae61' },
                { label: 'N1 (Uygun Değil)',     data: cf.map(r => pct((isAy ? r.ay : r.bu)[3])), raw: cf.map(r => (isAy ? r.ay : r.bu)[3]), backgroundColor: '#d7191c' },
                { label: 'N2 (Hiç Uygun Değil)', data: cf.map(r => pct((isAy ? r.ay : r.bu)[4])), raw: cf.map(r => (isAy ? r.ay : r.bu)[4]), backgroundColor: '#8B0000' }
            ]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            scales: { x: { stacked: true, max: 100, ticks: { callback: v => '%' + v } }, y: { stacked: true } },
            plugins: {
                tooltip: {
                    callbacks: { label: ctx => `${ctx.dataset.label}: ${ctx.dataset.raw[ctx.dataIndex]} / 283 (%${fmtTr(ctx.parsed.x, 1)})` }
                }
            }
        }
    });
}

function renderTabKriterler() {
    document.getElementById('ahpCrGrid').innerHTML = dashData.ahp_cr_summary.map(m => `
        <div class="cr-card">
            <div class="kpi-label">${m.matris} (${m.boyut})</div>
            <div class="cr-val">${m.cr}</div>
            <div class="kpi-note">${m.durum} · ${m.not}</div>
        </div>
    `).join('');

    makeChart('c3_mainFactors', 'c3_mainFactors', {
        type: 'doughnut',
        data: {
            labels: ['İklim (%77,20)', 'Toprak (%16,93)', 'Topoğrafya (%5,87)'],
            datasets: [{ data: [77.20, 16.93, 5.87], backgroundColor: ['#2563eb', '#8d6e63', '#16a34a'], borderWidth: 2 }]
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right' } } }
    });

    makeChart('c3_mainMatrix4', 'c3_mainMatrix4', {
        type: 'bar',
        data: {
            labels: ['İklim — Sıcaklık', 'İklim — Yağış', 'Toprak Özellikleri', 'Topoğrafya (Eğim & Bakı)'],
            datasets: [{ label: 'Ana Grup Ağırlığı (%)', data: [38.60, 38.60, 16.93, 5.87], backgroundColor: ['#dc2626', '#2563eb', '#8d6e63', '#16a34a'] }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            scales: { x: { max: 45, ticks: { callback: v => '%' + v } } },
            plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => `%${fmtTr(ctx.parsed.x, 2)}` } } }
        }
    });

    renderAhp15Chart();
    renderFreqChart();
    renderWhatIfChart();
    renderKriterPointKarne();

    const plainSensLbls = [
        'Temel Model (İklim %77)',
        'İklim +%10 (%85)',
        'İklim -%10 (%69)',
        'Dengeli (İklim %55)',
        'Toprak Baskın (%50)',
        'Eşit Ağırlık (%33)'
    ];
    const ahpS = dashData.ahp_sensitivity;
    makeChart('c3_ahpSens', 'c3_ahpSens', {
        type: 'bar',
        data: {
            labels: plainSensLbls,
            datasets: [
                { label: 'Buğday — Aynı Sınıfta Kalan Nokta Oranı (%)',   data: ahpS.map(a => a.bu_kor), backgroundColor: '#16a34a' },
                { label: 'Ayçiçeği — Aynı Sınıfta Kalan Nokta Oranı (%)', data: ahpS.map(a => a.ay_kor), backgroundColor: '#f59e0b' }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { min: 50, max: 105, ticks: { callback: v => '%' + v } } },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: (ctx) => {
                            const it = ahpS[ctx.dataIndex];
                            const ort = ctx.datasetIndex === 0 ? it.bu_ort : it.ay_ort;
                            return `${ctx.dataset.label}: %${fmtTr(ctx.parsed.y, 1)} (Ort. Puan: ${fmtTr(ort, 2)})`;
                        }
                    }
                }
            }
        }
    });
}

window.setKriterMapCrop = function (crop) {
    kriterMapCrop = crop;
    document.getElementById('btnC3MapBu').classList.toggle('active', crop === 'bugday');
    document.getElementById('btnC3MapAy').classList.toggle('active', crop === 'aycicegi');
    renderKriterPointKarne();
};

function faoColor(cls) {
    const c = String(cls || '').trim();
    if (c === 'S1') return '#1a9641';
    if (c === 'S2') return '#a6d96a';
    if (c === 'S3') return '#fdae61';
    if (c === 'N1') return '#d7191c';
    return '#8B0000';
}

window.renderKriterPointKarne = async function () {
    const sel = document.getElementById('selKriterPoint');
    const body = document.getElementById('kriterKarneBody');
    if (!sel || !body) return;

    try {
        const [topGj, buGj, ayGj] = await Promise.all([
            loadStaticJson('data/harita_toprak.json'),
            loadStaticJson('data/harita_bugday.json'),
            loadStaticJson('data/harita_aycicegi.json')
        ]);
        const features = (topGj.features || []).slice().sort((a, b) =>
            String(a.properties.kod).localeCompare(String(b.properties.kod), 'tr', { numeric: true })
        );
        const buMap = {}, ayMap = {};
        (buGj.features || []).forEach(f => { buMap[String(f.properties.id)] = f.properties; });
        (ayGj.features || []).forEach(f => { ayMap[String(f.properties.id)] = f.properties; });

        if (!sel.options.length) {
            sel.innerHTML = features.map(f => {
                const p = f.properties;
                const bp = buMap[String(p.id)] || {};
                const ap = ayMap[String(p.id)] || {};
                return `<option value="${p.id}">${p.kod} — ${regionFromKod(p.kod)} (B: ${fmtTr(bp.puan, 1)} ${bp['Genel Uygunluk Sınıfı'] || ''} | A: ${fmtTr(ap.puan, 1)} ${ap['Genel Uygunluk Sınıfı'] || ''})</option>`;
            }).join('');
            const t06 = features.find(x => String(x.properties.id) === '205' || x.properties.kod === 'T06');
            if (t06) sel.value = String(t06.properties.id);
        }

        const pid = String(sel.value);
        const tf = features.find(x => String(x.properties.id) === pid) || features[0];
        const tp = tf.properties;
        const bp = buMap[pid] || {};
        const ap = ayMap[pid] || {};

        renderMiniMap({
            id: 'mapKarneKriter',
            features,
            selectedId: tp.id,
            accentColor: '#0f172a',
            getId: x => x.properties.id,
            getLabel: x => {
                const idS = String(x.properties.id);
                const b = buMap[idS] || {}, a = ayMap[idS] || {};
                return `${x.properties.kod} (${regionFromKod(x.properties.kod)}) · B: ${fmtTr(b.puan, 1)} (${b['Genel Uygunluk Sınıfı'] || '-'}) | A: ${fmtTr(a.puan, 1)} (${a['Genel Uygunluk Sınıfı'] || '-'})`;
            },
            getDotColor: x => {
                const idS = String(x.properties.id);
                const pr = kriterMapCrop === 'bugday' ? (buMap[idS] || {}) : (ayMap[idS] || {});
                return faoColor(pr['Genel Uygunluk Sınıfı']);
            },
            onSelect: (fid) => { sel.value = fid; renderKriterPointKarne(); }
        });

        const weights = dashData.ahp_weights_exact || [];
        const climW = weights.filter(w => w.grup === 'T' || w.grup === 'P');
        const landW = weights.filter(w => w.grup === 'S' || w.grup === 'G');

        const buildGroupRows = (items) => {
            let sW = 0, sBu = 0, sAy = 0, html = '';
            items.forEach(w => {
                const bCls = bp[w.cls_key] || 'N2';
                const aCls = ap[w.cls_key] || 'N2';
                const bK = w.w * faoScore(bCls);
                const aK = w.w * faoScore(aCls);
                sW += w.w; sBu += bK; sAy += aK;
                html += `
                    <tr>
                        <td><b>${w.ad}</b></td>
                        <td>%${fmtTr(w.w * 100, 2)}</td>
                        <td>${fmtCriterionVal(bp[w.val_key], w.unit)}<br>${clsPill(bCls)} <b>${fmtTr(bK, 2)} p</b></td>
                        <td>${fmtCriterionVal(ap[w.val_key], w.unit)}<br>${clsPill(aCls)} <b>${fmtTr(aK, 2)} p</b></td>
                    </tr>
                `;
            });
            return { html, sW, sBu, sAy };
        };

        const gClim = buildGroupRows(climW);
        const gLand = buildGroupRows(landW);
        const buFin = Number(bp.puan || (gClim.sBu + gLand.sBu));
        const ayFin = Number(ap.puan || (gClim.sAy + gLand.sAy));
        const buCls = bp['Genel Uygunluk Sınıfı'] || clsFromScore(buFin);
        const ayCls = ap['Genel Uygunluk Sınıfı'] || clsFromScore(ayFin);

        body.innerHTML = `
            <div class="karne-kpis">
                <div class="mini-kpi"><div class="mini-kpi-lbl">Nokta &amp; Bölge</div><div class="mini-kpi-val">${tp.kod} (id=${tp.id})</div><div class="mini-kpi-sub">${regionFromKod(tp.kod)}</div></div>
                <div class="mini-kpi"><div class="mini-kpi-lbl">🌾 Buğday Nihai Puan</div><div class="mini-kpi-val">${fmtTr(buFin, 2)} ${clsPill(buCls)}</div><div class="mini-kpi-sub">İklim ${fmtTr(gClim.sBu, 2)} · Arazi ${fmtTr(gLand.sBu, 2)}</div></div>
                <div class="mini-kpi"><div class="mini-kpi-lbl">🌻 Ayçiçeği Nihai Puan</div><div class="mini-kpi-val">${fmtTr(ayFin, 2)} ${clsPill(ayCls)}</div><div class="mini-kpi-sub">İklim ${fmtTr(gClim.sAy, 2)} · Arazi ${fmtTr(gLand.sAy, 2)}</div></div>
                <div class="mini-kpi"><div class="mini-kpi-lbl">Harita Renk Modu</div><div class="mini-kpi-val">${kriterMapCrop === 'bugday' ? 'Buğday' : 'Ayçiçeği'}</div><div class="mini-kpi-sub">283 Nokta · 5-NN IDW + Toprak</div></div>
            </div>
            <div class="table-wrap">
                <table class="dash-table">
                    <thead><tr><th>Kriter (5-NN İklim / Toprak)</th><th>Ağırlık</th><th>🌾 Buğday (Değer · Sınıf · Katkı)</th><th>🌻 Ayçiçeği (Değer · Sınıf · Katkı)</th></tr></thead>
                    <tbody>
                        <tr style="background:#eff6ff;"><td colspan="4" style="font-weight:700; color:#1e3a8a;">🌡️ Enterpole Edilmiş İklim Verileri (8 Kriter — 5-NN Jeodezik IDW)</td></tr>
                        ${gClim.html}
                        <tr class="row-subtotal">
                            <td>İklim Ara Toplamı</td><td>%${fmtTr(gClim.sW * 100, 2)}</td>
                            <td><b>${fmtTr(gClim.sBu, 2)} p</b></td><td><b>${fmtTr(gClim.sAy, 2)} p</b></td>
                        </tr>
                        <tr style="background:#fefce8;"><td colspan="4" style="font-weight:700; color:#854d0e;">🪨 Toprak &amp; Topoğrafya Kriterleri (7 Kriter)</td></tr>
                        ${gLand.html}
                        <tr class="row-subtotal">
                            <td>Toprak + Topo Ara Toplamı</td><td>%${fmtTr(gLand.sW * 100, 2)}</td>
                            <td><b>${fmtTr(gLand.sBu, 2)} p</b></td><td><b>${fmtTr(gLand.sAy, 2)} p</b></td>
                        </tr>
                        <tr class="row-total">
                            <td>GENEL TOPLAM (Nihai AHP Puanı)</td><td>%100,00</td>
                            <td>${clsPill(buCls)} <b>${fmtTr(buFin, 2)} p</b></td>
                            <td>${clsPill(ayCls)} <b>${fmtTr(ayFin, 2)} p</b></td>
                        </tr>
                    </tbody>
                </table>
            </div>
        `;
    } catch (e) {
        body.textContent = 'Kriter harita karnesi yüklenemedi: ' + e.message;
    }
};

// =============================================================================
// SEKME 4: SAHA VERİM DOĞRULAMASI
// =============================================================================
window.setVerimCrop = function (crop) {
    verimCrop = crop;
    document.getElementById('btnV4Bu').classList.toggle('active', crop === 'bugday');
    document.getElementById('btnV4Ay').classList.toggle('active', crop === 'aycicegi');
    renderTabVerim();
};

window.renderVerimPointKarne = async function () {
    const sel = document.getElementById('selVerimPoint');
    const body = document.getElementById('verimPointKarneBody');
    if (!sel || !body) return;
    try {
        const vj = await loadStaticJson(`data/verim_dogrulama_${verimCrop}.json`);
        const feats = ((vj.geojson && vj.geojson.features) || []).slice().sort((a, b) =>
            String(a.properties.kod).localeCompare(String(b.properties.kod), 'tr', { numeric: true })
        );
        const prevVal = sel.value;
        sel.innerHTML = feats.map(f => {
            const p = f.properties;
            return `<option value="${p.id}">${p.kod} — ${regionFromKod(p.kod)} (${p.eslesme_durumu}: M ${p.model_sinif} / G ${p.gozlem_sinif})</option>`;
        }).join('');
        if (prevVal && feats.some(x => String(x.properties.id) === String(prevVal))) {
            sel.value = prevVal;
        } else {
            const t06 = feats.find(x => String(x.properties.id) === '205' || x.properties.kod === 'T06');
            if (t06) sel.value = String(t06.properties.id);
        }

        const f = feats.find(x => String(x.properties.id) === String(sel.value)) || feats[0];
        const p = f.properties;
        renderMiniMap({
            id: 'mapKarneVerim',
            features: feats,
            selectedId: p.id,
            accentColor: '#0f172a',
            getId: x => x.properties.id,
            getLabel: x => `${x.properties.kod} (${x.properties.eslesme_durumu}: M ${x.properties.model_sinif} / G ${x.properties.gozlem_sinif})`,
            getDotColor: x => x.properties.yonlu_fark == 0 ? '#16a34a' : (x.properties.yonlu_fark > 0 ? '#2563eb' : '#dc2626'),
            onSelect: (fid) => { sel.value = fid; renderVerimPointKarne(); }
        });
        const unitNote = verimCrop === 'bugday' ? 'kg/da' : 'kg/da';
        const matchCls = p.yonlu_fark == 0 ? 'b-low' : (p.yonlu_fark > 0 ? 'b-med' : 'b-high');
        const methodTxt = p.aktarim_yontemi === '5NN_IDW' ? '5-NN Yedek IDW (5 km boş)' : `5 km IDW (${p.parsel_sayisi_5km} parsel)`;
        const penRows = p.top_penalties || [];

        body.innerHTML = `
            <div class="karne-kpis">
                <div class="mini-kpi"><div class="mini-kpi-lbl">Nokta &amp; Ürün</div><div class="mini-kpi-val">${p.kod} (${regionFromKod(p.kod)})</div><div class="mini-kpi-sub">Ürün: ${verimCrop === 'bugday' ? 'Ekmeklik Buğday' : 'Yağlık Ayçiçeği'}</div></div>
                <div class="mini-kpi"><div class="mini-kpi-lbl">Model Puanı &amp; Sınıfı</div><div class="mini-kpi-val">${fmtTr(p.model_puan, 2)} ${clsPill(p.model_sinif)}</div><div class="mini-kpi-sub">Toplam Ceza: -${fmtTr(p.toplam_ceza, 2)} p</div></div>
                <div class="mini-kpi"><div class="mini-kpi-lbl">Gerçek ÇKS Verimi</div><div class="mini-kpi-val">${fmtTr(p.gozlem_verim, 1)} ${unitNote} ${clsPill(p.gozlem_sinif)}</div><div class="mini-kpi-sub">${methodTxt} · En yakın ${fmtTr(p.en_yakin_parsel_km, 2)} km</div></div>
                <div class="mini-kpi"><div class="mini-kpi-lbl">Eşleşme Teşhisi</div><div class="mini-kpi-val"><span class="badge ${matchCls}">${p.sapma_yonu}</span></div><div class="mini-kpi-sub">Sınıf Farkı: ${p.sinif_farki} basamak</div></div>
            </div>
            <div class="table-wrap">
                <table class="dash-table">
                    <thead><tr><th>Sıra</th><th>Puanı Düşüren Ana Kriter</th><th>Noktadaki Ölçüm Değeri</th><th>FAO Sınıfı</th><th>Model Puanından Düşen Ceza</th></tr></thead>
                    <tbody>
                        ${penRows.map((r, i) => `
                            <tr>
                                <td><b>#${i + 1}</b></td>
                                <td style="font-weight:700;">${r.kriter}</td>
                                <td>${r.deger}</td>
                                <td>${clsPill(r.sinif)}</td>
                                <td class="delta-neg">-${fmtTr(r.ceza, 2)} puan</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    } catch (e) {
        body.textContent = 'Doğrulama noktası yüklenemedi: ' + e.message;
    }
};

function renderTabVerim() {
    const isBu = verimCrop === 'bugday';
    const cName = isBu ? 'Buğday' : 'Ayçiçeği';
    const v98 = dashData.verim_dashboard[verimCrop];
    const vGen = dashData.verim_tr21_summary.genel[verimCrop];

    document.getElementById('lnkVerimMap').href = `index.html?tab=verim&urun=${isBu ? 'bugday' : 'aycicek'}`;

    document.getElementById('verimTabKpis').innerHTML = `
        <div class="kpi-card k-green">
            <div class="kpi-label">98 Kuru Nokta Tam Uyumu</div>
            <div class="kpi-val">%${fmtTr(v98.oa_pct, 2)} (${v98.tam_uyum_n}/98)</div>
            <div class="kpi-note">±1 Komşu Uyumu: %${fmtTr(v98.komsu_pct, 1)} · 5-NN yedek: ${v98.fallback_n}</div>
        </div>
        <div class="kpi-card k-blue">
            <div class="kpi-label">98 Nokta Yönlü Sapma</div>
            <div class="kpi-val">G&gt;M: ${v98.gercek_yukari_n} · G&lt;M: ${v98.gercek_asagi_n}</div>
            <div class="kpi-note">Ort. Verim: ${fmtTr(v98.ort_gozlem_verim, 1)} kg/da · r = ${fmtTr(v98.pearson_r, 4)}</div>
        </div>
        <div class="kpi-card k-amber">
            <div class="kpi-label">Genel TR21 Havuzu (n=${vGen.n})</div>
            <div class="kpi-val">%${fmtTr(vGen.tam_pct, 2)} Tam Uyum</div>
            <div class="kpi-note">±1 Komşu: %${fmtTr(vGen.komsu_pct, 2)} · r = ${fmtTr(vGen.r, 4)}</div>
        </div>
        <div class="kpi-card k-teal">
            <div class="kpi-label">TR21 Ort. Parsel Verimi</div>
            <div class="kpi-val">${vGen.ort_verim} kg/da</div>
            <div class="kpi-note">Ort. AHP Puanı: ${fmtTr(vGen.ort_puan, 2)}</div>
        </div>
    `;

    document.getElementById('titleC4Pen').textContent = `n = 98 Kriter Bazlı Puan Cezası Teşhisi (${cName})`;
    document.getElementById('subC4Pen').textContent = isBu
        ? 'Buğday (-18,54p ort. ceza): YFS ve OM muhafazakâr (G > M) sapmanın ana etkenidir'
        : 'Ayçiçeği (-36,51p ort. ceza): YFS 98/98 noktada sabit -16,04p ceza yazar; TFS ve OM ayrıştırır';

    const pens = dashData.penalty_breakdown[verimCrop];
    makeChart('c4_penalty', 'c4_penalty', {
        type: 'bar',
        data: {
            labels: pens.map(p => `${p.kod} (${p.ad})`),
            datasets: [
                { label: 'Gerçek > Model (G > M)', data: pens.map(p => -Number(p.gm)), backgroundColor: '#dc2626' },
                { label: 'Tam Uyum Grubu',         data: pens.map(p => -Number(p.tam)), backgroundColor: '#2563eb' }
            ]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            scales: { x: { min: -18, max: 0, title: { display: true, text: 'Ortalama Puan Kaybı' } } },
            plugins: { tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${fmtTr(ctx.parsed.x, 2)} puan` } } }
        }
    });

    document.getElementById('titleC4Mat').textContent = `4×4 Karışıklık Matrisi ve Yönlü Sapma (${cName}, n = 98)`;
    document.getElementById('verim4InlineBox').innerHTML =
        `<b>Tam Uyum:</b> <span style="color:#15803d;font-weight:700;">${v98.tam_uyum_n} nokta (%${fmtTr(v98.oa_pct, 2)})</span> &nbsp;|&nbsp; ` +
        `<b>Gerçek &gt; Model:</b> <span style="color:#1d4ed8;font-weight:700;">${v98.gercek_yukari_n} (%${fmtTr(v98.gercek_yukari_pct, 2)})</span> &nbsp;|&nbsp; ` +
        `<b>Gerçek &lt; Model:</b> <span style="color:#b91c1c;font-weight:700;">${v98.gercek_asagi_n} (%${fmtTr(v98.gercek_asagi_pct, 2)})</span>`;

    const cls = v98.matrix.classes || ['S1', 'S2', 'S3', 'N'];
    const cnt = v98.matrix.counts || {};
    const rTot = v98.matrix.row_totals || {};
    const cTot = v98.matrix.col_totals || {};
    const rPct = v98.matrix.row_match_pct || {};
    let mHtml = `<table class="dash-table matrix-table"><thead><tr><th>Model \\ Gözlem</th>`;
    cls.forEach(c => { mHtml += `<th>${c}</th>`; });
    mHtml += `<th>Toplam</th><th>Örtüşme</th></tr></thead><tbody>`;
    cls.forEach((rc, ri) => {
        mHtml += `<tr><td style="font-weight:700;background:#f8fafc;">${rc}</td>`;
        cls.forEach((cc, ci) => {
            const v = (cnt[rc] && cnt[rc][cc] !== undefined) ? cnt[rc][cc] : 0;
            const bg = (ri === ci && v > 0) ? '#dcfce7' : ((ri > ci && v > 0) ? '#dbeafe' : ((ri < ci && v > 0) ? '#fee2e2' : '#fff'));
            mHtml += `<td style="background:${bg};font-weight:${ri === ci ? '700' : '400'};">${v}</td>`;
        });
        const ps = rPct[rc] !== null && rPct[rc] !== undefined ? `%${fmtTr(rPct[rc], 1)}` : '—';
        mHtml += `<td style="font-weight:700;background:#f8fafc;">${rTot[rc] ?? 0}</td><td>${ps}</td></tr>`;
    });
    mHtml += `<tr style="background:#f1f5f9;font-weight:700;"><td>Toplam</td>`;
    cls.forEach(cc => { mHtml += `<td>${cTot[cc] ?? 0}</td>`; });
    mHtml += `<td>${v98.n}</td><td style="color:#15803d;">%${fmtTr(v98.oa_pct, 2)}</td></tr></tbody></table>`;
    document.getElementById('verim4MatrixWrap').innerHTML = mHtml;

    const illerOnly = dashData.verim_tr21_summary.iller.slice(0, 3);
    makeChart('c4_parselIller', 'c4_parselIller', {
        type: 'bar',
        data: {
            labels: illerOnly.map(r => `${r.il} (Top: ${Number(r.top_parsel).toLocaleString('tr-TR')})`),
            datasets: [
                { label: 'Buğday Parseli (n)',   data: illerOnly.map(r => r.bu_parsel), backgroundColor: '#16a34a' },
                { label: 'Ayçiçeği Parseli (n)', data: illerOnly.map(r => r.ay_parsel), backgroundColor: '#f59e0b' }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { min: 0, title: { display: true, text: 'Tekil Kuru Tarım Parseli (Adet)' } } },
            plugins: { tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${Number(ctx.parsed.y).toLocaleString('tr-TR')} parsel` } } }
        }
    });

    // Yeni Grafik: TR21 İllerine Göre n=98 Eşleşme Grafiği
    const prov98 = (dashData.verim_98_provincial && dashData.verim_98_provincial[verimCrop]) || [];
    document.getElementById('titleC4MatchIller').textContent = `TR21 İllerine Göre Saha Doğrulama Eşleşmesi (${cName}, n = 98)`;
    makeChart('c4_matchIller', 'c4_matchIller', {
        type: 'bar',
        data: {
            labels: prov98.map(r => `${r.il} (n=${r.n} · %${fmtTr(r.oa_pct, 1)})`),
            datasets: [
                { label: 'Tam Uyum',              data: prov98.map(r => r.tam), backgroundColor: '#16a34a' },
                { label: 'Gerçek > Model (G>M)',  data: prov98.map(r => r.gm),  backgroundColor: '#2563eb' },
                { label: 'Gerçek < Model (G<M)',  data: prov98.map(r => r.gl),  backgroundColor: '#dc2626' }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { x: { stacked: true }, y: { stacked: true, max: 70, title: { display: true, text: 'Doğrulama Noktası Sayısı' } } },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: (ctx) => {
                            const row = prov98[ctx.dataIndex];
                            return `${ctx.dataset.label}: ${ctx.parsed.y} / ${row.n} (%${fmtTr((ctx.parsed.y / row.n) * 100, 1)})`;
                        }
                    }
                }
            }
        }
    });

    document.querySelector('#tblTr21Iller tbody').innerHTML = dashData.verim_tr21_summary.iller.map((r, i) => `
        <tr class="${i === 3 ? 'row-total' : ''}">
            <td style="font-weight:700;">${r.il}</td>
            <td>${r.donem}</td>
            <td><b>${Number(r.top_parsel).toLocaleString('tr-TR')}</b></td>
            <td>${Number(r.ay_parsel).toLocaleString('tr-TR')} (${r.ay_n} nokta)</td>
            <td>${r.ay_verim}</td>
            <td>${Number(r.bu_parsel).toLocaleString('tr-TR')} (${r.bu_n} nokta)</td>
            <td>${r.bu_verim}</td>
        </tr>
    `).join('');
    document.getElementById('tr21GenelNot').innerHTML = `<h4>Genel TR21 Notu (${cName})</h4><p>${vGen.not}</p>`;

    renderVerimPointKarne();
}

// =============================================================================
// SEKME 5: İKLİM PROJEKSİYONLARI (BÖLÜM A ZAMAN SEYRİ + BÖLÜM B TAM DİNAMİK)
// =============================================================================
window.setProjFilter = function (key, val) {
    projFilter[key] = val;
    document.getElementById('pSen585').classList.toggle('active', projFilter.senaryo === 'ssp585');
    document.getElementById('pSen245').classList.toggle('active', projFilter.senaryo === 'ssp245');
    document.getElementById('pSenCmp').classList.toggle('active', projFilter.senaryo === 'compare');

    document.getElementById('pModEns').classList.toggle('active', projFilter.model === 'Topluluk');
    document.getElementById('pModCnrm').classList.toggle('active', projFilter.model === 'CNRM-ESM2-1');
    document.getElementById('pModEc').classList.toggle('active', projFilter.model === 'EC-Earth3');
    document.getElementById('pModMpi').classList.toggle('active', projFilter.model === 'MPI-ESM1-2-HR');
    document.getElementById('pModCmp').classList.toggle('active', projFilter.model === 'compare');

    const dMap = { '2020-2039': 'pDon1', '2040-2059': 'pDon2', '2060-2079': 'pDon3', '2080-2099': 'pDon4' };
    Object.keys(dMap).forEach(dk => document.getElementById(dMap[dk]).classList.toggle('active', projFilter.donem === dk));

    renderProjDynamicSection();
};

window.setPhenCrop = function (crop) {
    phenCrop = crop;
    document.getElementById('btnPhenBu').classList.toggle('active', crop === 'bugday');
    document.getElementById('btnPhenAy').classList.toggle('active', crop === 'aycicegi');
    renderProjPhenChart();
};

window.setCritSeriesCrop = function (crop) {
    critSeriesCrop = crop;
    document.getElementById('btnCritBu').classList.toggle('active', crop === 'bugday');
    document.getElementById('btnCritAy').classList.toggle('active', crop === 'aycicegi');
    renderProjCritSeries();
};

window.setProjPointCrop = function (crop) {
    projPointCrop = crop;
    document.getElementById('btnProjPtBu').classList.toggle('active', crop === 'bugday');
    document.getElementById('btnProjPtAy').classList.toggle('active', crop === 'aycicegi');
    renderProjPointKarne();
};

window.setProjTableAll = function (all) {
    projShowAllRows = all;
    document.getElementById('btnTblFilt').classList.toggle('active', !all);
    document.getElementById('btnTblAll').classList.toggle('active', all);
    renderProjTable();
};

function modDisplay(m) {
    return m === 'Topluluk' ? 'Bölge Ortalaması' : m;
}
function scDisplay(s, full = false) {
    if (s === 'ssp585') return full ? 'SSP5-8.5 (Kötümser Senaryo)' : 'SSP5-8.5 (Kötümser)';
    return full ? 'SSP2-4.5 (İyimser Senaryo)' : 'SSP2-4.5 (İyimser)';
}

function findProjRow(crop, sen, mdl, don) {
    const arr = mdl === 'Topluluk'
        ? dashData.projections[crop + '_ensemble']
        : dashData.projections[crop + '_models'];
    return arr.find(x => x.senaryo === sen && x.model === mdl && x.donem === don);
}

window.setTrajFilter = function (mode) {
    trajFilter = mode;
    const map = { all: 'btnTrajAll', ssp585: 'btnTraj585', ssp245: 'btnTraj245', ensemble: 'btnTrajEns' };
    Object.entries(map).forEach(([k, id]) => {
        const b = document.getElementById(id);
        if (b) b.classList.toggle('active', k === mode);
    });
    renderProjStaticOverview();
};

function renderProjStaticOverview() {
    const donKeys = ['2020-2039', '2040-2059', '2060-2079', '2080-2099'];
    const labels = [['2014–2024', '(Geçmiş Dönem)'], '2020–2039', '2040–2059', '2060–2079', '2080–2099'];
    const getS = (crop, sen, mdl) => {
        const out = [Number(dashData.baseline[crop].ort)];
        donKeys.forEach(dk => { const r = findProjRow(crop, sen, mdl, dk); out.push(r ? Number(r.ort) : null); });
        return out;
    };

    const specs = [
        { sen: 'ssp245', mdl: 'Topluluk',      isEns: true,  label: 'SSP2-4.5 Bölge Ort.',   borderColor: '#1d4ed8', backgroundColor: '#1d4ed8', borderDash: [7, 4], borderWidth: 3.8, pointRadius: 4.5 },
        { sen: 'ssp245', mdl: 'CNRM-ESM2-1',   isEns: false, label: 'CNRM (SSP2-4.5)',       borderColor: '#3b82f6', backgroundColor: '#3b82f6', borderDash: [3, 3], borderWidth: 1.8, pointRadius: 2.5 },
        { sen: 'ssp245', mdl: 'EC-Earth3',     isEns: false, label: 'EC-Earth3 (SSP2-4.5)',  borderColor: '#0891b2', backgroundColor: '#0891b2', borderDash: [3, 3], borderWidth: 1.8, pointRadius: 2.5 },
        { sen: 'ssp245', mdl: 'MPI-ESM1-2-HR', isEns: false, label: 'MPI (SSP2-4.5)',        borderColor: '#6366f1', backgroundColor: '#6366f1', borderDash: [3, 3], borderWidth: 1.8, pointRadius: 2.5 },
        { sen: 'ssp585', mdl: 'Topluluk',      isEns: true,  label: 'SSP5-8.5 Bölge Ort.',   borderColor: '#dc2626', backgroundColor: '#dc2626', borderWidth: 3.8, pointRadius: 4.5 },
        { sen: 'ssp585', mdl: 'CNRM-ESM2-1',   isEns: false, label: 'CNRM (SSP5-8.5)',       borderColor: '#f43f5e', backgroundColor: '#f43f5e', borderWidth: 1.8, pointRadius: 2.5 },
        { sen: 'ssp585', mdl: 'EC-Earth3',     isEns: false, label: 'EC-Earth3 (SSP5-8.5)',  borderColor: '#f97316', backgroundColor: '#f97316', borderWidth: 1.8, pointRadius: 2.5 },
        { sen: 'ssp585', mdl: 'MPI-ESM1-2-HR', isEns: false, label: 'MPI (SSP5-8.5)',        borderColor: '#9333ea', backgroundColor: '#9333ea', borderWidth: 1.8, pointRadius: 2.5 }
    ];

    const filteredSpecs = specs.filter(sp => {
        if (trajFilter === 'ssp585') return sp.sen === 'ssp585';
        if (trajFilter === 'ssp245') return sp.sen === 'ssp245';
        if (trajFilter === 'ensemble') return sp.isEns;
        return true;
    });

    const buildDs = (crop, yMin, yMax) => ({
        type: 'line',
        data: {
            labels,
            datasets: filteredSpecs.map(sp => {
                const ds = {
                    label: sp.label,
                    data: getS(crop, sp.sen, sp.mdl),
                    borderColor: sp.borderColor,
                    backgroundColor: sp.backgroundColor,
                    borderWidth: sp.borderWidth,
                    pointRadius: sp.pointRadius,
                    pointHoverRadius: 6,
                    tension: 0.2
                };
                if (sp.borderDash) ds.borderDash = sp.borderDash;
                return ds;
            })
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            scales: { y: { min: yMin, max: yMax, title: { display: true, text: crop === 'bugday' ? 'Buğday Uygunluk Puanı' : 'Ayçiçeği Uygunluk Puanı' } } },
            plugins: {
                legend: { labels: { boxWidth: 20, padding: 10, font: { size: 11 } } },
                tooltip: {
                    itemSort: (a, b) => b.parsed.y - a.parsed.y,
                    callbacks: { label: ctx => `${ctx.dataset.label}: ${fmtTr(ctx.parsed.y, 2)} p` }
                }
            }
        }
    });

    makeChart('c5_statTrajBu', 'c5_statTrajBu', buildDs('bugday', 72, 84));
    makeChart('c5_statTrajAy', 'c5_statTrajAy', buildDs('aycicegi', 54, 68));
}

function renderProjPhenChart() {
    const sc = projFilter.senaryo === 'compare' ? 'ssp585' : projFilter.senaryo;
    const don = projFilter.donem;
    const isAy = phenCrop === 'aycicegi';
    const scTxt = scDisplay(sc);

    document.getElementById('titleC5Phen').textContent = `Fenolojik İklim Değişikliği (${isAy ? 'Ayçiçeği' : 'Buğday'} · ${scTxt} · ${don})`;
    const arr = dashData.phenology_climate[phenCrop];
    const ref = arr.find(x => x.sen === 'mevcut');
    const fut = arr.find(x => x.sen === sc && x.donem === don);
    if (!ref || !fut) return;

    const dT = [Number((fut.tvs - ref.tvs).toFixed(2)), Number((fut.tfs - ref.tfs).toFixed(2)), Number((fut.trs - ref.trs).toFixed(2)), Number((fut.tgc - ref.tgc).toFixed(2))];
    const dP = [
        Number((((fut.yvs - ref.yvs) / ref.yvs) * 100).toFixed(1)),
        Number((((fut.yfs - ref.yfs) / ref.yfs) * 100).toFixed(1)),
        Number((((fut.yrs - ref.yrs) / ref.yrs) * 100).toFixed(1)),
        Number((((fut.ygc - ref.ygc) / ref.ygc) * 100).toFixed(1))
    ];

    makeChart('c5_phenology', 'c5_phenology', {
        data: {
            labels: ['Vejetatif (VS)', 'Çiçeklenme (FS)', 'Olgunlaşma (RS)', 'Toplam Döngü (GC)'],
            datasets: [
                { type: 'bar', label: 'Sıcaklık Değişimi ΔT (°C)', data: dT, backgroundColor: '#dc2626', yAxisID: 'yT' },
                { type: 'bar', label: 'Yağış Değişimi ΔP (%)',    data: dP, backgroundColor: '#2563eb', yAxisID: 'yP' }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                yT: { type: 'linear', position: 'left',  min: -2, max: 6.5, title: { display: true, text: 'ΔT (°C)' } },
                yP: { type: 'linear', position: 'right', min: -60, max: 20, grid: { drawOnChartArea: false }, ticks: { callback: v => '%' + v } }
            }
        }
    });
}

function renderDynProvincialChart() {
    const activeSc  = projFilter.senaryo === 'compare' ? 'ssp585' : projFilter.senaryo;
    const activeMod = projFilter.model   === 'compare' ? 'Topluluk' : projFilter.model;
    const activeDon = projFilter.donem;
    const TR21 = new Set(['Edirne', 'Kırklareli', 'Tekirdağ']);
    const rows585 = (dashData.provincial_proj_all || []).filter(x => TR21.has(x.bolge) && x.senaryo === activeSc && x.model === activeMod && x.donem === activeDon);
    const rows245 = (dashData.provincial_proj_all || []).filter(x => TR21.has(x.bolge) && x.senaryo === 'ssp245' && x.model === activeMod && x.donem === activeDon);

    if (projFilter.senaryo === 'compare') {
        document.getElementById('titleC5Prov').textContent = `TR21 İlleri İklimsel Kırılganlık (${modDisplay(activeMod)} · ${activeDon} · SSP2-4.5 vs SSP5-8.5)`;
        document.getElementById('subC5Prov').textContent = 'Geçmiş döneme (2014–2024) göre iyimser ve kötümser senaryolardaki il bazlı puan değişikliği';
        makeChart('c5_dynProvincial', 'c5_dynProvincial', {
            type: 'bar',
            data: {
                labels: rows585.map(r => `${r.bolge} (n=${r.n})`),
                datasets: [
                    { label: 'Buğday Geçmiş Dönem',     data: rows585.map(r => r.bu_mevcut), backgroundColor: '#86efac' },
                    { label: 'Buğday SSP2-4.5 (İyims.)', data: rows245.map(r => r.bu_fut),    backgroundColor: '#22c55e' },
                    { label: 'Buğday SSP5-8.5 (Kötüm.)', data: rows585.map(r => r.bu_fut),    backgroundColor: '#15803d' },
                    { label: 'Ayç. Geçmiş Dönem',       data: rows585.map(r => r.ay_mevcut), backgroundColor: '#fde68a' },
                    { label: 'Ayç. SSP2-4.5 (İyims.)',   data: rows245.map(r => r.ay_fut),    backgroundColor: '#f59e0b' },
                    { label: 'Ayç. SSP5-8.5 (Kötüm.)',   data: rows585.map(r => r.ay_fut),    backgroundColor: '#b91c1c' }
                ]
            },
            options: { responsive: true, maintainAspectRatio: false, scales: { y: { min: 45, max: 88, title: { display: true, text: 'Ortalama Uygunluk Puanı' } } } }
        });
    } else {
        const scTxt = scDisplay(activeSc);
        document.getElementById('titleC5Prov').textContent = `TR21 İlleri Bazlı İklimsel Kırılganlık (${scTxt} · ${modDisplay(activeMod)} · ${activeDon})`;
        document.getElementById('subC5Prov').textContent = 'Seçili senaryo, model ve döneme göre TR21 illerinde geçmiş dönem → gelecek puan değişikliği';
        makeChart('c5_dynProvincial', 'c5_dynProvincial', {
            type: 'bar',
            data: {
                labels: rows585.map(r => `${r.bolge} (n=${r.n})`),
                datasets: [
                    { label: 'Buğday Geçmiş Dönem',    data: rows585.map(r => r.bu_mevcut), backgroundColor: '#4ade80' },
                    { label: `Buğday (${activeDon})`,   data: rows585.map(r => r.bu_fut),    backgroundColor: '#15803d' },
                    { label: 'Ayçiçeği Geçmiş Dönem',  data: rows585.map(r => r.ay_mevcut), backgroundColor: '#fbbf24' },
                    { label: `Ayçiçeği (${activeDon})`, data: rows585.map(r => r.ay_fut),    backgroundColor: '#b45309' }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: { y: { min: 45, max: 88, title: { display: true, text: 'Ortalama Uygunluk Puanı' } } },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: (ctx) => {
                                const r = rows585[ctx.dataIndex];
                                if (ctx.datasetIndex === 1) return `Buğday ${activeDon}: ${fmtTr(r.bu_fut, 2)} (${fmtTr(r.bu_fut - r.bu_mevcut, 2)} · n(S1)=${r.bu_s1}, n(S2)=${r.bu_s2})`;
                                if (ctx.datasetIndex === 3) return `Ayçiçeği ${activeDon}: ${fmtTr(r.ay_fut, 2)} (${fmtTr(r.ay_fut - r.ay_mevcut, 2)} · n(S2)=${r.ay_s2}, n(S3)=${r.ay_s3})`;
                                return `${ctx.dataset.label}: ${fmtTr(ctx.parsed.y, 2)} p`;
                            }
                        }
                    }
                }
            }
        });
    }
}

function renderDynSeasonalChart() {
    const activeSc  = projFilter.senaryo === 'compare' ? 'ssp585' : projFilter.senaryo;
    const activeMod = projFilter.model;
    const activeDon = projFilter.donem;
    const src = dashData.seasonal_precip_all || [];
    const models = ['EC-Earth3', 'CNRM-ESM2-1', 'MPI-ESM1-2-HR'];
    const gv = (s, m, mv) => Number((src.find(x => x.senaryo === s && x.model === m && x.donem === activeDon && x.mevsim === mv) || {}).degisim_pct || 0);

    if (projFilter.senaryo === 'compare') {
        const seasons = [
            { k: 'kis',      ad: 'Kış (Ara–Şub)' },
            { k: 'ilkbahar', ad: 'İlkbahar (Mar–May)' },
            { k: 'yaz',      ad: 'Yaz (Haz–Ağu)' },
            { k: 'sonbahar', ad: 'Sonbahar (Eyl–Kas)' }
        ];
        const avgSc = (s, mv) => (activeMod !== 'Topluluk' && activeMod !== 'compare')
            ? gv(s, activeMod, mv)
            : Number((models.reduce((acc, m) => acc + gv(s, m, mv), 0) / 3).toFixed(1));
        const modLbl = (activeMod === 'Topluluk' || activeMod === 'compare') ? 'Bölge Ortalaması (3 Model)' : activeMod;
        document.getElementById('titleC5Seas').textContent = `Mevsimsel Yağış Değişimi: SSP2-4.5 (İyimser) vs SSP5-8.5 (Kötümser) (${modLbl} · ${activeDon})`;
        makeChart('c5_dynSeasonal', 'c5_dynSeasonal', {
            type: 'bar',
            data: {
                labels: seasons.map(x => x.ad),
                datasets: [
                    { label: 'SSP2-4.5 İyimser (% Değişim)',  data: seasons.map(x => avgSc('ssp245', x.k)), backgroundColor: '#2563eb' },
                    { label: 'SSP5-8.5 Kötümser (% Değişim)', data: seasons.map(x => avgSc('ssp585', x.k)), backgroundColor: '#dc2626' }
                ]
            },
            options: { responsive: true, maintainAspectRatio: false, scales: { y: { ticks: { callback: v => '%' + v } } } }
        });
    } else {
        const scTxt = scDisplay(activeSc);
        const showModels = (activeMod === 'Topluluk' || activeMod === 'compare') ? models : [activeMod];
        document.getElementById('titleC5Seas').textContent = `İklim Modellerinde Mevsimsel Yağış Ayrışması (${scTxt}, ${activeDon})`;
        makeChart('c5_dynSeasonal', 'c5_dynSeasonal', {
            type: 'bar',
            data: {
                labels: showModels,
                datasets: [
                    { label: 'Kış (Aralık–Şubat)',      data: showModels.map(m => gv(activeSc, m, 'kis')),      backgroundColor: '#2563eb' },
                    { label: 'İlkbahar (Mart–Mayıs)',   data: showModels.map(m => gv(activeSc, m, 'ilkbahar')), backgroundColor: '#0d9488' },
                    { label: 'Yaz (Haziran–Ağustos)',   data: showModels.map(m => gv(activeSc, m, 'yaz')),      backgroundColor: '#dc2626' },
                    { label: 'Sonbahar (Eylül–Kasım)',  data: showModels.map(m => gv(activeSc, m, 'sonbahar')), backgroundColor: '#f59e0b' }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: { y: { min: -65, max: 20, ticks: { callback: v => '%' + v } } },
                plugins: { tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: %${fmtTr(ctx.parsed.y, 1)}` } } }
            }
        });
    }
}

function renderDynTransitionTable() {
    const activeSc  = projFilter.senaryo === 'compare' ? 'ssp585' : projFilter.senaryo;
    const activeMod = projFilter.model   === 'compare' ? 'Topluluk' : projFilter.model;
    const activeDon = projFilter.donem;
    const scTxt = scDisplay(activeSc);

    document.getElementById('titleC5Trans').textContent = `Uygunluk Sınıf Değişim Matrisi — Geçmiş Dönem (2014–2024) → ${scTxt} (${modDisplay(activeMod)} · ${activeDon})`;
    const theadEl = document.querySelector('#tblTransition thead tr');
    if (theadEl) {
        theadEl.innerHTML = `<th>Ürün</th><th>Geçmiş Dönem Sınıfı (2014–2024)</th><th>Geçmiş Dönem (n / %)</th><th>Gelecek S1 (${activeDon})</th><th>Gelecek S2 (${activeDon})</th><th>Gelecek S3 (${activeDon})</th><th>Değişim Karakteri (Geçmiş → Gelecek)</th>`;
    }

    const key = `${activeSc}|${activeMod}|${activeDon}`;
    const rows = (dashData.transition_matrix_all && dashData.transition_matrix_all[key]) || dashData.transition_matrix_2099;
    const baseBu = dashData.baseline.bugday;
    const baseAy = dashData.baseline.aycicegi;

    document.querySelector('#tblTransition tbody').innerHTML = rows.map((r, i) => {
        if (i === 2 || i === 5) {
            const bObj = (i === 2) ? baseBu : baseAy;
            const refSummary = (i === 2)
                ? `n(S1)=${bObj.s1} / n(S2)=${bObj.s2}`
                : `n(S2)=${bObj.s2} / n(S3)=${bObj.s3}`;
            const fmtTotCell = (colKey, rawStr, baseCnt) => {
                const futCnt = parseInt(rawStr, 10) || 0;
                const bCnt = Number(baseCnt || 0);
                const diff = futCnt - bCnt;
                const pctM = String(rawStr).match(/\(([^)]+)\)/);
                const pctTxt = pctM ? pctM[1] : `%${fmtTr((futCnt / 283) * 100, 1)}`;
                const diffStr = diff === 0 ? '0' : `${diff > 0 ? '+' : ''}${diff}`;
                let clsCss = 'delta-zero';
                if (colKey === 's1') clsCss = diff > 0 ? 'delta-pos' : (diff < 0 ? 'delta-neg' : 'delta-zero');
                else if (colKey === 's3') clsCss = diff > 0 ? 'delta-neg' : (diff < 0 ? 'delta-pos' : 'delta-zero');
                else if (colKey === 's2' && i === 5) clsCss = diff > 0 ? 'delta-pos' : (diff < 0 ? 'delta-neg' : 'delta-zero');
                return `<b>${bCnt} → ${futCnt}</b> <span class="${clsCss}">(${diffStr})</span><br><span style="font-size:11px; color:#475569;">${pctTxt}</span>`;
            };
            return `
                <tr class="row-total">
                    <td style="font-weight:700;">${r.urun}</td>
                    <td>Geçmiş Dönem (2014–2024) → ${activeDon}</td>
                    <td><b>${refSummary}</b></td>
                    <td>${fmtTotCell('s1', r.s1, bObj.s1)}</td>
                    <td>${fmtTotCell('s2', r.s2, bObj.s2)}</td>
                    <td>${fmtTotCell('s3', r.s3, bObj.s3)}</td>
                    <td>${r.not}</td>
                </tr>
            `;
        }
        return `
            <tr>
                <td style="font-weight:700;">${r.urun}</td>
                <td>${r.mevcut}</td>
                <td><b>n=${r.top}</b> (%${fmtTr((Number(r.top) / 283) * 100, 1)})</td>
                <td>${r.s1}</td>
                <td>${r.s2}</td>
                <td>${r.s3}</td>
                <td>${r.not}</td>
            </tr>
        `;
    }).join('');
}

function renderProjCritSeries() {
    const activeSc  = projFilter.senaryo === 'compare' ? 'ssp585' : projFilter.senaryo;
    const activeMod = projFilter.model   === 'compare' ? 'Topluluk' : projFilter.model;
    const isAy = critSeriesCrop === 'aycicegi';
    const suf = isAy ? '_ac' : '_b';
    const scTxt = scDisplay(activeSc);

    document.getElementById('titleC5CritSeries').textContent = `8 İklim Kriterinin Dönemler İçindeki Seyri (${isAy ? 'Ayçiçeği Tmax/P' : 'Buğday Tmean/P'} · ${scTxt} · ${modDisplay(activeMod)})`;

    const ref = dashData.phenology_climate[critSeriesCrop].find(x => x.sen === 'mevcut');
    const srcArr = activeMod === 'Topluluk' ? dashData.climate_criteria_series.ensemble : dashData.climate_criteria_series.models;
    const donKeys = ['2020-2039', '2040-2059', '2060-2079', '2080-2099'];
    const labels = [['2014–2024', '(Geçmiş Dönem)'], '2020–2039', '2040–2059', '2060–2079', '2080–2099'];

    const seriesForCrit = (kBase) => {
        const out = [Number(ref[kBase])];
        donKeys.forEach(dk => {
            const row = srcArr.find(x => x.senaryo === activeSc && x.model === activeMod && x.donem === dk);
            out.push(row ? Number(row[kBase + suf]) : null);
        });
        return out;
    };

    makeChart('c5_critTemp', 'c5_critTemp', {
        type: 'line',
        data: {
            labels,
            datasets: [
                { label: 'Olgunlaşma Sıc. (TRS)', data: seriesForCrit('trs'), borderColor: '#dc2626', borderWidth: 3, tension: 0.2 },
                { label: 'Çiçeklenme Sıc. (TFS)', data: seriesForCrit('tfs'), borderColor: '#ea580c', borderWidth: 3, tension: 0.2 },
                { label: 'Büyüme Sıc. (TGC)',     data: seriesForCrit('tgc'), borderColor: '#2563eb', borderWidth: 2.5, tension: 0.2 },
                { label: 'Vejetatif Sıc. (TVS)',  data: seriesForCrit('tvs'), borderColor: '#0d9488', borderWidth: 2.5, tension: 0.2 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { title: { display: true, text: isAy ? 'Maksimum Sıcaklık (°C)' : 'Ortalama Sıcaklık (°C)' } } },
            plugins: { tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${fmtTr(ctx.parsed.y, 2)} °C` } } }
        }
    });

    makeChart('c5_critRain', 'c5_critRain', {
        type: 'line',
        data: {
            labels,
            datasets: [
                { label: 'Büyüme Yağış (YGC)',     data: seriesForCrit('ygc'), borderColor: '#1d4ed8', borderWidth: 3.5, tension: 0.2 },
                { label: 'Vejetatif Yağış (YVS)',  data: seriesForCrit('yvs'), borderColor: '#0284c7', borderWidth: 2.5, tension: 0.2 },
                { label: 'Çiçeklenme Yağış (YFS)', data: seriesForCrit('yfs'), borderColor: '#d97706', borderWidth: 2.5, tension: 0.2 },
                { label: 'Olgunlaşma Yağış (YRS)', data: seriesForCrit('yrs'), borderColor: '#dc2626', borderWidth: 2.5, tension: 0.2 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { min: 0, title: { display: true, text: 'Toplam Yağış (mm)' } } },
            plugins: { tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${fmtTr(ctx.parsed.y, 1)} mm` } } }
        }
    });
}

const CRIT_PARAM_MAP = {
    w_sicaklik_fs_b: 'TFS',
    w_sicaklik_fs:   'TFS',
    w_yagis_fs:      'YFS',
    w_yagis_gc:      'YGC',
    w_sicaklik_gc:   'TGC',
    w_sicaklik_rs:   'TRS',
    w_yagis_vs:      'YVS',
    w_yagis_rs:      'YRS',
    w_sicaklik_vs:   'TVS'
};

window.renderProjPointKarne = async function () {
    const sel = document.getElementById('selProjPoint');
    const body = document.getElementById('projPointKarneBody');
    if (!sel || !body) return;
    const activeSc  = projFilter.senaryo === 'compare' ? 'ssp585' : projFilter.senaryo;
    const activeMod = projFilter.model   === 'compare' ? 'Topluluk' : projFilter.model;
    const activeDon = projFilter.donem;

    try {
        const topGj = await loadStaticJson('data/harita_toprak.json');
        const features = (topGj.features || []).slice().sort((a, b) =>
            String(a.properties.kod).localeCompare(String(b.properties.kod), 'tr', { numeric: true })
        );
        if (!sel.options.length) {
            sel.innerHTML = features.map(f => `<option value="${f.properties.id}">${f.properties.kod} — ${regionFromKod(f.properties.kod)} (id=${f.properties.id})</option>`).join('');
            const t06 = features.find(x => String(x.properties.id) === '205' || x.properties.kod === 'T06');
            if (t06) sel.value = String(t06.properties.id);
        }

        const pid = String(sel.value);
        const tf = features.find(x => String(x.properties.id) === pid) || features[0];
        const tp = tf.properties;

        renderMiniMap({
            id: 'mapKarneProj',
            features,
            selectedId: tp.id,
            accentColor: '#7c3aed',
            getId: x => x.properties.id,
            getLabel: x => `${x.properties.kod} (${regionFromKod(x.properties.kod)})`,
            getDotColor: () => '#8b5cf6',
            onSelect: (fid) => { sel.value = fid; renderProjPointKarne(); }
        });

        const baseGj = await loadStaticJson(`data/harita_${projPointCrop}.json`);
        const baseP = (baseGj.features.find(x => String(x.properties.id) === pid) || {}).properties || {};

        const projBundle = await loadStaticJson(`data/projeksiyon/${projPointCrop}_${activeSc}.json`);
        let futP = {};
        if (activeMod === 'Topluluk') {
            const gcms = ['CNRM-ESM2-1', 'EC-Earth3', 'MPI-ESM1-2-HR'];
            const gjs = gcms.map(m => projBundle[`${m}_${activeDon}`] || { features: [] });
            const pts = gjs.map(g => ((g.features || []).find(x => String(x.properties.id) === pid) || {}).properties || {});
            const weights = dashData.ahp_weights_exact || [];
            futP = Object.assign({}, pts[0]);
            weights.forEach(w => {
                if (w.grup === 'T' || w.grup === 'P') {
                    const avgVal = pts.reduce((a, p) => a + Number(p[w.val_key] || 0), 0) / pts.length;
                    futP[w.val_key] = avgVal;
                }
            });
            const avgPuan = pts.reduce((a, p) => a + Number(p.puan || 0), 0) / pts.length;
            futP.puan = avgPuan.toFixed(2);
            futP['Genel Uygunluk Sınıfı'] = clsFromScore(avgPuan);
        } else {
            const fGj = projBundle[`${activeMod}_${activeDon}`] || { features: [] };
            futP = ((fGj.features || []).find(x => String(x.properties.id) === pid) || {}).properties || {};
        }

        const dPuan = Number(futP.puan) - Number(baseP.puan);
        const weights = dashData.ahp_weights_exact || [];
        const climWeights = weights.filter(w => w.grup === 'T' || w.grup === 'P');
        const faoCropKey = projPointCrop === 'bugday' ? 'BUGDAY' : 'AYCICEGI';

        body.innerHTML = `
            <div class="karne-kpis">
                <div class="mini-kpi"><div class="mini-kpi-lbl">Nokta &amp; Ürün</div><div class="mini-kpi-val">${tp.kod} (${regionFromKod(tp.kod)})</div><div class="mini-kpi-sub">${projPointCrop === 'bugday' ? 'Buğday' : 'Ayçiçeği'} · ${scDisplay(activeSc)} / ${modDisplay(activeMod)} / ${activeDon}</div></div>
                <div class="mini-kpi"><div class="mini-kpi-lbl">Geçmiş Dönem (2014–2024)</div><div class="mini-kpi-val">${fmtTr(baseP.puan, 2)} ${clsPill(baseP['Genel Uygunluk Sınıfı'])}</div><div class="mini-kpi-sub">Geçmiş Dönem Uygunluk Puanı</div></div>
                <div class="mini-kpi"><div class="mini-kpi-lbl">Gelecek (${activeDon})</div><div class="mini-kpi-val">${fmtTr(futP.puan, 2)} ${clsPill(futP['Genel Uygunluk Sınıfı'])}</div><div class="mini-kpi-sub">${activeMod === 'Topluluk' ? 'Bölge Ortalaması (3 Model)' : activeMod}</div></div>
                <div class="mini-kpi"><div class="mini-kpi-lbl">Net Puan Değişimi</div><div class="mini-kpi-val">${fmtDelta(dPuan, 2, 'puan')}</div><div class="mini-kpi-sub">Sınıf: ${baseP['Genel Uygunluk Sınıfı']} → ${futP['Genel Uygunluk Sınıfı']}</div></div>
            </div>
            <div class="table-wrap">
                <table class="dash-table">
                    <thead><tr><th>İklim Kriteri</th><th>Ağırlık</th><th>Geçmiş Değer</th><th>Geçmiş Sınıf</th><th>Gelecek (${activeDon})</th><th>Gelecek Sınıf</th><th>Değişim (Δ)</th></tr></thead>
                    <tbody>
                        ${climWeights.map(w => {
                            const v0 = Number(baseP[w.val_key]);
                            const v1 = Number(futP[w.val_key]);
                            const c0 = baseP[w.cls_key];
                            const pCode = CRIT_PARAM_MAP[w.kod];
                            const c1 = (activeMod === 'Topluluk' && pCode)
                                ? classifyClimateFao(faoCropKey, pCode, v1)
                                : futP[w.cls_key];
                            let dTxt = '-';
                            if (w.grup === 'T') dTxt = fmtDelta(v1 - v0, 2, '°C');
                            else if (v0 > 0) dTxt = fmtDelta(((v1 - v0) / v0) * 100, 1, '%');
                            return `
                                <tr>
                                    <td style="font-weight:700;">${w.ad}</td>
                                    <td>%${fmtTr(w.w * 100, 2)}</td>
                                    <td>${fmtCriterionVal(v0, w.unit)}</td>
                                    <td>${clsPill(c0)}</td>
                                    <td><b>${fmtCriterionVal(v1, w.unit)}</b></td>
                                    <td>${c1 ? clsPill(c1) : '-'}</td>
                                    <td>${dTxt}</td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        `;
    } catch (e) {
        body.textContent = 'Nokta projeksiyonu yüklenemedi: ' + e.message;
    }
};

function renderProjTable() {
    const donems = ['2020-2039', '2040-2059', '2060-2079', '2080-2099'];
    const sens = ['ssp245', 'ssp585'];
    const mods = ['CNRM-ESM2-1', 'EC-Earth3', 'MPI-ESM1-2-HR', 'Topluluk'];
    const buBaseObj = dashData.baseline.bugday;
    const ayBaseObj = dashData.baseline.aycicegi;
    const buBase = Number(buBaseObj.ort);
    const ayBase = Number(ayBaseObj.ort);

    let rowsHtml = `
        <tr class="row-subtotal">
            <td><b>Gözlem</b></td>
            <td>45 Aktif MGM İstasyonu</td>
            <td>2014–2024 (Geçmiş)</td>
            <td><b>${fmtTr(buBase, 2)}</b> (n(S1)=${buBaseObj.s1} / n(S2)=${buBaseObj.s2})</td>
            <td><span style="color:#64748b;">Gözlem</span></td>
            <td><b>${fmtTr(ayBase, 2)}</b> (n(S2)=${ayBaseObj.s2} / n(S3)=${ayBaseObj.s3})</td>
            <td><span style="color:#64748b;">Gözlem</span></td>
        </tr>
    `;
    sens.forEach(s => {
        mods.forEach(m => {
            donems.forEach(d => {
                if (!projShowAllRows) {
                    if (projFilter.senaryo !== 'compare' && projFilter.senaryo !== s) return;
                    if (projFilter.model !== 'compare' && projFilter.model !== m) return;
                }
                const rb = findProjRow('bugday', s, m, d);
                const ra = findProjRow('aycicegi', s, m, d);
                if (!rb || !ra) return;
                const dBu = Number(rb.ort) - buBase;
                const dAy = Number(ra.ort) - ayBase;
                const isExact = (projFilter.donem === d)
                    && (projFilter.senaryo === s || projFilter.senaryo === 'compare')
                    && (projFilter.model === m || projFilter.model === 'compare');
                const cls = isExact ? 'row-highlight' : (m === 'Topluluk' ? 'row-subtotal' : '');
                rowsHtml += `
                    <tr class="${cls}">
                        <td>${scDisplay(s)}</td>
                        <td>${m === 'Topluluk' ? 'Bölge Ortalaması (3 Model)' : m}</td>
                        <td>${d}</td>
                        <td><b>${fmtTr(rb.ort, 2)}</b> (n(S1)=${rb.s1} / n(S2)=${rb.s2})</td>
                        <td>${dBu >= 0 ? '+' : ''}${fmtTr(dBu, 2)}</td>
                        <td><b>${fmtTr(ra.ort, 2)}</b> (n(S2)=${ra.s2} / n(S3)=${ra.s3})</td>
                        <td>${dAy >= 0 ? '+' : ''}${fmtTr(dAy, 2)}</td>
                    </tr>
                `;
            });
        });
    });
    document.querySelector('#tblAllProj tbody').innerHTML = rowsHtml;
}

function renderProjDynamicSection() {
    const activeSc  = projFilter.senaryo === 'compare' ? 'ssp585' : projFilter.senaryo;
    const activeMod = projFilter.model   === 'compare' ? 'Topluluk' : projFilter.model;
    const mapMod    = (activeMod === 'Topluluk') ? 'CNRM-ESM2-1' : activeMod;
    const activeDon = projFilter.donem;

    const scTxt  = projFilter.senaryo === 'compare' ? 'SSP2-4.5 (İyimser) & SSP5-8.5 (Kötümser) Kıyaslama' : scDisplay(activeSc, true);
    const modTxt = projFilter.model === 'compare' ? '3 İklim Modeli Kıyaslama' : (activeMod === 'Topluluk' ? 'Bölge Ortalaması (3 Model)' : activeMod);
    document.getElementById('projFilterSummary').innerHTML = `Aktif Seçim: <span style="color:#1d4ed8;">${scTxt}</span> &nbsp;·&nbsp; <span style="color:#6d28d9;">${modTxt}</span> &nbsp;·&nbsp; <span style="color:#b45309;">${activeDon}</span>`;

    document.getElementById('lnkProjMapBu').href = `index.html?tab=projeksiyon&urun=bugday&senaryo=${activeSc}&model=${encodeURIComponent(mapMod)}&donem=${activeDon}`;
    document.getElementById('lnkProjMapAy').href = `index.html?tab=projeksiyon&urun=aycicegi&senaryo=${activeSc}&model=${encodeURIComponent(mapMod)}&donem=${activeDon}`;

    const buBase = dashData.baseline.bugday;
    const ayBase = dashData.baseline.aycicegi;
    const rb = findProjRow('bugday', activeSc, activeMod, activeDon);
    const ra = findProjRow('aycicegi', activeSc, activeMod, activeDon);
    const dBu = Number(rb.ort) - Number(buBase.ort);
    const dAy = Number(ra.ort) - Number(ayBase.ort);

    document.getElementById('projKpiRow').innerHTML = `
        <div class="kpi-card k-green">
            <div class="kpi-label">Buğday Puanı (${activeSc.toUpperCase()} · ${activeDon})</div>
            <div class="kpi-val">${fmtTr(rb.ort, 2)} <span style="font-size:12.5px; color:${dBu >= 0 ? '#15803d' : '#b91c1c'};">(${dBu >= 0 ? '+' : ''}${fmtTr(dBu, 2)} · Geçmiş dönemden fark)</span></div>
            <div class="kpi-note">Geçmiş Dönem (2014–2024): ${fmtTr(buBase.ort, 2)} (${modDisplay(activeMod)})</div>
        </div>
        <div class="kpi-card k-teal">
            <div class="kpi-label">Buğday Sınıf Dağılımı (n = 283)</div>
            <div class="kpi-val">n(S1)=${rb.s1} · n(S2)=${rb.s2}</div>
            <div class="kpi-note">Geçmiş Dönem: n(S1)=${buBase.s1}, n(S2)=${buBase.s2}, n(S3/N)=0</div>
        </div>
        <div class="kpi-card k-amber">
            <div class="kpi-label">Ayçiçeği Puanı (${activeSc.toUpperCase()} · ${activeDon})</div>
            <div class="kpi-val">${fmtTr(ra.ort, 2)} <span style="font-size:12.5px; color:${dAy >= 0 ? '#15803d' : '#b91c1c'};">(${dAy >= 0 ? '+' : ''}${fmtTr(dAy, 2)} · Geçmiş dönemden fark)</span></div>
            <div class="kpi-note">Geçmiş Dönem (2014–2024): ${fmtTr(ayBase.ort, 2)} (${modDisplay(activeMod)})</div>
        </div>
        <div class="kpi-card k-red">
            <div class="kpi-label">Ayçiçeği Sınıf Dağılımı (n = 283)</div>
            <div class="kpi-val">n(S2)=${ra.s2} · n(S3)=${ra.s3}</div>
            <div class="kpi-note">Geçmiş Dönem: n(S2)=${ayBase.s2}, n(S3)=${ayBase.s3}, n(S1)=0</div>
        </div>
    `;

    document.getElementById('titleC5Models').textContent = `Seçili Dönemde (${activeDon}) İklim Modelleri Kıyaslaması`;
    const subM = document.getElementById('subC5Models');
    if (subM) subM.textContent = `Geçmiş döneme (2014–2024, kesikli çizgi) kıyasla CNRM-ESM2-1, EC-Earth3, MPI-ESM1-2-HR ve Bölge Ortalaması puanları (${activeDon})`;

    const mLabels = [['Geçmiş Dönem', '(2014–2024)'], 'CNRM-ESM2-1', 'EC-Earth3', 'MPI-ESM1-2-HR', 'Bölge Ortalaması'];
    const barVal = (crop, sen, idx) => {
        if (idx === 0) return Number(dashData.baseline[crop].ort);
        const mdl = (idx === 4) ? 'Topluluk' : mLabels[idx];
        const r = findProjRow(crop, sen, mdl, activeDon);
        return r ? Number(r.ort) : 0;
    };
    const ds5B = projFilter.senaryo === 'compare'
        ? [
            { label: 'Buğday SSP2-4.5 (İyimser)',   crop: 'bugday',   data: mLabels.map((_, i) => barVal('bugday', 'ssp245', i)),   backgroundColor: '#4ade80' },
            { label: 'Buğday SSP5-8.5 (Kötümser)',  crop: 'bugday',   data: mLabels.map((_, i) => barVal('bugday', 'ssp585', i)),   backgroundColor: '#15803d' },
            { label: 'Ayçiçeği SSP2-4.5 (İyimser)', crop: 'aycicegi', data: mLabels.map((_, i) => barVal('aycicegi', 'ssp245', i)), backgroundColor: '#fbbf24' },
            { label: 'Ayçiçeği SSP5-8.5 (Kötümser)',crop: 'aycicegi', data: mLabels.map((_, i) => barVal('aycicegi', 'ssp585', i)), backgroundColor: '#b91c1c' }
        ]
        : [
            { label: `Buğday (${activeSc.toUpperCase()})`,   crop: 'bugday',   data: mLabels.map((_, i) => barVal('bugday', activeSc, i)),   backgroundColor: '#1a9641' },
            { label: `Ayçiçeği (${activeSc.toUpperCase()})`, crop: 'aycicegi', data: mLabels.map((_, i) => barVal('aycicegi', activeSc, i)), backgroundColor: '#f59e0b' }
        ];
    makeChart('c5_models', 'c5_models', {
        type: 'bar',
        data: { labels: mLabels, datasets: ds5B },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { min: 50, max: 86, title: { display: true, text: 'Ortalama Puan' } } },
            plugins: {
                refLines: [
                    { value: Number(buBase.ort), color: '#15803d', label: 'Geçmiş B: ' + fmtTr(buBase.ort, 2) },
                    { value: Number(ayBase.ort), color: '#d97706', label: 'Geçmiş A: ' + fmtTr(ayBase.ort, 2) }
                ],
                tooltip: {
                    callbacks: {
                        label: ctx => {
                            const v = Number(ctx.parsed.y);
                            const crop = ctx.dataset.crop || 'bugday';
                            const refV = Number(dashData.baseline[crop].ort);
                            if (ctx.dataIndex === 0) {
                                return `${crop === 'bugday' ? 'Buğday' : 'Ayçiçeği'} Geçmiş Dönem (2014–2024): ${fmtTr(v, 2)} p`;
                            }
                            const diff = v - refV;
                            return `${ctx.dataset.label}: ${fmtTr(v, 2)} p (Geçmiş ${fmtTr(refV, 2)} → ${diff >= 0 ? '+' : ''}${fmtTr(diff, 2)} p)`;
                        }
                    }
                }
            }
        },
        plugins: [refLinesPlugin]
    });

    renderProjPhenChart();
    renderDynProvincialChart();
    renderDynSeasonalChart();
    renderProjCritSeries();
    renderDynTransitionTable();
    renderProjPointKarne();
    renderProjTable();
}

function renderTabProjeksiyon() {
    renderProjStaticOverview();
    renderProjDynamicSection();
}

// =============================================================================
// SEKME 6: YÖNTEM, TAKVİM, LİMİTLER, DİNAMİK HESAP KARNESİ & SÖZLÜK
// =============================================================================
window.setLimitCrop = function (crop) {
    limitCrop = crop;
    document.getElementById('btnLimBu').classList.toggle('active', crop === 'BUGDAY');
    document.getElementById('btnLimAy').classList.toggle('active', crop === 'AYCICEGI');
    renderFaoLimitsTable();
};

function renderFaoLimitsTable() {
    const isBu = limitCrop === 'BUGDAY';
    document.getElementById('titleC6Limits').textContent = `15 Kriterin FAO Arazi Uygunluk Sınıf Aralıkları — ${isBu ? 'Ekmeklik Buğday' : 'Yağlık Ayçiçeği'}`;
    const rows = dashData.fao_limits_table[limitCrop] || [];
    document.querySelector('#tblFaoLimits tbody').innerHTML = rows.map(r => `
        <tr>
            <td style="font-weight:700;">${r.ad}</td>
            <td style="background:#f0fdf4;">${r.S1}</td>
            <td>${r.S2}</td>
            <td>${r.S3}</td>
            <td style="background:#fef2f2;">${r.N1}</td>
            <td>${r.N2}</td>
        </tr>
    `).join('');
}

window.renderCalcPointKarne = async function () {
    const sel = document.getElementById('selCalcPoint');
    const tbody = document.querySelector('#tblSampleT06 tbody');
    const kpiBox = document.getElementById('calcPointKpis');
    if (!sel || !tbody) return;

    try {
        const [topGj, buGj, ayGj] = await Promise.all([
            loadStaticJson('data/harita_toprak.json'),
            loadStaticJson('data/harita_bugday.json'),
            loadStaticJson('data/harita_aycicegi.json')
        ]);
        const features = (topGj.features || []).slice().sort((a, b) =>
            String(a.properties.kod).localeCompare(String(b.properties.kod), 'tr', { numeric: true })
        );
        if (!sel.options.length) {
            sel.innerHTML = features.map(f => {
                const p = f.properties;
                return `<option value="${p.id}">${p.kod} — ${regionFromKod(p.kod)} (id=${p.id})</option>`;
            }).join('');
            const t06 = features.find(x => String(x.properties.id) === '205' || x.properties.kod === 'T06');
            if (t06) sel.value = String(t06.properties.id);
        }

        const pid = String(sel.value);
        const tf = features.find(x => String(x.properties.id) === pid) || features[0];
        const tp = tf.properties;
        const bp = (buGj.features.find(x => String(x.properties.id) === pid) || {}).properties || {};
        const ap = (ayGj.features.find(x => String(x.properties.id) === pid) || {}).properties || {};

        renderMiniMap({
            id: 'mapKarneCalc',
            features,
            selectedId: tp.id,
            accentColor: '#0d9488',
            getId: x => x.properties.id,
            getLabel: x => `${x.properties.kod} (${regionFromKod(x.properties.kod)})`,
            getDotColor: () => '#14b8a6',
            onSelect: (fid) => { sel.value = fid; renderCalcPointKarne(); }
        });

        const weights = dashData.ahp_weights_exact || [];
        const groups = [
            { title: 'Ara Toplam: İklim Grubu (8 Kriter)', codes: ['T', 'P'] },
            { title: 'Ara Toplam: Toprak Grubu (5 Kriter)', codes: ['S'] },
            { title: 'Ara Toplam: Topografya Grubu (2 Kriter)', codes: ['G'] }
        ];

        let html = '';
        let totW = 0, totBu = 0, totAy = 0;

        groups.forEach(g => {
            const subItems = weights.filter(w => g.codes.includes(w.grup));
            let sW = 0, sBu = 0, sAy = 0;
            subItems.forEach(w => {
                const buCls = bp[w.cls_key] || 'N2';
                const ayCls = ap[w.cls_key] || 'N2';
                const buPt = faoScore(buCls);
                const ayPt = faoScore(ayCls);
                const buKatki = w.w * buPt;
                const ayKatki = w.w * ayPt;
                sW += w.w; sBu += buKatki; sAy += ayKatki;
                html += `
                    <tr>
                        <td>${w.ad}</td>
                        <td>${fmtTr(w.w, 4)}</td>
                        <td>${fmtCriterionVal(bp[w.val_key], w.unit)}</td>
                        <td>${clsPill(buCls)} (${buPt})</td>
                        <td><b>${fmtTr(buKatki, 2)}</b></td>
                        <td>${fmtCriterionVal(ap[w.val_key], w.unit)}</td>
                        <td>${clsPill(ayCls)} (${ayPt})</td>
                        <td><b>${fmtTr(ayKatki, 2)}</b></td>
                    </tr>
                `;
            });
            totW += sW; totBu += sBu; totAy += sAy;
            html += `
                <tr class="row-subtotal">
                    <td>${g.title}</td>
                    <td>${fmtTr(sW, 4)}</td>
                    <td>—</td><td>—</td><td>${fmtTr(sBu, 2)}</td>
                    <td>—</td><td>—</td><td>${fmtTr(sAy, 2)}</td>
                </tr>
            `;
        });

        const buFinal = Number(bp.puan || totBu);
        const ayFinal = Number(ap.puan || totAy);
        const buClsF = bp['Genel Uygunluk Sınıfı'] || clsFromScore(buFinal);
        const ayClsF = ap['Genel Uygunluk Sınıfı'] || clsFromScore(ayFinal);

        html += `
            <tr class="row-total">
                <td>GENEL TOPLAM (Nihai Uygunluk Puanı)</td>
                <td>${fmtTr(totW, 4)}</td>
                <td>—</td><td>${clsPill(buClsF)}</td><td>${fmtTr(buFinal, 2)}</td>
                <td>—</td><td>${clsPill(ayClsF)}</td><td>${fmtTr(ayFinal, 2)}</td>
            </tr>
        `;
        tbody.innerHTML = html;

        document.getElementById('calcPointTitle').textContent =
            `Dinamik Nokta Adım Adım Hesap Karnesi — ${tp.kod} (${regionFromKod(tp.kod)}, id = ${tp.id})`;
        kpiBox.innerHTML = `
            <div class="mini-kpi"><div class="mini-kpi-lbl">Seçili Nokta</div><div class="mini-kpi-val">${tp.kod} (id=${tp.id})</div><div class="mini-kpi-sub">${regionFromKod(tp.kod)}</div></div>
            <div class="mini-kpi"><div class="mini-kpi-lbl">Ekmeklik Buğday Puanı</div><div class="mini-kpi-val">${fmtTr(buFinal, 2)} ${clsPill(buClsF)}</div><div class="mini-kpi-sub">15 kriter ağırlıklı toplamı</div></div>
            <div class="mini-kpi"><div class="mini-kpi-lbl">Yağlık Ayçiçeği Puanı</div><div class="mini-kpi-val">${fmtTr(ayFinal, 2)} ${clsPill(ayClsF)}</div><div class="mini-kpi-sub">15 kriter ağırlıklı toplamı</div></div>
        `;
    } catch (e) {
        tbody.innerHTML = `<tr><td colspan="8">Hesap karnesi yüklenemedi: ${e.message}</td></tr>`;
    }
};

window.filterGlossary = function () {
    const q = (document.getElementById('glossarySearch').value || '').toLocaleLowerCase('tr-TR').trim();
    document.querySelectorAll('#tblGlossary tbody tr').forEach(tr => {
        tr.style.display = (!q || tr.textContent.toLocaleLowerCase('tr-TR').includes(q)) ? '' : 'none';
    });
};

function renderTabYontem() {
    document.querySelector('#tblPhenCalendar tbody').innerHTML = (dashData.phenology_calendar || []).map(r => `
        <tr>
            <td style="font-weight:700;">${r.urun}</td>
            <td><b>${r.kod}</b></td>
            <td>${r.evre}</td>
            <td><b>${r.tarih}</b></td>
            <td>${r.sure} gün</td>
            <td>${r.sezon}</td>
            <td>${r.degisken}</td>
        </tr>
    `).join('');

    renderFaoLimitsTable();
    renderCalcPointKarne();

    document.querySelector('#tblGlossary tbody').innerHTML = dashData.glossary.map(g => `
        <tr><td style="font-weight:700;">${g.terim}</td><td>${g.aciklama}</td></tr>
    `).join('');
}

async function initDashboard() {
    try {
        const res = await fetch('data/dashboard_data.json?v=23', { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        dashData = await res.json();
        renderTabContent('ozet');
    } catch (err) {
        console.error('Dashboard yükleme hatası:', err);
        alert('Dashboard verisi yüklenemedi: ' + err.message);
    }
}

initDashboard();
