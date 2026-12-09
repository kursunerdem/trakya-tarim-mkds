// =============================================================================
// 6 SEKMELİ ANALİZ DASHBOARD'U - assets/js/dashboard.js
// =============================================================================
let dashData = null;
let activeTab = 'ozet';

// Sekme içi durumlar
let contribCrop = 'bugday';
let freqCrop = 'ay';
let verimCrop = 'bugday';
let projFilter = { senaryo: 'ssp585', model: 'Topluluk', donem: '2080-2099' };
let phenCrop = 'aycicegi';
let projBotMode = 'seasonal';
let projShowAllRows = false;

const charts = {};

function fmtTr(val, dec = 2) {
    const n = Number(val);
    if (!Number.isFinite(n)) return String(val ?? '-');
    return n.toLocaleString('tr-TR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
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

    if (!dashData) return;
    renderTabContent(tabId);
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
        { lbl: 'Buğday Mevcut',  d: dashData.baseline.bugday },
        { lbl: 'Buğday SSP2-4.5',d: bu245 },
        { lbl: 'Buğday SSP5-8.5',d: bu585 },
        { lbl: 'Ayç. Mevcut',    d: dashData.baseline.aycicegi },
        { lbl: 'Ayç. SSP2-4.5',  d: ay245 },
        { lbl: 'Ayç. SSP5-8.5',  d: ay585 }
    ];
    const pct = (n) => Number(((Number(n) / 283) * 100).toFixed(1));
    makeChart('c1_classShare', 'c1_classShare', {
        type: 'bar',
        data: {
            labels: bars.map(b => b.lbl),
            datasets: [
                { label: 'S1: Yüksek Uygun', data: bars.map(b => pct(b.d.s1)), raw: bars.map(b => b.d.s1), backgroundColor: '#1a9641' },
                { label: 'S2: Orta Uygun',   data: bars.map(b => pct(b.d.s2)), raw: bars.map(b => b.d.s2), backgroundColor: '#a6d96a' },
                { label: 'S3: Düşük Uygun',  data: bars.map(b => pct(b.d.s3)), raw: bars.map(b => b.d.s3), backgroundColor: '#fdae61' }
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
// SEKME 2: MEVCUT DURUM (2014–2024)
// =============================================================================
window.setContribCrop = function (crop) {
    contribCrop = crop;
    document.getElementById('btnC2Bu').classList.toggle('active', crop === 'bugday');
    document.getElementById('btnC2Ay').classList.toggle('active', crop === 'aycicegi');
    renderContribChart();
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
            plugins: {
                tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${fmtTr(ctx.parsed.y, 2)} puan` } }
            }
        }
    });
}

function renderTabMevcut() {
    const regs = dashData.baseline_regional;
    makeChart('c2_regScores', 'c2_regScores', {
        type: 'bar',
        data: {
            labels: regs.map(r => r.bolge),
            datasets: [
                { label: 'Kışlık Buğday Ort. Puan', data: regs.map(r => r.bu_ort), backgroundColor: '#1a9641', extra: regs.map(r => `S1:${r.bu_s1}, S2:${r.bu_s2}`) },
                { label: 'Yağlık Ayçiçeği Ort. Puan', data: regs.map(r => r.ay_ort), backgroundColor: '#f59e0b', extra: regs.map(r => `S2:${r.ay_s2}, S3:${r.ay_s3}`) }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { min: 45, max: 90, title: { display: true, text: 'Ortalama Puan' } } },
            plugins: {
                tooltip: {
                    callbacks: { label: ctx => `${ctx.dataset.label}: ${fmtTr(ctx.parsed.y, 2)} (${ctx.dataset.extra[ctx.dataIndex]})` }
                }
            }
        }
    });

    renderContribChart();

    const clim = dashData.climate_yearly;
    makeChart('c2_climTrend', 'c2_climTrend', {
        data: {
            labels: clim.map(r => Number(r.yil) === 2024 ? '2024*' : String(r.yil)),
            datasets: [
                { type: 'bar', label: 'Yıllık Yağış (mm)', data: clim.map(r => Number(r.ort_yagis)), backgroundColor: clim.map(r => Number(r.yil) === 2024 ? '#93c5fd' : '#3b82f6'), yAxisID: 'yR', order: 2 },
                { type: 'line', label: 'Ort. Sıcaklık (°C)', data: clim.map(r => Number(r.ort_sicaklik)), borderColor: '#dc2626', backgroundColor: '#dc2626', borderWidth: 3, pointRadius: 4, yAxisID: 'yT', order: 1 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                yR: { type: 'linear', position: 'left', min: 0, max: 900, title: { display: true, text: 'Yağış (mm)' } },
                yT: { type: 'linear', position: 'right', min: 13, max: 17.5, grid: { drawOnChartArea: false }, title: { display: true, text: 'Sıcaklık (°C)' } }
            }
        }
    });

    makeChart('c2_hotDays', 'c2_hotDays', {
        type: 'bar',
        data: {
            labels: clim.map(r => Number(r.yil) === 2024 ? '2024*' : String(r.yil)),
            datasets: [
                { label: 'Sıcak Gün (≥ 30 °C)',        data: clim.map(r => Number(r.ort_gun_30)), backgroundColor: '#f59e0b' },
                { label: 'Aşırı Sıcak Gün (≥ 35 °C)',  data: clim.map(r => Number(r.ort_gun_35)), backgroundColor: '#b91c1c' }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { min: 0, max: 95, title: { display: true, text: 'Ortalama Gün / Yıl' } } }
        }
    });

    document.querySelector('#tblSoilStats tbody').innerHTML = dashData.soil_stats.map(s => `
        <tr><td style="font-weight:700;">${s.kriter}</td><td>${s.min_max}</td><td>${s.medyan}</td><td>${s.ort_ss}</td><td>${s.yorum}</td></tr>
    `).join('');
}

// =============================================================================
// SEKME 3: KRİTERLER & AHP
// =============================================================================
window.setFreqCrop = function (crop) {
    freqCrop = crop;
    document.getElementById('btnC3Ay').classList.toggle('active', crop === 'ay');
    document.getElementById('btnC3Bu').classList.toggle('active', crop === 'bu');
    renderFreqChart();
};

function renderFreqChart() {
    const cf = dashData.criteria_freq;
    const isAy = freqCrop === 'ay';
    document.getElementById('subC3Freq').textContent = isAy
        ? 'Ayçiçeğinde çiçeklenme yağışı (YFS) 283/283 noktada N1; büyüme yağışı (YGC) 207 noktada N1'
        : 'Kışlık buğdayda TFS 283/283 S1 ve YVS 281/283 S1; YFS ve TGC ana sınırlayıcılardır';
    const pct = (n) => Number(((n / 283) * 100).toFixed(1));
    makeChart('c3_criteriaFreq', 'c3_criteriaFreq', {
        type: 'bar',
        data: {
            labels: cf.map(r => r.kod),
            datasets: [
                { label: 'S1 (Yüksek)', data: cf.map(r => pct((isAy ? r.ay : r.bu)[0])), raw: cf.map(r => (isAy ? r.ay : r.bu)[0]), backgroundColor: '#1a9641' },
                { label: 'S2 (Orta)',   data: cf.map(r => pct((isAy ? r.ay : r.bu)[1])), raw: cf.map(r => (isAy ? r.ay : r.bu)[1]), backgroundColor: '#a6d96a' },
                { label: 'S3 (Düşük)',  data: cf.map(r => pct((isAy ? r.ay : r.bu)[2])), raw: cf.map(r => (isAy ? r.ay : r.bu)[2]), backgroundColor: '#fdae61' },
                { label: 'N1',          data: cf.map(r => pct((isAy ? r.ay : r.bu)[3])), raw: cf.map(r => (isAy ? r.ay : r.bu)[3]), backgroundColor: '#d7191c' },
                { label: 'N2',          data: cf.map(r => pct((isAy ? r.ay : r.bu)[4])), raw: cf.map(r => (isAy ? r.ay : r.bu)[4]), backgroundColor: '#7f1d1d' }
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

    const w = dashData.ahp_weights;
    const grpClr = { 'İklim (Sıcaklık)': '#dc2626', 'İklim (Yağış)': '#2563eb', 'Toprak': '#8d6e63', 'Topografya': '#16a34a' };
    makeChart('c3_ahpWeights', 'c3_ahpWeights', {
        type: 'bar',
        data: {
            labels: w.map((x, i) => `${i + 1}. ${x.ad}`),
            datasets: [{ label: 'Küresel Ağırlık (%)', data: w.map(x => Number(x.pct)), backgroundColor: w.map(x => grpClr[x.grup] || '#64748b') }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            scales: { x: { max: 25, ticks: { callback: v => '%' + v } } },
            plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => `${w[ctx.dataIndex].grup}: %${fmtTr(ctx.parsed.x, 2)}` } } }
        }
    });

    renderFreqChart();

    const ahpS = dashData.ahp_sensitivity;
    makeChart('c3_ahpSens', 'c3_ahpSens', {
        type: 'bar',
        data: {
            labels: ahpS.map(a => a.sen),
            datasets: [
                { label: 'Buğday Sınıf Koruma (%)',   data: ahpS.map(a => a.bu_kor), backgroundColor: '#16a34a' },
                { label: 'Ayçiçeği Sınıf Koruma (%)', data: ahpS.map(a => a.ay_kor), backgroundColor: '#f59e0b' }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { min: 50, max: 105, ticks: { callback: v => '%' + v } } },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: ctx => {
                            const it = ahpS[ctx.dataIndex];
                            const ort = ctx.datasetIndex === 0 ? it.bu_ort : it.ay_ort;
                            return `${ctx.dataset.label}: %${fmtTr(ctx.parsed.y, 1)} (Ort: ${fmtTr(ort, 2)} p)`;
                        }
                    }
                }
            }
        }
    });
}

// =============================================================================
// SEKME 4: SAHA VERİM DOĞRULAMASI
// =============================================================================
window.setVerimCrop = function (crop) {
    verimCrop = crop;
    document.getElementById('btnV4Bu').classList.toggle('active', crop === 'bugday');
    document.getElementById('btnV4Ay').classList.toggle('active', crop === 'aycicegi');
    renderTabVerim();
};

function renderTabVerim() {
    const isBu = verimCrop === 'bugday';
    const cName = isBu ? 'Buğday' : 'Ayçiçeği';
    const v98 = dashData.verim_dashboard[verimCrop];
    const vGen = dashData.verim_tr21_summary.genel[verimCrop];

    const mapUrun = isBu ? 'bugday' : 'aycicek';
    document.getElementById('lnkVerimMap').href = `index.html?tab=verim&urun=${mapUrun}`;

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

    const rad = dashData.radius_sensitivity;
    makeChart('c4_radius', 'c4_radius', {
        data: {
            labels: rad.map(r => r.r),
            datasets: [
                { type: 'bar', label: 'Buğday Kapsama (%)', data: rad.map(r => r.bu_cov), backgroundColor: '#60a5fa', yAxisID: 'yCov' },
                { type: 'bar', label: 'Ayçiçeği Kapsama (%)', data: rad.map(r => r.ay_cov), backgroundColor: '#fbbf24', yAxisID: 'yCov' },
                { type: 'line', label: 'Ayçiçeği Korelasyon (r)', data: rad.map(r => r.ay_r), borderColor: '#b91c1c', backgroundColor: '#b91c1c', borderWidth: 3, yAxisID: 'yR' },
                { type: 'line', label: 'Buğday Korelasyon (r)', data: rad.map(r => r.bu_r), borderColor: '#1d4ed8', backgroundColor: '#1d4ed8', borderWidth: 3, yAxisID: 'yR' }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                yCov: { type: 'linear', position: 'left', min: 0, max: 110, ticks: { callback: v => '%' + v } },
                yR:   { type: 'linear', position: 'right', min: 0.1, max: 0.36, grid: { drawOnChartArea: false }, title: { display: true, text: 'Pearson r' } }
            }
        }
    });

    document.querySelector('#tblTr21Iller tbody').innerHTML = dashData.verim_tr21_summary.iller.map((r, i) => `
        <tr class="${i === 3 ? 'row-total' : ''}">
            <td style="font-weight:700;">${r.il}</td><td>${r.donem}</td>
            <td>${r.ay_n} / ${fmtTr(r.ay_puan, 2)}</td><td>${r.ay_verim}</td>
            <td>${r.bu_n} / ${fmtTr(r.bu_puan, 2)}</td><td>${r.bu_verim}</td>
        </tr>
    `).join('');
    document.getElementById('tr21GenelNot').innerHTML = `<h4>Genel TR21 Notu (${cName})</h4><p>${vGen.not}</p>`;
}

// =============================================================================
// SEKME 5: İKLİM PROJEKSİYONLARI (SENARYO × MODEL × DÖNEM)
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

    renderTabProjeksiyon();
};

window.setPhenCrop = function (crop) {
    phenCrop = crop;
    document.getElementById('btnPhenAy').classList.toggle('active', crop === 'aycicegi');
    document.getElementById('btnPhenBu').classList.toggle('active', crop === 'bugday');
    renderProjPhenChart();
};

window.setProjBot = function (mode) {
    projBotMode = mode;
    document.getElementById('btnBotSeas').classList.toggle('active', mode === 'seasonal');
    document.getElementById('btnBotProv').classList.toggle('active', mode === 'provincial');
    renderProjBotChart();
};

window.setProjTableAll = function (all) {
    projShowAllRows = all;
    document.getElementById('btnTblFilt').classList.toggle('active', !all);
    document.getElementById('btnTblAll').classList.toggle('active', all);
    renderProjTable();
};

function findProjRow(crop, sen, mdl, don) {
    const arr = mdl === 'Topluluk'
        ? dashData.projections[crop + '_ensemble']
        : dashData.projections[crop + '_models'];
    return arr.find(x => x.senaryo === sen && x.model === mdl && x.donem === don);
}

function renderProjPhenChart() {
    const sc = projFilter.senaryo === 'compare' ? 'ssp585' : projFilter.senaryo;
    const don = projFilter.donem;
    const isAy = phenCrop === 'aycicegi';
    const scTxt = sc === 'ssp585' ? 'SSP5-8.5' : 'SSP2-4.5';

    document.getElementById('titleC5Phen').textContent = `Fenolojik İklim Değişimi (${isAy ? 'Ayçiçeği' : 'Buğday'} · ${scTxt} · ${don})`;
    const arr = dashData.phenology_climate[phenCrop];
    const ref = arr.find(x => x.sen === 'mevcut');
    const fut = arr.find(x => x.sen === sc && x.donem === don);
    if (!ref || !fut) return;

    const dT = [
        Number((fut.tvs - ref.tvs).toFixed(2)),
        Number((fut.tfs - ref.tfs).toFixed(2)),
        Number((fut.trs - ref.trs).toFixed(2)),
        Number((fut.tgc - ref.tgc).toFixed(2))
    ];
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
                { type: 'bar', label: 'Sıcaklık Artışı ΔT (°C)', data: dT, backgroundColor: '#dc2626', yAxisID: 'yT' },
                { type: 'bar', label: 'Yağış Değişimi ΔP (%)',  data: dP, backgroundColor: '#2563eb', yAxisID: 'yP' }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                yT: { type: 'linear', position: 'left', min: -2, max: 6.5, title: { display: true, text: 'Sıcaklık Farkı (°C)' } },
                yP: { type: 'linear', position: 'right', min: -60, max: 20, grid: { drawOnChartArea: false }, ticks: { callback: v => '%' + v } }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: ctx => ctx.datasetIndex === 0
                            ? `ΔT: +${fmtTr(ctx.parsed.y, 2)} °C`
                            : `ΔP: ${ctx.parsed.y > 0 ? '+' : ''}%${fmtTr(ctx.parsed.y, 1)}`
                    }
                }
            }
        }
    });
}

function renderProjBotChart() {
    if (projBotMode === 'seasonal') {
        document.getElementById('titleC5Bot').textContent = 'İklim Modellerinde Mevsimsel Yağış Ayrışması (SSP5-8.5, 2080–2099)';
        document.getElementById('subC5Bot').textContent = 'EC-Earth3 yalnız kışın (+%4,5) artarken her 3 model de yazın (-%38 ila -%57) kuraklaşır';
        const models = ['EC-Earth3', 'CNRM-ESM2-1', 'MPI-ESM1-2-HR'];
        const gv = (m, s) => Number((dashData.seasonal_precip_ssp585_2099.find(x => x.model === m && x.mevsim === s) || {}).degisim_pct || 0);
        makeChart('c5_bottom', 'c5_bottom', {
            type: 'bar',
            data: {
                labels: models,
                datasets: [
                    { label: 'Kış (Aralık–Mart)',      data: models.map(m => gv(m, 'kis')), backgroundColor: '#2563eb' },
                    { label: 'İlkbahar (Nisan–Mayıs)', data: models.map(m => gv(m, 'ilkbahar')), backgroundColor: '#0d9488' },
                    { label: 'Yaz (Haziran–Temmuz)',   data: models.map(m => gv(m, 'yaz')), backgroundColor: '#dc2626' }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: { y: { min: -65, max: 15, ticks: { callback: v => '%' + v } } }
            }
        });
    } else {
        document.getElementById('titleC5Bot').textContent = 'İl / Alt Bölge Bazlı Kırılganlık (Mevcut vs SSP5-8.5 2080–2099)';
        document.getElementById('subC5Bot').textContent = 'Edirne ve Gelibolu en sert kaybı yaşarken Kırklareli kalan S1 buğday noktalarının %77,8\'ini korur';
        const rows = dashData.provincial_compare;
        makeChart('c5_bottom', 'c5_bottom', {
            type: 'bar',
            data: {
                labels: rows.map(r => r.bolge),
                datasets: [
                    { label: 'Buğday Mevcut',      data: rows.map(r => Number(r.bu_mevcut)), backgroundColor: '#22c55e' },
                    { label: 'Buğday 2080–2099',   data: rows.map(r => Number(r.bu_2099)),   backgroundColor: '#15803d' },
                    { label: 'Ayçiçeği Mevcut',    data: rows.map(r => Number(r.ay_mevcut)), backgroundColor: '#f59e0b' },
                    { label: 'Ayçiçeği 2080–2099', data: rows.map(r => Number(r.ay_2099)),   backgroundColor: '#b45309' }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: { y: { min: 45, max: 88 } }
            }
        });
    }
}

function renderProjTable() {
    const donems = ['2020-2039', '2040-2059', '2060-2079', '2080-2099'];
    const sens = ['ssp245', 'ssp585'];
    const mods = ['CNRM-ESM2-1', 'EC-Earth3', 'MPI-ESM1-2-HR', 'Topluluk'];
    const buBase = Number(dashData.baseline.bugday.ort);
    const ayBase = Number(dashData.baseline.aycicegi.ort);

    let rowsHtml = '';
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
                        <td>${s === 'ssp585' ? 'SSP5-8.5' : 'SSP2-4.5'}</td>
                        <td>${m === 'Topluluk' ? '3-Model Topluluk' : m}</td>
                        <td>${d}</td>
                        <td><b>${fmtTr(rb.ort, 2)}</b> (${rb.s1} S1 / ${rb.s2} S2)</td>
                        <td>${dBu >= 0 ? '+' : ''}${fmtTr(dBu, 2)}</td>
                        <td><b>${fmtTr(ra.ort, 2)}</b> (${ra.s2} S2 / ${ra.s3} S3)</td>
                        <td>${dAy >= 0 ? '+' : ''}${fmtTr(dAy, 2)}</td>
                    </tr>
                `;
            });
        });
    });
    document.querySelector('#tblAllProj tbody').innerHTML = rowsHtml;
}

