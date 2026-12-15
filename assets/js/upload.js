// İstasyon Listesini Yükle
function loadIstasyonList() {
    fetch('api/api.php?tur=istasyon_listesi')
        .then(r => r.text())
        .then(text => {
            const tbody = document.getElementById('istasyonListBody');
            if(!tbody) return;
            try {
                const jsonStart = text.indexOf('[');
                if (jsonStart !== -1) text = text.substring(jsonStart);
                const data = JSON.parse(text);
                const banner = document.getElementById('istasyonQcBanner');
                if (banner) {
                    const activeCount = data.filter(ist => (ist.kullan === 't' || ist.kullan === true || ist.kullan === '1' || ist.kullan === 1)).length;
                    const deadCount = data.filter(ist => ist.qc_durum === 'OLU_SENSOR').length;
                    const meta = data[0] || {};
                    const qcActive = (meta.qc_aktif === 't' || meta.qc_aktif === true || meta.qc_aktif === '1' || meta.qc_aktif === 1);
                    const minSezon = meta.min_sezon_pct || 80;
                    const buddyKm = meta.buddy_max_km || 50;
                    const minYagis = meta.min_yagis_pct || 5;
                    if (qcActive) {
                        banner.style.background = '#e8f8f5';
                        banner.style.borderColor = '#a3e4d7';
                        banner.style.color = '#117864';
                        banner.innerHTML = `🛡️ <b>Otomatik QC Aktif</b> (WMO %${minSezon} tamlık · ${buddyKm} km Buddy Check · <%${minYagis} sensör koruması) · <b>${activeCount}</b> aktif / ${data.length} toplam`
                            + (deadCount > 0 ? ` · <span style="color:#c0392b;">⚠️ ${deadCount} arızalı sensör</span>` : '');
                    } else {
                        banner.style.background = '#fef9e7';
                        banner.style.borderColor = '#f9e79f';
                        banner.style.color = '#7d6608';
                        banner.innerHTML = `ℹ️ <b>Otomatik QC Pasif</b> · <b>${activeCount}</b> aktif / ${data.length} toplam istasyon`;
                    }
                }
                tbody.innerHTML = '';
                data.forEach(ist => {
                    const checked = (ist.kullan === 't' || ist.kullan === true || ist.kullan === '1' || ist.kullan === 1) ? 'checked' : '';
                    const pctStr = (ist.yagisli_gun_pct !== null && ist.yagisli_gun_pct !== undefined) ? `%${ist.yagisli_gun_pct}` : '-';
                    let qcBadge = `<span style="color:#7f8c8d;" title="Tarım dönemlerinde günlük yağış kaydı yok">—</span>`;
                    if (ist.qc_durum === 'OK') {
                        qcBadge = `<span style="background:#d4efdf; color:#1e8449; padding:1px 5px; border-radius:4px; font-weight:600; font-size:9.5px;" title="Sağlıklı sensör (Dönem içi yağışlı gün oranı: ${pctStr})">✅ ${pctStr}</span>`;
                    } else if (ist.qc_durum === 'OLU_SENSOR') {
                        qcBadge = `<span style="background:#fadbd8; color:#c0392b; padding:1px 5px; border-radius:4px; font-weight:600; font-size:9.5px;" title="Arızalı/ölü yağış sensörü (${pctStr} &lt; %${ist.min_yagis_pct || 5} eşiği) — QC koruması tarafından hariç tutulur">⚠️ ${pctStr}</span>`;
                    }
                    const tr = document.createElement('tr');
                    tr.dataset.id = String(ist.istasyonid || '').toLocaleLowerCase('tr-TR');
                    tr.dataset.ad = String(ist.istasyon || ist.istasyonadi || '').toLocaleLowerCase('tr-TR');
                    tr.dataset.rakim = ist.rakim || 0;
                    tr.style.cursor = 'pointer';
                    tr.onclick = (e) => {
                        if(e.target.tagName.toLowerCase() === 'input') return;
                        if(window.zoomToStation) {
                            window.zoomToStation(ist.istasyonid);
                        }
                    };
                    tr.innerHTML = `
                        <td style="text-align:center; padding:4px;">
                            <input type="checkbox" onchange="toggleIstasyonDurum(${ist.istasyonid}, this.checked)" ${checked}>
                        </td>
                        <td style="padding:4px;">${ist.istasyonid}</td>
                        <td style="padding:4px;">${ist.istasyon}</td>
                        <td style="text-align:center; padding:4px;">${qcBadge}</td>
                        <td style="padding:4px;">${ist.enlem || "-"}</td>
                        <td style="padding:4px;">${ist.boylam || "-"}</td>
                        <td style="padding:4px;">${ist.rakim || "-"}</td>
                    `;
                    tbody.appendChild(tr);
                });
            } catch (err) {
                tbody.innerHTML = `<tr><td colspan="7" style="color:red;">Data parse error: ${err.message}</td></tr>`;
            }
        })
        .catch(err => {
            const tbody = document.getElementById('istasyonListBody');
            if(tbody) tbody.innerHTML = `<tr><td colspan="7" style="color:red;">Fetch error: ${err.message}</td></tr>`;
        });
}

