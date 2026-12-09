// =============================================================================
// ANALİZ DASHBOARD'U MODÜLÜ - assets/js/dashboard.js
// =============================================================================
let dashData = null;
let selectedScenario = 'ssp585';
let selectedValCrop = 'bugday';
let selectedSensMode = 'radius';

const charts = {};

function fmtTr(val, dec = 2) {
    const num = Number(val);
    if (!Number.isFinite(num)) return String(val ?? '-');
    return num.toLocaleString('tr-TR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
}

function destroyChart(key) {
    if (charts[key]) {
        charts[key].destroy();
        charts[key] = null;
    }
}

window.setScenario = function (sc) {
    selectedScenario = sc;
    document.getElementById('btnSsp585').classList.toggle('active', sc === 'ssp585');
    document.getElementById('btnSsp245').classList.toggle('active', sc === 'ssp245');
    updateHeroKpis();
    renderClassShareChart();
    renderTrajectoryChart();
};

window.setValCrop = function (crop) {
    selectedValCrop = crop;
    document.getElementById('btnCropBugday').classList.toggle('active', crop === 'bugday');
    document.getElementById('btnCropAycicegi').classList.toggle('active', crop === 'aycicegi');
    renderValidationAndPenalty();
};

window.setSensMode = function (mode) {
    selectedSensMode = mode;
    document.getElementById('btnSensRadius').classList.toggle('active', mode === 'radius');
    document.getElementById('btnSensAhp').classList.toggle('active', mode === 'ahp');
    renderSensitivityChart();
};

function updateHeroKpis() {
    const buEns = dashData.projections.bugday_ensemble.find(x => x.senaryo === selectedScenario && x.donem === '2080-2099');
    const ayEns = dashData.projections.aycicegi_ensemble.find(x => x.senaryo === selectedScenario && x.donem === '2080-2099');
    const buBase = dashData.baseline.bugday;
    const ayBase = dashData.baseline.aycicegi;
    const scLabel = selectedScenario === 'ssp585' ? 'SSP5-8.5' : 'SSP2-4.5';

    document.getElementById('kpiBuLabel').textContent = `Buğday (Mevcut → 2099 ${scLabel})`;
    document.getElementById('kpiBuVal').textContent = `${fmtTr(buBase.ort, 2)} → ${fmtTr(buEns.ort, 2)}`;
    const buChgPct = (((Number(buEns.s1) - Number(buBase.s1)) / Number(buBase.s1)) * 100);
    document.getElementById('kpiBuNote').textContent = `S1: ${buBase.s1} → ${buEns.s1} nokta (${fmtTr(buChgPct, 1)}%)`;

    document.getElementById('kpiAyLabel').textContent = `Ayçiçeği (Mevcut → 2099 ${scLabel})`;
    document.getElementById('kpiAyVal').textContent = `${fmtTr(ayBase.ort, 2)} → ${fmtTr(ayEns.ort, 2)}`;
    const ayChgPct = (((Number(ayEns.s3) - Number(ayBase.s3)) / Number(ayBase.s3)) * 100);
    document.getElementById('kpiAyNote').textContent = `S3: ${ayBase.s3} → ${ayEns.s3} nokta (+${fmtTr(ayChgPct, 1)}%)`;
}

function renderClassShareChart() {
    destroyChart('classShare');
    const scLabel = selectedScenario === 'ssp585' ? 'SSP5-8.5 (Yüksek Emisyon)' : 'SSP2-4.5 (Orta Emisyon)';
    document.getElementById('subChart1').textContent = `283 örnekleme noktasında Mevcut (2014–2024) ve 2080–2099 ${scLabel} sınıf payları`;

    const bu2059 = dashData.projections.bugday_ensemble.find(x => x.senaryo === selectedScenario && x.donem === '2040-2059');
    const bu2099 = dashData.projections.bugday_ensemble.find(x => x.senaryo === selectedScenario && x.donem === '2080-2099');
    const ay2059 = dashData.projections.aycicegi_ensemble.find(x => x.senaryo === selectedScenario && x.donem === '2040-2059');
    const ay2099 = dashData.projections.aycicegi_ensemble.find(x => x.senaryo === selectedScenario && x.donem === '2080-2099');

    const groups = [
        { lbl: 'Buğday Mevcut', d: dashData.baseline.bugday },
        { lbl: 'Buğday 2040–59', d: bu2059 },
        { lbl: 'Buğday 2080–99', d: bu2099 },
        { lbl: 'Ayçiçeği Mevcut', d: dashData.baseline.aycicegi },
        { lbl: 'Ayçiçeği 2040–59', d: ay2059 },
        { lbl: 'Ayçiçeği 2080–99', d: ay2099 }
    ];

    const toPct = (n) => Number(((Number(n) / 283) * 100).toFixed(1));
    charts.classShare = new Chart(document.getElementById('chartClassShare'), {
        type: 'bar',
        data: {
            labels: groups.map(g => g.lbl),
            datasets: [
                { label: 'S1: Yüksek Uygun', data: groups.map(g => toPct(g.d.s1)), raw: groups.map(g => g.d.s1), backgroundColor: '#1a9641' },
                { label: 'S2: Orta Uygun',   data: groups.map(g => toPct(g.d.s2)), raw: groups.map(g => g.d.s2), backgroundColor: '#a6d96a' },
                { label: 'S3: Düşük Uygun',  data: groups.map(g => toPct(g.d.s3)), raw: groups.map(g => g.d.s3), backgroundColor: '#fdae61' }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: { stacked: true },
                y: { stacked: true, max: 100, ticks: { callback: v => '%' + v } }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: (ctx) => {
                            const n = ctx.dataset.raw[ctx.dataIndex];
                            return `${ctx.dataset.label}: ${n} nokta (%${fmtTr(ctx.parsed.y, 1)})`;
                        }
                    }
                }
            }
        }
    });
}

