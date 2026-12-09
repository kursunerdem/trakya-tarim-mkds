// =============================================================================
// VERİM DOĞRULAMA (VALIDASYON) MODÜLÜ - assets/js/verim_dogrulama.js
// =============================================================================

let verimDogrulamaCache = null;

function getVerimDirectionColor(sapmaYonu) {
    if (sapmaYonu === 'Tam Uyum') return '#1a9641';
    if (sapmaYonu === 'Gerçek Yukarıda (G > M)') return '#2980b9';
    return '#d7191c';
}

function updateVerimLegend(data) {
    if (typeof currentLegend !== 'undefined' && currentLegend) {
        map.removeControl(currentLegend);
    }
    const counts = {
        'Tam Uyum': data.tam_uyum_n || 0,
        'Gerçek Yukarıda (G > M)': data.gercek_yukari_n || 0,
        'Gerçek Aşağıda (G < M)': data.gercek_asagi_n || 0
    };

    currentLegend = L.control({ position: 'topright' });
    currentLegend.onAdd = function () {
        const div = L.DomUtil.create('div', 'info legend');
        div.style.backgroundColor = 'white';
        div.style.padding = '10px';
        div.style.borderRadius = '5px';
        div.style.boxShadow = '0 0 15px rgba(0,0,0,0.2)';
        div.style.lineHeight = '22px';
        div.style.color = '#333';
        div.style.fontSize = '12px';

        const urunAd = data.urun === 'aycicegi' ? 'Ayçiçeği' : 'Buğday';
        let html = `<strong>Verim Doğrulama (${urunAd}, n=${data.n})</strong><br>`;
        html += `<i style="background:#1a9641; width:14px; height:14px; float:left; margin:4px 8px 0 0; border-radius:50%;"></i> Tam Uyum (${counts['Tam Uyum']})<br>`;
        html += `<i style="background:#2980b9; width:14px; height:14px; float:left; margin:4px 8px 0 0; border-radius:50%;"></i> Gerçek Yukarıda G &gt; M (${counts['Gerçek Yukarıda (G > M)']})<br>`;
        html += `<i style="background:#d7191c; width:14px; height:14px; float:left; margin:4px 8px 0 0; border-radius:50%;"></i> Gerçek Aşağıda G &lt; M (${counts['Gerçek Aşağıda (G < M)']})<br>`;
        html += `<div style="margin-top:4px; font-size:11px; color:#555; border-top:1px solid #eee; padding-top:4px;">OA: <b>%${Number(data.oa_pct).toFixed(1)}</b> (${data.oa_yorum})</div>`;
        div.innerHTML = html;
        return div;
    };
    currentLegend.addTo(map);
}