// İstasyon Durumunu Değiştir (kullan)
function toggleIstasyonDurum(id, isActive) {
    const kullan = isActive ? 1 : 0;
    fetch(`api/api.php?tur=istasyon_durum_guncelle&id=${id}&kullan=${kullan}`)
        .then(r => r.json())
        .then(res => {
            if (res.status === 'success') {
                alert('İstasyon güncellendi. Analizler ve haritalar yenileniyor...');
                location.reload();
            } else {
                alert('Hata: ' + res.message);
                location.reload();
            }
        }).catch(err => {
            console.error(err);
            alert("İşlem başarısız.");
        });
}

// İstasyon CSV Yükle
function uploadIstasyon() {
    const fileInput = document.getElementById('fileIstasyon');
    if (!fileInput.files.length) {
        alert("Lütfen bir CSV dosyası seçin.");
        return;
    }
    
    Papa.parse(fileInput.files[0], {
        header: true,
        skipEmptyLines: true,
        complete: function(results) {
            fetch('api/api.php?tur=istasyon_yukle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(results.data)
            })
            .then(r => r.json())
            .then(res => {
                if(res.status === 'success') {
                    alert('Veriler yüklendi.');
                    location.reload();
                } else {
                    alert('Hata: ' + res.message);
                }
            }).catch(e => alert("Yükleme sırasında hata oluştu."));
        }
    });
}

// Toprak Yükle (.zip SHP veya .geojson)
function uploadToprak() {
    const fileInput = document.getElementById('fileToprak');
    if (!fileInput.files.length) {
        alert("Lütfen bir dosya seçin.");
        return;
    }
    const file = fileInput.files[0];
    const name = file.name.toLowerCase();
    
    if (name.endsWith('.zip')) {
        const reader = new FileReader();
        reader.onload = function(e) {
            shp(e.target.result).then(function(geojson){
                postToprakGeoJSON(geojson);
            }).catch(err => {
                alert('Shapefile okunamadı. Hata: ' + err);
            });
        };
        reader.readAsArrayBuffer(file);
    } else if (name.endsWith('.geojson') || name.endsWith('.json')) {
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const geojson = JSON.parse(e.target.result);
                postToprakGeoJSON(geojson);
            } catch(ex) {
                alert('GeoJSON ayrıştırma hatası.');
            }
        };
        reader.readAsText(file);
    } else {
        alert('Sadece .zip (Shapefile) veya .geojson desteklenmektedir.');
    }
}

function postToprakGeoJSON(geojson) {
    document.body.style.cursor = 'wait';
    alert("Toprak verisi yükleniyor, lütfen bekleyin...");
    
    fetch('api/api.php?tur=toprak_yukle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(geojson)
    })
    .then(r => r.json())
    .then(res => {
        document.body.style.cursor = 'default';
        if(res.status === 'success') {
            alert('Toprak verisi başarıyla yüklendi. Analiz güncellendi.');
            location.reload();
        } else {
            alert('Hata: ' + res.message);
        }
    }).catch(e => {
        document.body.style.cursor = 'default';
        alert("Sunucuya gönderim sırasında hata oluştu.");
        console.error(e);
    });
}

// İklim CSV Yükle
function uploadIklim() {
    const fileInput = document.getElementById('fileIklim');
    if (!fileInput.files.length) {
        alert('Lütfen bir CSV dosyası seçin.');
        return;
    }
    
    document.body.style.cursor = 'wait';
    alert('İklim verisi yükleniyor, lütfen bekleyin.');
    
    Papa.parse(fileInput.files[0], {
        header: true,
        skipEmptyLines: true,
        complete: function(results) {
            fetch('api/api.php?tur=iklim_yukle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(results.data)
            })
            .then(r => r.json())
            .then(res => {
                document.body.style.cursor = 'default';
                if(res.status === 'success') {
                    alert('İklim verileri başarıyla yüklendi.');
                    location.reload();
                } else {
                    alert('Hata: ' + res.message);
                }
            }).catch(e => {
                document.body.style.cursor = 'default';
                alert('Yükleme sırasında hata oluştu.');
            });
        }
    });
}