function renderTrajectoryChart() {
    destroyChart('traj');
    const scLabel = selectedScenario === 'ssp585' ? 'SSP5-8.5 (Yüksek Emisyon)' : 'SSP2-4.5 (Orta Emisyon)';
    document.getElementById('subChart2').textContent = `${scLabel} altında 3 GCM (CNRM, EC-Earth3, MPI) ve Topluluk Ortalaması puan seyri`;

    const donemKeys = ['2020-2039', '2040-2059', '2060-2079', '2080-2099'];
    const labels = ['2014–2024', '2020–2039', '2040–2059', '2060–2079', '2080–2099'];

    const seriesFor = (baseOrt, ensArr, modArr, mdl) => {
        const out = [Number(baseOrt)];
        donemKeys.forEach(dk => {
            const found = mdl === 'Topluluk'
                ? ensArr.find(x => x.senaryo === selectedScenario && x.donem === dk)
                : modArr.find(x => x.senaryo === selectedScenario && x.model === mdl && x.donem === dk);
            out.push(found ? Number(found.ort) : null);
        });
        return out;
    };

    const buBase = dashData.baseline.bugday.ort;
    const ayBase = dashData.baseline.aycicegi.ort;

    charts.traj = new Chart(document.getElementById('chartTraj'), {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label: 'Buğday Topluluk Ort.',
                    data: seriesFor(buBase, dashData.projections.bugday_ensemble, dashData.projections.bugday_models, 'Topluluk'),
                    borderColor: '#1a9641', backgroundColor: '#1a9641', borderWidth: 3.5, tension: 0.2, pointRadius: 5
                },
                {
                    label: 'Buğday EC-Earth3',
                    data: seriesFor(buBase, dashData.projections.bugday_ensemble, dashData.projections.bugday_models, 'EC-Earth3'),
                    borderColor: '#86efac', borderDash: [4, 4], borderWidth: 1.8, tension: 0.2, pointRadius: 2
                },
                {
                    label: 'Buğday CNRM-ESM2-1',
                    data: seriesFor(buBase, dashData.projections.bugday_ensemble, dashData.projections.bugday_models, 'CNRM-ESM2-1'),
                    borderColor: '#4ade80', borderDash: [2, 3], borderWidth: 1.8, tension: 0.2, pointRadius: 2
                },
                {
                    label: 'Ayçiçeği Topluluk Ort.',
                    data: seriesFor(ayBase, dashData.projections.aycicegi_ensemble, dashData.projections.aycicegi_models, 'Topluluk'),
                    borderColor: '#d97706', backgroundColor: '#d97706', borderWidth: 3.5, tension: 0.2, pointRadius: 5
                },
                {
                    label: 'Ayçiçeği CNRM-ESM2-1',
                    data: seriesFor(ayBase, dashData.projections.aycicegi_ensemble, dashData.projections.aycicegi_models, 'CNRM-ESM2-1'),
                    borderColor: '#fca5a5', borderDash: [2, 3], borderWidth: 1.8, tension: 0.2, pointRadius: 2
                },
                {
                    label: 'Ayçiçeği EC-Earth3',
                    data: seriesFor(ayBase, dashData.projections.aycicegi_ensemble, dashData.projections.aycicegi_models, 'EC-Earth3'),
                    borderColor: '#fdba74', borderDash: [4, 4], borderWidth: 1.8, tension: 0.2, pointRadius: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { min: 52, max: 86, title: { display: true, text: 'Uygunluk Puanı (0–100)' } }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: ctx => `${ctx.dataset.label}: ${fmtTr(ctx.parsed.y, 2)} puan`
                    }
                }
            }
        }
    });
}