function renderTabProjeksiyon() {
    const activeSc  = projFilter.senaryo === 'compare' ? 'ssp585' : projFilter.senaryo;
    const activeMod = projFilter.model   === 'compare' ? 'Topluluk' : projFilter.model;
    const mapMod    = (activeMod === 'Topluluk') ? 'CNRM-ESM2-1' : activeMod;
    const activeDon = projFilter.donem;

    const scTxt  = projFilter.senaryo === 'compare' ? 'SSP2-4.5 & SSP5-8.5 Kıyaslama' : (activeSc === 'ssp585' ? 'SSP5-8.5 (Yüksek Emisyon)' : 'SSP2-4.5 (Orta Emisyon)');
    const modTxt = projFilter.model === 'compare' ? '3 İklim Modeli Kıyaslama' : (activeMod === 'Topluluk' ? '3-Model Topluluk Ortalaması' : activeMod);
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
            <div class="kpi-val">${fmtTr(rb.ort, 2)} <span style="font-size:13px; color:${dBu >= 0 ? '#15803d' : '#b91c1c'};">(${dBu >= 0 ? '+' : ''}${fmtTr(dBu, 2)})</span></div>
            <div class="kpi-note">Mevcut Referans: ${fmtTr(buBase.ort, 2)} puan (${activeMod})</div>
        </div>
        <div class="kpi-card k-teal">
            <div class="kpi-label">Buğday Sınıf Dağılımı (n = 283)</div>
            <div class="kpi-val">${rb.s1} S1 · ${rb.s2} S2</div>
            <div class="kpi-note">Mevcut: ${buBase.s1} S1 / ${buBase.s2} S2 · S3/N: 0</div>
        </div>
        <div class="kpi-card k-amber">
            <div class="kpi-label">Ayçiçeği Puanı (${activeSc.toUpperCase()} · ${activeDon})</div>
            <div class="kpi-val">${fmtTr(ra.ort, 2)} <span style="font-size:13px; color:${dAy >= 0 ? '#15803d' : '#b91c1c'};">(${dAy >= 0 ? '+' : ''}${fmtTr(dAy, 2)})</span></div>
            <div class="kpi-note">Mevcut Referans: ${fmtTr(ayBase.ort, 2)} puan (${activeMod})</div>
        </div>
        <div class="kpi-card k-red">
            <div class="kpi-label">Ayçiçeği Sınıf Dağılımı (n = 283)</div>
            <div class="kpi-val">${ra.s2} S2 · ${ra.s3} S3</div>
            <div class="kpi-note">Mevcut: ${ayBase.s2} S2 / ${ayBase.s3} S3 · S1: 0</div>
        </div>
    `;

    // Chart 5A: Zaman Seyri
    const donKeys = ['2020-2039', '2040-2059', '2060-2079', '2080-2099'];
    const labels = ['2014–2024', '2020–2039', '2040–2059', '2060–2079', '2080–2099'];
    const getSeries = (crop, sen, mdl) => {
        const out = [Number(dashData.baseline[crop].ort)];
        donKeys.forEach(dk => { const r = findProjRow(crop, sen, mdl, dk); out.push(r ? Number(r.ort) : null); });
        return out;
    };

    const ds5A = [];
    if (projFilter.senaryo === 'compare') {
        const m = activeMod;
        ds5A.push({ label: `Buğday SSP2-4.5 (${m})`,   data: getSeries('bugday', 'ssp245', m),   borderColor: '#16a34a', borderDash: [6, 4], borderWidth: 3, tension: 0.2 });
        ds5A.push({ label: `Buğday SSP5-8.5 (${m})`,   data: getSeries('bugday', 'ssp585', m),   borderColor: '#14532d', borderWidth: 3.5, tension: 0.2 });
        ds5A.push({ label: `Ayçiçeği SSP2-4.5 (${m})`, data: getSeries('aycicegi', 'ssp245', m), borderColor: '#f59e0b', borderDash: [6, 4], borderWidth: 3, tension: 0.2 });
        ds5A.push({ label: `Ayçiçeği SSP5-8.5 (${m})`, data: getSeries('aycicegi', 'ssp585', m), borderColor: '#dc2626', borderWidth: 3.5, tension: 0.2 });
    } else if (projFilter.model === 'compare' || projFilter.model === 'Topluluk') {
        ds5A.push({ label: 'Buğday Topluluk', data: getSeries('bugday', activeSc, 'Topluluk'), borderColor: '#15803d', borderWidth: 4, tension: 0.2 });
        ds5A.push({ label: 'Buğday CNRM',     data: getSeries('bugday', activeSc, 'CNRM-ESM2-1'), borderColor: '#86efac', borderDash: [3, 3], borderWidth: 2, tension: 0.2 });
        ds5A.push({ label: 'Buğday EC-Earth3',data: getSeries('bugday', activeSc, 'EC-Earth3'), borderColor: '#4ade80', borderDash: [6, 3], borderWidth: 2, tension: 0.2 });
        ds5A.push({ label: 'Buğday MPI-HR',   data: getSeries('bugday', activeSc, 'MPI-ESM1-2-HR'), borderColor: '#bbf7d0', borderWidth: 1.8, tension: 0.2 });
        ds5A.push({ label: 'Ayçiçeği Topluluk', data: getSeries('aycicegi', activeSc, 'Topluluk'), borderColor: '#dc2626', borderWidth: 4, tension: 0.2 });
        ds5A.push({ label: 'Ayçiçeği CNRM',     data: getSeries('aycicegi', activeSc, 'CNRM-ESM2-1'), borderColor: '#fca5a5', borderDash: [3, 3], borderWidth: 2, tension: 0.2 });
        ds5A.push({ label: 'Ayçiçeği EC-Earth3',data: getSeries('aycicegi', activeSc, 'EC-Earth3'), borderColor: '#fdba74', borderDash: [6, 3], borderWidth: 2, tension: 0.2 });
        ds5A.push({ label: 'Ayçiçeği MPI-HR',   data: getSeries('aycicegi', activeSc, 'MPI-ESM1-2-HR'), borderColor: '#fed7aa', borderWidth: 1.8, tension: 0.2 });
    } else {
        ds5A.push({ label: `Buğday (${activeMod})`,   data: getSeries('bugday', activeSc, activeMod),   borderColor: '#15803d', borderWidth: 4, pointRadius: 5, tension: 0.2 });
        ds5A.push({ label: `Ayçiçeği (${activeMod})`, data: getSeries('aycicegi', activeSc, activeMod), borderColor: '#d97706', borderWidth: 4, pointRadius: 5, tension: 0.2 });
    }
    makeChart('c5_traj', 'c5_traj', {
        type: 'line',
        data: { labels, datasets: ds5A },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { min: 52, max: 86, title: { display: true, text: 'Uygunluk Puanı' } } },
            plugins: { tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${fmtTr(ctx.parsed.y, 2)} p` } } }
        }
    });

    // Chart 5B: 3 İklim Modeli Yan Yana Kıyaslama (Seçili Dönem)
    document.getElementById('titleC5Models').textContent = `Seçili Dönemde (${activeDon}) İklim Modelleri Kıyaslaması`;
    const mLabels = ['Mevcut', 'CNRM-ESM2-1', 'EC-Earth3', 'MPI-ESM1-2-HR', 'Topluluk'];
    const barVal = (crop, sen, lbl) => {
        if (lbl === 'Mevcut') return Number(dashData.baseline[crop].ort);
        const r = findProjRow(crop, sen, lbl, activeDon);
        return r ? Number(r.ort) : 0;
    };
    const ds5B = projFilter.senaryo === 'compare'
        ? [
            { label: 'Buğday SSP2-4.5',   data: mLabels.map(l => barVal('bugday', 'ssp245', l)),   backgroundColor: '#4ade80' },
            { label: 'Buğday SSP5-8.5',   data: mLabels.map(l => barVal('bugday', 'ssp585', l)),   backgroundColor: '#15803d' },
            { label: 'Ayçiçeği SSP2-4.5', data: mLabels.map(l => barVal('aycicegi', 'ssp245', l)), backgroundColor: '#fbbf24' },
            { label: 'Ayçiçeği SSP5-8.5', data: mLabels.map(l => barVal('aycicegi', 'ssp585', l)), backgroundColor: '#b91c1c' }
        ]
        : [
            { label: `Buğday (${activeSc.toUpperCase()})`,   data: mLabels.map(l => barVal('bugday', activeSc, l)),   backgroundColor: '#1a9641' },
            { label: `Ayçiçeği (${activeSc.toUpperCase()})`, data: mLabels.map(l => barVal('aycicegi', activeSc, l)), backgroundColor: '#f59e0b' }
        ];
    makeChart('c5_models', 'c5_models', {
        type: 'bar',
        data: { labels: mLabels, datasets: ds5B },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { min: 50, max: 86, title: { display: true, text: 'Ortalama Puan' } } },
            plugins: { tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${fmtTr(ctx.parsed.y, 2)} puan` } } }
        }
    });

    renderProjPhenChart();
    renderProjBotChart();

    document.querySelector('#tblTransition tbody').innerHTML = dashData.transition_matrix_2099.map((r, i) => `
        <tr class="${(i === 2 || i === 5) ? 'row-total' : ''}">
            <td>${r.urun}</td><td>${r.mevcut}</td><td>${r.s1}</td><td>${r.s2}</td><td>${r.s3}</td><td>${r.top}</td><td>${r.not}</td>
        </tr>
    `).join('');

    renderProjTable();
}

// =============================================================================
// SEKME 6: YÖNTEM, ÖRNEK HESAP & SÖZLÜK
// =============================================================================
window.filterGlossary = function () {
    const q = (document.getElementById('glossarySearch').value || '').toLocaleLowerCase('tr-TR').trim();
    document.querySelectorAll('#tblGlossary tbody tr').forEach(tr => {
        tr.style.display = (!q || tr.textContent.toLocaleLowerCase('tr-TR').includes(q)) ? '' : 'none';
    });
};

function renderTabYontem() {
    document.querySelector('#tblSampleT06 tbody').innerHTML = dashData.sample_point_t06.map(r => {
        const cls = r.total ? 'row-total' : (r.sub ? 'row-subtotal' : '');
        return `
            <tr class="${cls}">
                <td>${r.ad}</td><td>${r.w}</td>
                <td>${r.ay_val}</td><td>${r.ay_cls}</td><td>${r.ay_p}</td>
                <td>${r.bu_val}</td><td>${r.bu_cls}</td><td>${r.bu_p}</td>
            </tr>
        `;
    }).join('');

    document.querySelector('#tblGlossary tbody').innerHTML = dashData.glossary.map(g => `
        <tr><td style="font-weight:700;">${g.terim}</td><td>${g.aciklama}</td></tr>
    `).join('');
}

async function initDashboard() {
    try {
        const res = await fetch('data/dashboard_data.json');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        dashData = await res.json();
        renderTabContent('ozet');
    } catch (err) {
        console.error('Dashboard yükleme hatası:', err);
        alert('Dashboard verisi yüklenemedi: ' + err.message);
    }
}

initDashboard();