function loadToprakList() {
    fetch('api/api.php?tur=harita&tablo=toprak')
        .then(res => res.text())
        .then(text => {
            const tbody = document.getElementById('toprakListBody');
            if(!tbody) return;
            try {
                let jsonStart = text.indexOf('{');
                if (jsonStart !== -1) text = text.substring(jsonStart);
                const featureCollection = JSON.parse(text);
                const data = featureCollection.features || [];
                tbody.innerHTML = '';
                if(data.length === 0) {
                    tbody.innerHTML = '<tr><td colspan="12" style="text-align:center;">Henüz toprak verisi yüklenmedi.</td></tr>';
                    return;
                }
                data.forEach(feature => {
                    const t = feature.properties || feature;
                    const ecDsm = (t.ec !== null && t.ec !== undefined && !isNaN(parseFloat(t.ec)))
                        ? (parseFloat(t.ec) / 1000.0)
                        : 0;
                    const egimVal = (t.ortalama_egim !== null && t.ortalama_egim !== undefined && t.ortalama_egim !== '')
                        ? t.ortalama_egim
                        : (t.egim || 0);
                    const bakiVal = t.ortalama_baki_yon || t.aspect_direction || t.ortalama_baki || t.aspect || '-';
                    const verimChecked = (t.verim_analiz === 't' || t.verim_analiz === true || t.verim_analiz === '1' || t.verim_analiz === 1) ? 'checked' : '';

                    const tr = document.createElement('tr');
                    tr.dataset.id = String(t.id || '').toLocaleLowerCase('tr-TR');
                    tr.dataset.ph = t.ph || 0;
                    tr.dataset.ec = ecDsm.toFixed(3);
                    tr.dataset.om = t.om || 0;
                    tr.dataset.egim = egimVal;
                    tr.dataset.derinlik = String(t.derinlik_val || '').toLocaleLowerCase('tr-TR');
                    tr.dataset.texture = String(t.texture || '').toLocaleLowerCase('tr-TR');
                    tr.dataset.baki = String(bakiVal).toLocaleLowerCase('tr-TR');
                    tr.dataset.kil = t.f__kil || 0;
                    tr.dataset.kum = t.f_kum || 0;
                    tr.dataset.silt = t.f_silt || 0;
                    tr.style.cursor = 'pointer';
                    tr.onclick = (e) => {
                        if(e.target && e.target.tagName.toLowerCase() === 'input') return;
                        if(window.zoomToToprak) {
                            window.zoomToToprak(t.id);
                        }
                    };
                    const formatNum = (v) => (!isNaN(parseFloat(v)) && isFinite(v) && v.toString().includes('.')) ? parseFloat(v).toFixed(2) : (v || 0);
                    tr.innerHTML = `
                        <td style="text-align:center; padding:4px;">
                            <input type="checkbox" onclick="event.stopPropagation()" onchange="toggleToprakVerim(${t.id}, this.checked)" ${verimChecked} title="Verim doğrulamasına dahil et">
                        </td>
                        <td style="padding:4px;">${t.id}</td>
                        <td style="padding:4px; font-weight:bold;">${formatNum(t.ph)}</td>
                        <td style="padding:4px;">${ecDsm.toFixed(3)}</td>
                        <td style="padding:4px;">${formatNum(t.om)}%</td>
                        <td style="padding:4px;">${formatNum(egimVal)}%</td>
                        <td style="padding:4px;">${t.derinlik_val}</td>
                        <td style="padding:4px;">${t.texture || '-'}</td>
                        <td style="padding:4px;">${bakiVal}</td>
                        <td style="padding:4px;">${formatNum(t.f__kil)}</td>
                        <td style="padding:4px;">${formatNum(t.f_kum)}</td>
                        <td style="padding:4px;">${formatNum(t.f_silt)}</td>
                    `;
                    tbody.appendChild(tr);
                });
            } catch (err) {
                tbody.innerHTML = `<tr><td colspan="12" style="color:red;">Data parse error: ${err.message}</td></tr>`;
            }
        })
        .catch(err => {
            const tbody = document.getElementById('toprakListBody');
            if(tbody) tbody.innerHTML = `<tr><td colspan="12" style="color:red;">Fetch error: ${err.message}</td></tr>`;
        });
}

window.toggleToprakVerim = function(id, isChecked) {
    const aktif = isChecked ? 1 : 0;
    fetch(`api/api.php?tur=toprak_verim_durum_guncelle&id=${id}&aktif=${aktif}`)
        .then(r => r.text())
        .then(text => {
            const idx = text.indexOf('{');
            if (idx !== -1) text = text.substring(idx);
            const res = JSON.parse(text);
            if (res.status === 'success') {
                if (typeof verimDogrulamaCache !== 'undefined') verimDogrulamaCache = null;
                const verimTab = document.getElementById('tab-verim');
                if (verimTab && verimTab.classList.contains('active') && typeof window.loadVerimDogrulama === 'function') {
                    window.loadVerimDogrulama();
                }
            } else {
                alert('Hata: ' + (res.message || 'Güncellenemedi'));
            }
        })
        .catch(err => {
            console.error(err);
            alert('Nokta durumu güncellenemedi.');
        });
};

// Load lists immediately
loadIstasyonList();
loadToprakList();