function renderVerimKpiAndMatrix(data) {
    const kpiEl = document.getElementById('verimKpiBox');
    const matEl = document.getElementById('verimMatrixBox');
    const kisitEl = document.getElementById('verimKisitOzetBox');

    if (kpiEl) {
        kpiEl.innerHTML = `
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:6px;">
                <div style="background:#eef6ff; border:1px solid #cfe2ff; border-radius:6px; padding:7px;">
                    <div style="font-size:10px; color:#555;">Aktif Nokta / Yedek 5-NN</div>
                    <div style="font-size:14px; font-weight:700; color:#1f4e79;">n = ${data.n} <span style="font-size:11px; font-weight:400;">(${data.fallback_n} 5-NN)</span></div>
                </div>
                <div style="background:#eafaf1; border:1px solid #c3e6cb; border-radius:6px; padding:7px;">
                    <div style="font-size:10px; color:#555;">Genel Doğruluk (OA)</div>
                    <div style="font-size:14px; font-weight:700; color:#1a7f37;">%${Number(data.oa_pct).toFixed(1)} <span style="font-size:10px; font-weight:600;">(${data.tam_uyum_n}/${data.n} · ${data.oa_yorum})</span></div>
                </div>
                <div style="background:#fff8e6; border:1px solid #ffe0a3; border-radius:6px; padding:7px;">
                    <div style="font-size:10px; color:#555;">Komşu Sınıf Uyumu (±1)</div>
                    <div style="font-size:14px; font-weight:700; color:#b76e00;">%${Number(data.komsu_pct).toFixed(1)} <span style="font-size:11px; font-weight:400;">(${data.komsu_uyum_n}/${data.n})</span></div>
                </div>
                <div style="background:#f8f9fa; border:1px solid #dee2e6; border-radius:6px; padding:7px;">
                    <div style="font-size:10px; color:#555;">Pearson r / Ort. Verim</div>
                    <div style="font-size:13px; font-weight:700; color:#2c3e50;">r = ${Number(data.pearson_r).toFixed(4)} <span style="font-size:10px; font-weight:400;">(${Number(data.ort_gozlem_verim).toFixed(1)} kg/da)</span></div>
                </div>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:5px; margin-bottom:10px; font-size:10.5px; text-align:center;">
                <div style="background:#eafaf1; border:1px solid #b7e4c7; border-radius:5px; padding:5px;">
                    <div style="color:#1a7f37; font-weight:700;">Tam Uyum</div>
                    <div><b>${data.tam_uyum_n}</b> nokta (%${Number(data.oa_pct).toFixed(1)})</div>
                </div>
                <div style="background:#e8f4fd; border:1px solid #b6d8f2; border-radius:5px; padding:5px;" title="Gerçek verim sınıfı model sınıfından yüksek (Model muhafazakar)">
                    <div style="color:#1f6fa8; font-weight:700;">Yukarıda (G &gt; M)</div>
                    <div><b>${data.gercek_yukari_n}</b> nokta (%${Number(data.gercek_yukari_pct).toFixed(1)})</div>
                </div>
                <div style="background:#fdecec; border:1px solid #f5c2c7; border-radius:5px; padding:5px;" title="Gerçek verim sınıfı model sınıfından düşük (Model iyimser)">
                    <div style="color:#b02a37; font-weight:700;">Aşağıda (G &lt; M)</div>
                    <div><b>${data.gercek_asagi_n}</b> nokta (%${Number(data.gercek_asagi_pct).toFixed(1)})</div>
                </div>
            </div>
        `;
    }

    if (matEl && data.matrix) {
        const cls = data.matrix.classes || ['S1', 'S2', 'S3', 'N'];
        const counts = data.matrix.counts || {};
        const rTot = data.matrix.row_totals || {};
        const cTot = data.matrix.col_totals || {};
        const rPct = data.matrix.row_match_pct || {};

        let html = `<div style="font-size:11px; font-weight:700; margin-bottom:4px; color:#2c3e50;">4×4 Hata Matrisi (Model \\ Gözlem)</div>`;
        html += `<table style="width:100%; border-collapse:collapse; font-size:11px; text-align:center; background:#fff;">`;
        html += `<thead><tr style="background:#2c3e50; color:#fff;">`;
        html += `<th style="padding:4px; border:1px solid #bdc3c7;">M \\ G</th>`;
        cls.forEach(c => { html += `<th style="padding:4px; border:1px solid #bdc3c7;">${c}</th>`; });
        html += `<th style="padding:4px; border:1px solid #bdc3c7;">Top.</th>`;
        html += `<th style="padding:4px; border:1px solid #bdc3c7;">Örtüşme</th>`;
        html += `</tr></thead><tbody>`;

        cls.forEach((rc, ri) => {
            html += `<tr><td style="padding:4px; border:1px solid #ddd; font-weight:700; background:#f8f9fa;">${rc}</td>`;
            cls.forEach((cc, ci) => {
                const v = (counts[rc] && counts[rc][cc] !== undefined) ? counts[rc][cc] : 0;
                const bg = (ri === ci && v > 0) ? '#d4edda' : ((ri > ci && v > 0) ? '#e8f4fd' : ((ri < ci && v > 0) ? '#fdecec' : '#fff'));
                const fw = (ri === ci) ? '700' : '400';
                html += `<td style="padding:4px; border:1px solid #ddd; background:${bg}; font-weight:${fw};">${v}</td>`;
            });
            const pctStr = (rPct[rc] !== null && rPct[rc] !== undefined) ? `%${Number(rPct[rc]).toFixed(1)}` : '—';
            html += `<td style="padding:4px; border:1px solid #ddd; font-weight:600; background:#f8f9fa;">${rTot[rc] ?? 0}</td>`;
            html += `<td style="padding:4px; border:1px solid #ddd; font-weight:600;">${pctStr}</td></tr>`;
        });

        html += `<tr style="background:#eef2f5; font-weight:700;"><td style="padding:4px; border:1px solid #ddd;">Top.</td>`;
        cls.forEach(cc => { html += `<td style="padding:4px; border:1px solid #ddd;">${cTot[cc] ?? 0}</td>`; });
        html += `<td style="padding:4px; border:1px solid #ddd;">${data.n}</td>`;
        html += `<td style="padding:4px; border:1px solid #ddd; color:#1a7f37;">%${Number(data.oa_pct).toFixed(1)}</td></tr>`;
        html += `</tbody></table>`;
        matEl.innerHTML = html;
    }

    if (kisitEl) {
        const ko = (data.kisit_ozeti || []).slice(0, 4);
        if (ko.length === 0) {
            kisitEl.innerHTML = '';
        } else {
            let kh = `<div style="font-size:11px; font-weight:700; margin-bottom:4px; color:#1f4e79;">Modeli Aşağı Çeken Baskın Kriterler (G &gt; M vs Tam Uyum)</div>`;
            kh += `<table style="width:100%; border-collapse:collapse; font-size:10.5px; background:#fff;">`;
            kh += `<thead><tr style="background:#e8f4fd; color:#1f4e79;"><th style="padding:3px 5px; border:1px solid #cfe2ff; text-align:left;">Kriter</th><th style="padding:3px 5px; border:1px solid #cfe2ff;">G &gt; M Ceza</th><th style="padding:3px 5px; border:1px solid #cfe2ff;">Tam Uyum Ceza</th><th style="padding:3px 5px; border:1px solid #cfe2ff;">Ekstra Fark</th></tr></thead><tbody>`;
            ko.forEach(row => {
                const farkRenk = row.fark > 0.5 ? '#c0392b' : '#555';
                const farkSign = row.fark > 0 ? '+' : '';
                kh += `<tr>
                    <td style="padding:3px 5px; border:1px solid #e0e6ed; font-weight:700;">${row.kriter}</td>
                    <td style="padding:3px 5px; border:1px solid #e0e6ed; text-align:center; color:#1f6fa8;">-${Number(row.yukari_ort_ceza).toFixed(2)}p</td>
                    <td style="padding:3px 5px; border:1px solid #e0e6ed; text-align:center;">-${Number(row.tam_ort_ceza).toFixed(2)}p</td>
                    <td style="padding:3px 5px; border:1px solid #e0e6ed; text-align:center; font-weight:700; color:${farkRenk};">${farkSign}${Number(row.fark).toFixed(2)}p</td>
                </tr>`;
            });
            kh += `</tbody></table>`;
            kisitEl.innerHTML = kh;
        }
    }
}