function renderProvincialChart() {
    destroyChart('prov');
    const rows = dashData.provincial_compare;
    charts.prov = new Chart(document.getElementById('chartProvincial'), {
        type: 'bar',
        data: {
            labels: rows.map(r => r.bolge),
            datasets: [
                { label: 'Ayçiçeği Mevcut',    data: rows.map(r => Number(r.ay_mevcut)), backgroundColor: '#f59e0b' },
                { label: 'Ayçiçeği 2080–2099', data: rows.map(r => Number(r.ay_2099)),   backgroundColor: '#b45309' },
                { label: 'Buğday Mevcut',      data: rows.map(r => Number(r.bu_mevcut)), backgroundColor: '#22c55e' },
                { label: 'Buğday 2080–2099',   data: rows.map(r => Number(r.bu_2099)),   backgroundColor: '#15803d' }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { min: 45, max: 88, title: { display: true, text: 'Ortalama Puan' } } },
            plugins: {
                tooltip: {
                    callbacks: { label: ctx => `${ctx.dataset.label}: ${fmtTr(ctx.parsed.y, 2)} puan` }
                }
            }
        }
    });
}

function renderSeasonalChart() {
    destroyChart('seasonal');
    const models = ['EC-Earth3', 'CNRM-ESM2-1', 'MPI-ESM1-2-HR'];
    const getVal = (m, s) => {
        const f = dashData.seasonal_precip_ssp585_2099.find(x => x.model === m && x.mevsim === s);
        return f ? Number(f.degisim_pct) : 0;
    };
    charts.seasonal = new Chart(document.getElementById('chartSeasonal'), {
        type: 'bar',
        data: {
            labels: models,
            datasets: [
                { label: 'Kış (Aralık–Mart)',     data: models.map(m => getVal(m, 'kis')),      backgroundColor: '#2563eb' },
                { label: 'İlkbahar (Nisan–Mayıs)', data: models.map(m => getVal(m, 'ilkbahar')), backgroundColor: '#0d9488' },
                { label: 'Yaz (Haziran–Temmuz)',   data: models.map(m => getVal(m, 'yaz')),      backgroundColor: '#dc2626' }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { min: -65, max: 15, ticks: { callback: v => '%' + v } } },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: ctx => `${ctx.dataset.label}: ${ctx.parsed.y > 0 ? '+' : ''}%${fmtTr(ctx.parsed.y, 1)}`
                    }
                }
            }
        }
    });
}

