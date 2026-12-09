function changeThematicProjeksiyon() {
    loadProjectionMap();
}

function loadProjectionMap() {
    const urun = document.getElementById('projUrunSelect').value;
    const senaryo = document.getElementById('projSenaryoSelect').value;
    const model = document.getElementById('projModelSelect').value;
    const donem = document.getElementById('projDonemSelect').value;

    const tablo = (urun === 'aycicegi') 
        ? 'projeksiyon_uygunluk_birlesik_aycicegi_matris_puan'
        : 'projeksiyon_uygunluk_birlesik_bugday_matris_puan';

    haritaGetirProjeksiyon(tablo, layerProjPt, layerProjPoly, senaryo, model, donem);
    aktifKatmanlariAyarla([layerProjPoly, layerProjPt]);
}

const THEMATIC_OPTIONS = [
    "puan",
    "Sıcaklık (Büyüme) Sınıfı",
    "Sıcaklık (Vejetatif) Sınıfı",
    "Sıcaklık (Olgunlaşma) Sınıfı",
    "Sıcaklık (Çiçeklenme) Sınıfı",
    "Yağış (Büyüme) Sınıfı",
    "Yağış (Çiçeklenme) Sınıfı",
    "Yağış (Olgunlaşma) Sınıfı",
    "Yağış (Vejetatif) Sınıfı",
    "Eğim Sınıfı",
    "Bakı Sınıfı",
    "Tuzluluk (EC) Sınıfı",
    "Organik Madde Sınıfı",
    "Toprak Tekstür Sınıfı",
    "Toprak Derinliği Sınıfı",
    "Toprak pH Sınıfı"
];

