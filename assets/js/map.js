// =============================================================================
// HARİTA MODÜLÜ - assets/js/map.js
// =============================================================================

const map = L.map('map', { measureControl: false }).setView([41.0, 27.5], 9);

// Temel katmanlar
const googleSat     = L.tileLayer('https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', { maxZoom: 20, subdomains: ['mt0','mt1','mt2','mt3'] }).addTo(map);
const googleHybrid  = L.tileLayer('https://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}', { maxZoom: 20, subdomains: ['mt0','mt1','mt2','mt3'] });
const googleStreets = L.tileLayer('https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', { maxZoom: 20, subdomains: ['mt0','mt1','mt2','mt3'] });
const openTopoMap   = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 17 });
const esriTerrain   = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Terrain_Base/MapServer/tile/{z}/{y}/{x}', { maxZoom: 13 });
const esriLight     = L.layerGroup([
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', { maxZoom: 16 }),
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', { maxZoom: 16 })
]);
const blankWhite    = L.layerGroup();

// Veri katmanları
const layerMatrisPtAycicek  = L.layerGroup().addTo(map);
const layerMatrisPolyAycicek= L.layerGroup().addTo(map);
const layerMatrisPtBugday   = L.layerGroup();
const layerMatrisPolyBugday = L.layerGroup();
const layerProjPt = L.layerGroup();
const layerProjPoly = L.layerGroup();
const layerVerimAycicek = L.layerGroup();
const layerVerimBugday = L.layerGroup();
const layerIstasyon         = L.layerGroup();
const layerIklimPuan        = L.layerGroup();
const layerIklimPoly        = L.layerGroup();
const layerToprak           = L.layerGroup();

// Katman kontrolü
const baseLayers = {
    "Uydu": googleSat, 
    "Hibrit": googleHybrid,
    "Sokak": googleStreets, 
    "Topografya": openTopoMap, 
    "Kabartma": esriTerrain,
    "Sade Açık (Minimal)": esriLight,
    "Düz Beyaz": blankWhite
};
const groupedOverlays = {
    "Ayçiçeği Karşılaştırma": {
        "Matris (Alan)": layerMatrisPolyAycicek, "Matris (Nokta)": layerMatrisPtAycicek, "Verim (Nokta)": layerVerimAycicek
    },
    "Buğday Karşılaştırma": {
        "Matris (Alan)": layerMatrisPolyBugday, "Matris (Nokta)": layerMatrisPtBugday, "Verim (Nokta)": layerVerimBugday
    },
    "Gelecek İklim Projeksiyonları": {
        "Projeksiyon (Alan)": layerProjPoly, "Projeksiyon (Nokta)": layerProjPt
    },
    "Veri Setleri": {
        "İstasyonlar": layerIstasyon
    },
    "İklim Analizi": {
        "Enterpolasyon (Alan)": layerIklimPoly, "İstasyon Değerleri": layerIklimPuan
    }
};
L.control.groupedLayers(baseLayers, groupedOverlays, { collapsed: false }).addTo(map);

// Ölçüm kontrolü
const measureControl = new L.Control.Measure({
    position: 'topleft',
    primaryLengthUnit: 'meters',   secondaryLengthUnit: 'kilometers',
    primaryAreaUnit: 'sqmeters',   secondaryAreaUnit: 'hectares',
    activeColor: '#e74c3c',        completedColor: '#c0392b',
    localization: 'tr',            decPoint: ',', thousandsSep: '.'
});
measureControl.addTo(map);

// Opaklık kontrol paneli
const opacityControl = L.control({ position: 'topright' });
opacityControl.onAdd = function () {
    const div = L.DomUtil.create('div', 'opacity-control-panel');
    L.DomEvent.disableClickPropagation(div);
    div.innerHTML = `
        <h4>Katman Opaklık Ayarları</h4>
        <div class="op-item">
            <label>Ayçiçeği (Matris):</label>
            <input type="range" min="0" max="1" step="0.1" value="0.6"
                   oninput="changeOp(this.value, layerMatrisPolyAycicek)">
        </div>
        <div class="op-item">
            <label>Buğday (Matris):</label>
            <input type="range" min="0" max="1" step="0.1" value="0.6"
                   oninput="changeOp(this.value, layerMatrisPolyBugday)">
        </div>
        <div class="op-item">
            <label>Projeksiyon (Alan):</label>
            <input type="range" min="0" max="1" step="0.1" value="0.6"
                   oninput="changeOp(this.value, layerProjPoly)">
        </div>
        <div class="op-item">
            <label>İklim Analizi:</label>
            <input type="range" min="0" max="1" step="0.1" value="0.6"
                   oninput="changeOp(this.value, layerIklimPoly)">
        </div>`;
    return div;
};
opacityControl.addTo(map);

// Yardımcı Fonksiyonlar
window.changeOp = function(val, layer) {
    const numVal = parseFloat(val);
    const applyStyle = (l) => {
        if (l.setStyle) l.setStyle({ fillOpacity: numVal, opacity: numVal });
        if (l.eachLayer) l.eachLayer(applyStyle);
    };
    applyStyle(layer);
};

window.aktifKatmanlariAyarla = function(acikOlacaklar) {
    const tumKatmanlar = [
        layerMatrisPtAycicek, layerMatrisPolyAycicek,
        layerMatrisPtBugday,  layerMatrisPolyBugday,
        layerProjPt, layerProjPoly,
        layerVerimAycicek, layerVerimBugday,
        layerIstasyon, layerIklimPoly, layerIklimPuan, layerToprak
    ];
    tumKatmanlar.forEach(k => { if (map.hasLayer(k)) map.removeLayer(k); });
    acikOlacaklar.forEach(k => { if (!map.hasLayer(k)) map.addLayer(k); });
};

window.zoomToParcel = function(lat, lng) {
    if (lat && lng) map.setView([lat, lng], 15);
};