function renderAhpChart() {
    destroyChart('ahp');
    const weights = dashData.ahp_weights;
    const grpClr = {
        'İklim (Sıcaklık)': '#dc2626',
        'İklim (Yağış)':    '#2563eb',
        'Toprak':           '#8d6e63',
        'Topografya':       '#16a34a'
    };
    charts.ahp = new Chart(document.getElementById('chartAhp'), {
        type: 'bar',
        data: {
            labels: weights.map((w, i) => `${i + 1}. ${w.ad}`),
            datasets: [{
                label: 'Küresel Önem Ağırlığı (%)',
                data: weights.map(w => Number(w.pct)),
                backgroundColor: weights.map(w => grpClr[w.grup] || '#64748b')
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            scales: { x: { max: 25, ticks: { callback: v => '%' + v } } },
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: ctx => `${weights[ctx.dataIndex].grup}: %${fmtTr(ctx.parsed.x, 2)}`
                    }
                }
            }
        }
    });
}

function renderValidationAndPenalty() {
    destroyChart('penalty');
    const isBu = selectedValCrop === 'bugday';
    const cropName = isBu ? 'Buğday' : 'Ayçiçeği';
    const penArr = dashData.penalty_breakdown[selectedValCrop];
    const vObj = dashData.verim_dashboard[selectedValCrop];

    document.getElementById('titleVal6').textContent = `6. 98 Nokta Kriter Ceza Teşhisi & 4×4 Hata Matrisi (${cropName})`;
    document.getElementById('subVal6').textContent = isBu
        ? 'Buğday: Ort. toplam ceza -18,54 p · YFS ve OM muhafazakâr sapmayı belirler'
        : 'Ayçiçeği: Ort. toplam ceza -36,51 p · YFS 98/98 noktada sabit -16,04 p ceza yazar';

    charts.penalty = new Chart(document.getElementById('chartPenalty'), {
        type: 'bar',
        data: {
            labels: penArr.map(p => `${p.kod} (${p.ad})`),
            datasets: [
                { label: 'Gerçek > Model (G > M)', data: penArr.map(p => -Number(p.gm)), backgroundColor: '#dc2626' },
                { label: 'Tam Uyum Grubu',         data: penArr.map(p => -Number(p.tam)), backgroundColor: '#2563eb' }
            ]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            scales: { x: { min: -18, max: 0, title: { display: true, text: 'Ortalama Puan Kaybı' } } },
            plugins: {
                tooltip: {
                    callbacks: { label: ctx => `${ctx.dataset.label}: ${fmtTr(ctx.parsed.x, 2)} puan` }
                }
            }
        }
    });

    if (vObj && vObj.matrix) {
        document.getElementById('valKpiInline').innerHTML =
            `<b>Tam Uyum:</b> %${fmtTr(vObj.oa_pct, 2)} (${vObj.tam_uyum_n}/${vObj.n}) &nbsp;|&nbsp; ` +
            `<b>±1 Komşu:</b> %${fmtTr(vObj.komsu_pct, 1)} &nbsp;|&nbsp; ` +
            `<b>Pearson r:</b> ${fmtTr(vObj.pearson_r, 4)} &nbsp;|&nbsp; ` +
            `<b>G&gt;M:</b> ${vObj.gercek_yukari_n} &nbsp;|&nbsp; <b>G&lt;M:</b> ${vObj.gercek_asagi_n}`;

        const cls = vObj.matrix.classes || ['S1', 'S2', 'S3', 'N'];
        const counts = vObj.matrix.counts || {};
        const rTot = vObj.matrix.row_totals || {};
        const cTot = vObj.matrix.col_totals || {};
        const rPct = vObj.matrix.row_match_pct || {};

        let html = `<table class="dash-table matrix-table"><thead><tr><th>M \\ G</th>`;
        cls.forEach(c => { html += `<th>${c}</th>`; });
        html += `<th>Top.</th><th>Uyum</th></tr></thead><tbody>`;
        cls.forEach((rc, ri) => {
            html += `<tr><td style="font-weight:700;background:#f8fafc;">${rc}</td>`;
            cls.forEach((cc, ci) => {
                const v = (counts[rc] && counts[rc][cc] !== undefined) ? counts[rc][cc] : 0;
                const bg = (ri === ci && v > 0) ? '#dcfce7' : ((ri > ci && v > 0) ? '#dbeafe' : ((ri < ci && v > 0) ? '#fee2e2' : '#fff'));
                html += `<td style="background:${bg};font-weight:${ri === ci ? '700' : '400'};">${v}</td>`;
            });
            const pStr = rPct[rc] !== null && rPct[rc] !== undefined ? `%${fmtTr(rPct[rc], 1)}` : '—';
            html += `<td style="font-weight:700;background:#f8fafc;">${rTot[rc] ?? 0}</td><td>${pStr}</td></tr>`;
        });
        html += `<tr style="background:#f1f5f9;font-weight:700;"><td>Top.</td>`;
        cls.forEach(cc => { html += `<td>${cTot[cc] ?? 0}</td>`; });
        html += `<td>${vObj.n}</td><td style="color:#15803d;">%${fmtTr(vObj.oa_pct, 1)}</td></tr></tbody></table>`;
        document.getElementById('valMatrixWrap').innerHTML = html;
    }
}