function haritaGetirProjeksiyon(tablo, targetLayer, polyLayer, senaryo, model, donem) {
    targetLayer.clearLayers();
    if(polyLayer) polyLayer.clearLayers();

    let thematicDropdown = document.getElementById('thematicSelect_projeksiyon');
    let thematicProp = 'puan';
    if (thematicDropdown && thematicDropdown.selectedIndex >= 0) {
        thematicProp = THEMATIC_OPTIONS[thematicDropdown.selectedIndex] || 'puan';
    }

    const normKey = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    const getPropByNormKey = (props, expectedKey) => {
        const target = normKey(expectedKey);
        for (let k in props) {
            if (normKey(k) === target) return props[k];
        }
        return undefined;
    };

    function getFeatureColor(f) {
        if (thematicProp === 'puan') {
            let genelSinif = getPropByNormKey(f.properties, 'Genel Uygunluk Sınıfı') || '-';
            if(genelSinif && typeof genelSinif === 'string') genelSinif = genelSinif.trim();
            return getColorByClass(genelSinif);
        } else {
            let val = getPropByNormKey(f.properties, thematicProp) || '-';
            if(val && typeof val === 'string') val = val.trim();
            return getColorByClass(val);
        }
    }

    // Show loader
    const loader = document.getElementById('loader');
    if(loader) loader.style.display = 'flex';

    fetch(`api/api.php?tur=harita_projeksiyon&tablo=${tablo}&senaryo=${senaryo}&model=${model}&gelecek_donem=${donem}`)
    .then(res => res.json())
    .then(data => {
        if(loader) loader.style.display = 'none';

        if (!data || data.error) {
            console.error('Harita veri hatası:', data?.error);
            alert("Veri alınırken hata oluştu: " + data?.error);
            return;
        }
        
        window.currentActiveGeoJSON = data;
        window.currentActiveTablo = tablo;

        L.geoJSON(data, {
            pointToLayer(f, latlng) {
                return L.circleMarker(latlng, { radius: 4, fillColor: getFeatureColor(f), color: "#fff", weight: 1, fillOpacity: 1 });
            },
            onEachFeature(f, layer) {
                let props = f.properties;
                let popupHtml = `<div class="popup-container">`;
                
                if (thematicProp === 'puan') {
                    let genelSinif = getPropByNormKey(props, 'Genel Uygunluk Sınıfı') || '-';
                    if(genelSinif && typeof genelSinif === 'string') genelSinif = genelSinif.trim();
                    let classBadge = getColorByClass(genelSinif);
                    
                    let formatNum = (val) => (!isNaN(parseFloat(val)) && isFinite(val) && val.toString().includes('.')) ? parseFloat(val).toFixed(2) : val;

                    popupHtml += `<h4 style="margin-top:0; border-bottom:1px solid #ddd; padding-bottom:5px;">Nihai Uygunluk: 
                                <span style="background:${classBadge}; color:#fff; padding:3px 8px; border-radius:12px; font-size:12px;">${genelSinif}</span>
                              </h4>`;
                    
                    popupHtml += `<div style="font-size:24px; font-weight:bold; text-align:center; color:${classBadge}; margin:10px 0;">${formatNum(props.puan)} Puan</div>`;
                    
                    // Senaryo / Model Info
                    popupHtml += `<div style="background:#f8f9fa; padding:8px; border-radius:4px; margin-bottom:10px; font-size:11px; color:#555;">`;
                    popupHtml += `<div><b>Senaryo:</b> ${props.senaryo} | <b>Model:</b> ${props.model}</div>`;
                    popupHtml += `<div><b>Dönem:</b> ${props.gelecek_donem} | <b>Grid:</b> ${props.grid_id ?? '-'}</div>`;
                    popupHtml += `<div><b>Yöntem:</b> Delta Change (Ref: 1995–2014, 31g Yağış)</div>`;
                    popupHtml += `</div>`;

                    popupHtml += `<table style="width:100%; border-collapse: collapse; font-size:11px;">
                                    <tr style="background-color:#f2f2f2;">
                                        <th style="padding:4px; text-align:left; border:1px solid #ddd;">Kriter</th>
                                        <th style="padding:4px; text-align:left; border:1px solid #ddd;">Değer</th>
                                        <th style="padding:4px; text-align:left; border:1px solid #ddd;">Sınıf</th>
                                    </tr>`;
                    
                    const CRITERIA_LIST = [
                        "Sıcaklık (Büyüme)", "Sıcaklık (Vejetatif)", "Sıcaklık (Olgunlaşma)", "Sıcaklık (Çiçeklenme)",
                        "Yağış (Büyüme)", "Yağış (Çiçeklenme)", "Yağış (Olgunlaşma)", "Yağış (Vejetatif)",
                        "Eğim", "Bakı", "Tuzluluk (EC)", "Organik Madde", "Toprak Tekstür", "Toprak Derinliği", "Toprak pH"
                    ];

                    for (let crit of CRITERIA_LIST) {
                        let sinifStr = getPropByNormKey(props, crit + ' Sınıfı');
                        let valStrRaw = getPropByNormKey(props, crit + ' Değeri');
                        
                        if (sinifStr !== undefined) {
                            let valStr = valStrRaw !== undefined ? formatNum(valStrRaw) : '-';
                            let cColor = getColorByClass(sinifStr);
                            
                            popupHtml += `<tr>
                                            <td style="padding:4px; border:1px solid #ddd;">${crit}</td>
                                            <td style="padding:4px; border:1px solid #ddd;">${valStr}</td>
                                            <td style="padding:4px; border:1px solid #ddd;"><span style="background:${cColor}; color:#fff; padding:2px 6px; border-radius:3px; font-size:10px;">${sinifStr}</span></td>
                                          </tr>`;
                        }
                    }
                    popupHtml += `</table>`;
                } else {
                    let formatNum = (val) => (!isNaN(parseFloat(val)) && isFinite(val) && val.toString().includes('.')) ? parseFloat(val).toFixed(2) : val;
                    let valKey = thematicProp.replace('Sınıfı', 'Değeri');
                    let val = getPropByNormKey(props, valKey);
                    if (val === undefined) val = '-';
                    else val = formatNum(val);
                    
                    let sinif = getPropByNormKey(props, thematicProp) || '-';
                    let badgeColor = getColorByClass(sinif);
                    
                    popupHtml += `<h4 style="margin-top:0; color:#2c3e50;">📌 ${thematicProp.replace(' Sınıfı', '')}</h4>`;
                    popupHtml += `<div style="font-size:16px; margin:5px 0;">Değer: <b>${val}</b></div>`;
                    popupHtml += `<div>Sınıf: <span style="background:${badgeColor}; color:#fff; padding:2px 6px; border-radius:10px; font-size:11px;">${sinif}</span></div>`;
                }

                popupHtml += `</div>`;
                layer.bindPopup(popupHtml, { maxWidth: 350 });
                layer.addTo(targetLayer);
            }
        });

        updateLegend(thematicProp);
        
        // Heatmap/Isoband Logic for projection...
        if (polyLayer && data.features.length > 0 && typeof enterpolasyonYap === 'function') {
            enterpolasyonYap(data, polyLayer, null, thematicProp);
        }
    }).catch(e => {
        if(loader) loader.style.display = 'none';
        console.error('API Fetch Hatası:', e);
    });
}