function renderVerimTable(data) {
    const tbody = document.getElementById('verimDogrulamaBody');
    if (!tbody) return;
    tbody.innerHTML = '';

    const feats = (data.geojson && data.geojson.features) ? data.geojson.features : [];
    if (feats.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align:center; padding:10px; color:#666;">Seçili (verim_analiz = true) nokta bulunamadı. 🌍 TOPRAK sekmesinden nokta seçebilirsiniz.</td></tr>';
        return;
    }

    feats.forEach(f => {
        const p = f.properties || {};
        const tr = document.createElement('tr');
        const durumText = p.sapma_yonu || p.eslesme_durumu || '';
        const top1 = (p.top_penalties && p.top_penalties.length > 0) ? p.top_penalties[0] : null;
        const kisitChip = top1 ? `${top1.kriter} -${Number(top1.ceza).toFixed(1)}` : '—';

        tr.dataset.id = String(p.id || '').toLocaleLowerCase('tr-TR');
        tr.dataset.kod = String(p.kod || '').toLocaleLowerCase('tr-TR');
        tr.dataset.model = String(p.model_sinif || '').toLocaleLowerCase('tr-TR');
        tr.dataset.gozlem = String(p.gozlem_sinif || '').toLocaleLowerCase('tr-TR');
        tr.dataset.durum = `${p.sapma_yonu || ''} ${p.eslesme_durumu || ''}`.toLocaleLowerCase('tr-TR');
        tr.dataset.kisit = `${p.ana_kisitlar || ''}`.toLocaleLowerCase('tr-TR');
        tr.style.cursor = 'pointer';
        tr.onclick = () => window.zoomToVerimNokta(p.id);

        const badgeColor = getVerimDirectionColor(p.sapma_yonu);
        const shortDurum = p.sapma_yonu === 'Gerçek Yukarıda (G > M)'
            ? 'Yukarı (G>M)'
            : (p.sapma_yonu === 'Gerçek Aşağıda (G < M)' ? 'Aşağı (G<M)' : 'Tam');
        const yontemTag = p.aktarim_yontemi === '5NN_IDW'
            ? `<span title="5 km içinde parsel yok; en yakın ${p.en_yakin_parsel_km} km 5-NN IDW" style="color:#8e44ad; font-weight:600;">5-NN</span>`
            : `${p.parsel_sayisi_5km}`;

        tr.innerHTML = `
            <td style="padding:3px 4px; font-weight:700;">${p.kod || p.id}</td>
            <td style="padding:3px 4px;">${Number(p.model_puan).toFixed(1)}</td>
            <td style="padding:3px 4px; text-align:center;"><span style="background:${getColorByClass(p.model_sinif)}; color:#fff; padding:1px 4px; border-radius:3px; font-size:10px;">${p.model_sinif}</span></td>
            <td style="padding:3px 4px;">${Number(p.gozlem_verim).toFixed(1)}</td>
            <td style="padding:3px 4px; text-align:center;"><span style="background:${getColorByClass(p.gozlem_sinif)}; color:#fff; padding:1px 4px; border-radius:3px; font-size:10px;">${p.gozlem_sinif}</span></td>
            <td style="padding:3px 4px; text-align:center;">${yontemTag}</td>
            <td style="padding:3px 4px;" title="${durumText}"><span style="color:${badgeColor}; font-weight:700; font-size:10px;">${shortDurum}</span></td>
            <td style="padding:3px 4px; font-size:10px; color:#c0392b; font-weight:600;" title="${p.ana_kisitlar || ''}">${kisitChip}</td>
        `;
        tbody.appendChild(tr);
    });
}