function renderClimate10yChart() {
    destroyChart('clim10y');
    const rows = dashData.climate_yearly;
    charts.clim10y = new Chart(document.getElementById('chartClimate10y'), {
        data: {
            labels: rows.map(r => Number(r.yil) === 2024 ? '2024*' : String(r.yil)),
            datasets: [
                {
                    type: 'bar',
                    label: 'Yıllık Toplam Yağış (mm)',
                    data: rows.map(r => Number(r.ort_yagis)),
                    backgroundColor: rows.map(r => Number(r.yil) === 2024 ? '#93c5fd' : '#3b82f6'),
                    yAxisID: 'yRain',
                    order: 2
                },
                {
                    type: 'line',
                    label: 'Ortalama Sıcaklık (°C)',
                    data: rows.map(r => Number(r.ort_sicaklik)),
                    borderColor: '#dc2626',
                    backgroundColor: '#dc2626',
                    borderWidth: 3,
                    pointRadius: 4,
                    yAxisID: 'yTemp',
                    order: 1
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                yRain: { type: 'linear', position: 'left', min: 0, max: 900, title: { display: true, text: 'Yağış (mm)' } },
                yTemp: { type: 'linear', position: 'right', min: 13, max: 17.5, grid: { drawOnChartArea: false }, title: { display: true, text: 'Sıcaklık (°C)' } }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: (ctx) => {
                            const r = rows[ctx.dataIndex];
                            if (ctx.datasetIndex === 0) return `Yağış: ${fmtTr(ctx.parsed.y, 1)} mm (n=${r.ist_sayisi} ist.)`;
                            return `Sıcaklık: ${fmtTr(ctx.parsed.y, 2)} °C (≥35°C: ${fmtTr(r.ort_gun_35, 1)} gün)`;
                        }
                    }
                }
            }
        }
    });
}

