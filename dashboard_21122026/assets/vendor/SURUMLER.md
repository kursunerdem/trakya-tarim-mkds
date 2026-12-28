# Yerel Vendor Kütüphaneleri (U5 — Karar 15, Seçenek B)

Bu dizin, daha önce sürümsüz CDN adreslerinden yüklenen tarayıcı kütüphanelerinin **2026-12-15** tarihinde CDN'den çözümlenen birebir aynı sürümlerini (UMD dist kopyalarını) içerir. Hiçbir paket daha yeni bir sürüme yükseltilmemiştir.

## İndirilen Paketler

| Paket | Sürüm | Yerel Dosya | Kaynak Adres | İndirme Tarihi | SHA256 | Lisans | Dosya Türü |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `@turf/turf` | `7.5.1` | `turf@7.5.1/turf.min.js` | `https://unpkg.com/@turf/turf@7.5.1/turf.min.js` (sürümsüz: `https://unpkg.com/@turf/turf/turf.min.js`) | `2026-12-15` | `dba0043584973ce7c0c7e3758ab9a6f9cd30ae7d65e3a97a7931d86f664e92ae` | MIT (`turf@7.5.1/LICENSE`) | UMD |
| `chart.js` | `4.6.3` | `chart.js@4.6.3/chart.umd.min.js` | `https://cdn.jsdelivr.net/npm/chart.js@4.6.3/dist/chart.umd.min.js` (sürümsüz: `https://cdn.jsdelivr.net/npm/chart.js`) | `2026-12-15` | `aa7281a46b2bee72d57d87f710ff7d4e085b6c44681b0eb79556dd2513c96ea8` | MIT (`chart.js@4.6.3/LICENSE.md`) | UMD |
| `shpjs` | `6.2.0` | `shpjs@6.2.0/shp.min.js` | `https://unpkg.com/shpjs@6.2.0/dist/shp.min.js` (sürümsüz: `https://unpkg.com/shpjs@latest/dist/shp.min.js`) | `2026-12-15` | `3380a08babfcc8411e5fa7693a4cc443627e43200b0489c81173a55ff1439ca0` | MIT (`shpjs@6.2.0/license.md`) | UMD |

## `leaflet.markercluster` Hakkında Not (ADIM 2b-d)

- Sürümsüz `https://unpkg.com/leaflet.markercluster/dist/leaflet.markercluster.js` adresi `2.0.0` sürümüne (`/@2.0.0/dist/leaflet.markercluster.js`, ESM — satır 5 `import*as e from"leaflet";`) yönlenmektedir.
- Proje genelindeki JS dosyalarında (`assets/js/` ve `yayin_github_pages/assets/js/`) `markerClusterGroup`, `MarkerClusterGroup` veya `cluster` kümeleme çağrısı **hiç kullanılmamaktadır** (`0` eşleşme).
- ADIM 2b(d) kuralı gereğince `leaflet.markercluster` bu dizine **alınmamış**, yalnızca HTML dosyalarındaki kullanılmayan 3 etiketinin kaldırılması önerilmiştir.

## Kara Kırpma Sınırı (U6 — İŞ 2)

- **Dosya:** `assets/data/kirpma_sinir.geojson` (ve statik yayın kopyası `yayin_github_pages/assets/data/kirpma_sinir.geojson`)
- **Kaynak:** Natural Earth 1:10m Physical Land (`ne_10m_land.geojson`) — `https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_land.geojson`
- **İndirme Tarihi:** `2026-12-15`
- **Lisans:** Public Domain
- **İşlem:** Trakya çalışma çerçevesine (`[25.8, 40.0, 29.2, 42.3]`, WGS84 EPSG:4326) göre kesilmiş, 283 toprak noktasına ≤ 500 m içinde dokunan kara kütlesi seçilip `ST_SimplifyPreserveTopology(..., 0.0008)` (~70–90 m tolerans) ile sadeleştirilmiştir (`ST_Polygon`, 326 köşe, `6.715 B`).
- **SHA256 (`kirpma_sinir.geojson`):** `569a6c1906d58bb8cbc068ca3db194c3ca2a4e2c29deeb4c5e4d90020ce5d5f5`
- **283 Nokta Kapsamı:** `280/283` tam içinde; yalnızca 3 kıyı noktası Natural Earth 1:10m kıyı genellemesi nedeniyle 106–298 m dışta (`id=17 Ç22: 173,0 m`, `id=143 K16: 106,1 m`, `id=276 T78: 297,7 m`), **`283/283` ≤ 500 m içinde** (noktalar kırpılmaz, haritada tümü görünür kalır).

## Sınıf Renk Paleti (QGIS Şablonuyla Ortak)

| Sınıf | Puan Aralığı | Açıklama | Hex Renk |
| :--- | :--- | :--- | :--- |
| `S1` | `80 – 100` | Çok uygun | `#1a9641` |
| `S2` | `60 – 80` | Orta uygun | `#a6d96a` |
| `S3` | `40 – 60` | Az uygun | `#fdae61` |
| `N1` | `20 – 40` | Uygun değil | `#d7191c` |
| `N2` | `0 – 20` | Hiç uygun değil | `#8B0000` |