window.loadVerimDogrulama = async function () {
    const sel = document.getElementById('verimUrunSelect');
    const urun = sel ? sel.value : 'bugday';
    const targetLayer = (urun === 'aycicek') ? layerVerimAycicek : layerVerimBugday;

    if (typeof aktifKatmanlariAyarla === 'function') {
        aktifKatmanlariAyarla([targetLayer]);
    }
    targetLayer.clearLayers();
    document.body.style.cursor = 'wait';

    try {
        const res = await fetch(`api/api.php?tur=verim_dogrulama_ozet&urun=${encodeURIComponent(urun)}`);
        let text = await res.text();
        const jsonStart = text.indexOf('{');
        if (jsonStart !== -1) text = text.substring(jsonStart);
        const data = JSON.parse(text);

        if (!data || data.status !== 'success') {
            console.error('Verim doğrulama API hatası:', data);
            document.body.style.cursor = 'default';
            return;
        }

        verimDogrulamaCache = data;
        window.currentActiveGeoJSON = data.geojson;
        window.currentActiveTablo = (urun === 'aycicek') ? 'vw_verim_dogrulama_aycicegi' : 'vw_verim_dogrulama_bugday';

        L.geoJSON(data.geojson, {
            pointToLayer: function (f, latlng) {
                const yon = f.properties ? f.properties.sapma_yonu : '';
                return L.circleMarker(latlng, {
                    radius: 6,
                    fillColor: getVerimDirectionColor(yon),
                    color: '#ffffff',
                    weight: 1.5,
                    opacity: 1,
                    fillOpacity: 0.92
                });
            },
            onEachFeature: function (f, layer) {
                const p = f.properties || {};
                const dColor = getVerimDirectionColor(p.sapma_yonu);
                const pens = p.top_penalties || [];

                let penRows = '';
                if (pens.length > 0) {
                    penRows = `
                        <div style="margin-top:8px; border-top:1px solid #ddd; padding-top:6px;">
                            <div style="font-size:11px; font-weight:700; color:#c0392b; margin-bottom:4px;">
                                En Çok Puan Kıran Kriterler (Toplam Kayıp: -${Number(p.toplam_ceza || 0).toFixed(2)} p)
                            </div>
                            <table style="width:100%; border-collapse:collapse; font-size:11px; background:#fff;">
                                <thead>
                                    <tr style="background:#f8f9fa; color:#555;">
                                        <th style="padding:2px 4px; border:1px solid #eee; text-align:left;">Kriter</th>
                                        <th style="padding:2px 4px; border:1px solid #eee; text-align:right;">Değer</th>
                                        <th style="padding:2px 4px; border:1px solid #eee; text-align:center;">Sınıf</th>
                                        <th style="padding:2px 4px; border:1px solid #eee; text-align:right;">Kayıp</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${pens.map(tp => `
                                        <tr>
                                            <td style="padding:2px 4px; border:1px solid #eee; font-weight:600;">${tp.kriter}</td>
                                            <td style="padding:2px 4px; border:1px solid #eee; text-align:right;">${tp.deger}</td>
                                            <td style="padding:2px 4px; border:1px solid #eee; text-align:center;"><span style="background:${getColorByClass(tp.sinif)}; color:#fff; padding:0 4px; border-radius:2px; font-size:10px;">${tp.sinif}</span></td>
                                            <td style="padding:2px 4px; border:1px solid #eee; text-align:right; color:#c0392b; font-weight:700;">-${Number(tp.ceza).toFixed(2)}p</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    `;
                }

                const html = `
                    <div class="popup-container" style="font-size:12px; min-width:255px;">
                        <h4 style="margin:0 0 6px 0; border-bottom:1px solid #ddd; padding-bottom:4px;">
                            Nokta: ${p.kod || '-'} (ID: ${p.id})
                        </h4>
                        <table style="width:100%; border-collapse:collapse; font-size:11.5px;">
                            <tr><td><b>AHP Model:</b></td><td>${Number(p.model_puan).toFixed(2)} puan <span style="background:${getColorByClass(p.model_sinif)}; color:#fff; padding:1px 5px; border-radius:3px;">${p.model_sinif}</span></td></tr>
                            <tr><td><b>Gözlem Verim:</b></td><td>${Number(p.gozlem_verim).toFixed(2)} kg/da <span style="background:${getColorByClass(p.gozlem_sinif)}; color:#fff; padding:1px 5px; border-radius:3px;">${p.gozlem_sinif}</span></td></tr>
                            <tr><td><b>5 km Parsel:</b></td><td>${p.parsel_sayisi_5km} adet (en yakın ${p.en_yakin_parsel_km} km · ${p.aktarim_yontemi})</td></tr>
                            <tr><td><b>Sapma Yönü:</b></td><td><b style="color:${dColor};">${p.sapma_yonu}</b></td></tr>
                        </table>
                        ${penRows}
                    </div>
                `;
                layer.bindPopup(html);
            }
        }).addTo(targetLayer);

        renderVerimKpiAndMatrix(data);
        renderVerimTable(data);
        updateVerimLegend(data);
        window.filterVerimDogrulamaTable();
    } catch (err) {
        console.error('Verim doğrulama yüklenemedi:', err);
    }
    document.body.style.cursor = 'default';
};

window.zoomToVerimNokta = function (id) {
    const sel = document.getElementById('verimUrunSelect');
    const urun = sel ? sel.value : 'bugday';
    const targetLayer = (urun === 'aycicek') ? layerVerimAycicek : layerVerimBugday;
    if (!targetLayer) return;

    let found = null;
    targetLayer.eachLayer(group => {
        if (group.eachLayer) {
            group.eachLayer(layer => {
                if (layer.feature && layer.feature.properties && layer.feature.properties.id == id) {
                    found = layer;
                }
            });
        } else if (group.feature && group.feature.properties && group.feature.properties.id == id) {
            found = group;
        }
    });

    if (found && typeof found.getLatLng === 'function') {
        map.flyTo(found.getLatLng(), 13, { duration: 1.0 });
        found.openPopup();
    }
};

window.filterVerimDogrulamaTable = function () {
    const tbody = document.getElementById('verimDogrulamaBody');
    if (!tbody) return;

    const qKod = (document.getElementById('filter-verim-kod')?.value || '').trim().toLocaleLowerCase('tr-TR');
    const qModel = (document.getElementById('filter-verim-model')?.value || '').trim().toLocaleLowerCase('tr-TR');
    const qGozlem = (document.getElementById('filter-verim-gozlem')?.value || '').trim().toLocaleLowerCase('tr-TR');
    const qDurum = (document.getElementById('filter-verim-durum')?.value || '').trim().toLocaleLowerCase('tr-TR');
    const qKisit = (document.getElementById('filter-verim-kisit')?.value || '').trim().toLocaleLowerCase('tr-TR');

    const visibleIds = new Set();
    tbody.querySelectorAll('tr').forEach(tr => {
        if (!tr.dataset.id) return;
        const ok = (!qKod || tr.dataset.kod.includes(qKod) || tr.dataset.id.includes(qKod))
            && (!qModel || tr.dataset.model.includes(qModel))
            && (!qGozlem || tr.dataset.gozlem.includes(qGozlem))
            && (!qDurum || tr.dataset.durum.includes(qDurum))
            && (!qKisit || tr.dataset.kisit.includes(qKisit));
        tr.style.display = ok ? '' : 'none';
        if (ok) visibleIds.add(tr.dataset.id);
    });

    const sel = document.getElementById('verimUrunSelect');
    const urun = sel ? sel.value : 'bugday';
    const targetLayer = (urun === 'aycicek') ? layerVerimAycicek : layerVerimBugday;
    if (!targetLayer) return;

    function syncLayer(layer) {
        if (!layer.feature || !layer.feature.properties) return;
        const idStr = String(layer.feature.properties.id || '').toLocaleLowerCase('tr-TR');
        const vis = visibleIds.has(idStr);
        if (layer.getElement) {
            const el = layer.getElement();
            if (el) el.style.display = vis ? '' : 'none';
        }
        if (layer.setStyle) {
            layer.setStyle(vis ? { opacity: 1, fillOpacity: 0.92, weight: 1.5 } : { opacity: 0, fillOpacity: 0, weight: 0 });
        }
    }

    targetLayer.eachLayer(group => {
        if (group.eachLayer) group.eachLayer(syncLayer);
        else syncLayer(group);
    });
};

window.exportVerimDogrulamaCSV = function () {
    if (!verimDogrulamaCache || !verimDogrulamaCache.geojson) {
        alert('Henüz indirilecek doğrulama verisi yüklenmedi.');
        return;
    }
    const feats = verimDogrulamaCache.geojson.features || [];
    const header = ['id', 'kod', 'model_puan', 'model_sinif', 'gozlem_verim_kg_da', 'gozlem_sinif', 'parsel_sayisi_5km', 'en_yakin_parsel_km', 'aktarim_yontemi', 'eslesti', 'sinif_farki', 'eslesme_durumu', 'yonlu_fark', 'sapma_yonu', 'toplam_ceza', 'ana_kisitlar'];
    const lines = [header.join(';')];
    feats.forEach(f => {
        const p = f.properties || {};
        lines.push([
            p.id, p.kod, p.model_puan, p.model_sinif, p.gozlem_verim, p.gozlem_sinif,
            p.parsel_sayisi_5km, p.en_yakin_parsel_km, p.aktarim_yontemi, p.eslesti,
            p.sinif_farki, p.eslesme_durumu, p.yonlu_fark, p.sapma_yonu, p.toplam_ceza, p.ana_kisitlar
        ].join(';'));
    });

    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `verim_dogrulama_${verimDogrulamaCache.urun}_n${verimDogrulamaCache.n}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};