function renderSensitivityChart() {
    destroyChart('sens');
    if (selectedSensMode === 'radius') {
        document.getElementById('subChart8').textContent = '0,5–15 km arama yarıçapı duyarlılığı — 5 km Referans en yüksek kapsama + yerel dengeyi sağlar';
        const rad = dashData.radius_sensitivity;
        charts.sens = new Chart(document.getElementById('chartSensitivity'), {
            data: {
                labels: rad.map(r => r.r),
                datasets: [
                    { type: 'bar', label: 'Buğday Doğrudan Kapsama (%)', data: rad.map(r => r.bu_cov), backgroundColor: '#60a5fa', yAxisID: 'yCov' },
                    { type: 'bar', label: 'Ayçiçeği Doğrudan Kapsama (%)', data: rad.map(r => r.ay_cov), backgroundColor: '#fbbf24', yAxisID: 'yCov' },
                    { type: 'line', label: 'Ayçiçeği Korelasyon (r)', data: rad.map(r => r.ay_r), borderColor: '#b91c1c', backgroundColor: '#b91c1c', borderWidth: 3, yAxisID: 'yR' },
                    { type: 'line', label: 'Buğday Korelasyon (r)', data: rad.map(r => r.bu_r), borderColor: '#1d4ed8', backgroundColor: '#1d4ed8', borderWidth: 3, yAxisID: 'yR' }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    yCov: { type: 'linear', position: 'left', min: 0, max: 110, ticks: { callback: v => '%' + v } },
                    yR: { type: 'linear', position: 'right', min: 0.1, max: 0.36, grid: { drawOnChartArea: false }, title: { display: true, text: 'Pearson r' } }
                }
            }
        });
    } else {
        document.getElementById('subChart8').textContent = 'W0–W5 ağırlık senaryolarında FAO sınıf koruma oranı (%) ve ortalama puan kararlılığı';
        const ahpS = dashData.ahp_sensitivity;
        charts.sens = new Chart(document.getElementById('chartSensitivity'), {
            type: 'bar',
            data: {
                labels: ahpS.map(a => a.sen),
                datasets: [
                    { label: 'Buğday Sınıf Koruma (%)', data: ahpS.map(a => a.bu_kor), backgroundColor: '#16a34a' },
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
                            label: (ctx) => {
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
}

function renderTables() {
    const execBody = document.querySelector('#tblExecSummary tbody');
    execBody.innerHTML = dashData.executive_summary.map(r => `
        <tr>
            <td style="font-weight:700;">${r.boyut}</td>
            <td>${r.bugday}</td>
            <td>${r.aycicegi}</td>
            <td style="color:#475569;">${r.yorum}</td>
        </tr>
    `).join('');

    const provBody = document.querySelector('#tblProvincial tbody');
    provBody.innerHTML = dashData.provincial_detail.map(r => {
        const badgeCls = r.risk.includes('Çok') ? 'b-high' : (r.risk.includes('Yüksek') || r.risk.includes('Orta-Yüksek') ? 'b-med' : 'b-low');
        const ayDeltaStr = (r.ay_delta > 0 ? '+' : '') + fmtTr(r.ay_delta, 2);
        const buDeltaStr = (r.bu_delta > 0 ? '+' : '') + fmtTr(r.bu_delta, 2);
        return `
            <tr>
                <td style="font-weight:700;">${r.bolge} (${r.n})</td>
                <td><b>${fmtTr(r.ay_mevcut, 2)}</b> → <b>${fmtTr(r.ay_2099, 2)}</b> (${ayDeltaStr})<br><span style="color:#64748b;font-size:11px;">${r.ay_mevcut_cls} → ${r.ay_2099_cls}</span></td>
                <td><b>${fmtTr(r.bu_mevcut, 2)}</b> → <b>${fmtTr(r.bu_2099, 2)}</b> (${buDeltaStr})<br><span style="color:#64748b;font-size:11px;">${r.bu_mevcut_cls} → ${r.bu_2099_cls}</span></td>
                <td><span class="badge ${badgeCls}">${r.risk}</span></td>
                <td><b>${r.strateji}:</b> ${r.eylem}</td>
            </tr>
        `;
    }).join('');

    const glBody = document.querySelector('#tblGlossary tbody');
    glBody.innerHTML = dashData.glossary.map(g => `
        <tr><td style="font-weight:700;">${g.terim}</td><td>${g.aciklama}</td></tr>
    `).join('');
}

async function initDashboard() {
    try {
        const res = await fetch('data/dashboard_data.json');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        dashData = await res.json();
        updateHeroKpis();
        renderClassShareChart();
        renderTrajectoryChart();
        renderProvincialChart();
        renderSeasonalChart();
        renderAhpChart();
        renderValidationAndPenalty();
        renderClimate10yChart();
        renderSensitivityChart();
        renderTables();
    } catch (err) {
        console.error('Dashboard yükleme hatası:', err);
        alert('Dashboard verisi yüklenemedi: ' + err.message);
    }
}

initDashboard();
