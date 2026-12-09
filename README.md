# Trakya Tarımsal Uygunluk ve İklim Değişikliği MKDS (GitHub Pages Yayını)

Bu klasör, TR21 Trakya Bölgesi (Edirne, Kırklareli, Tekirdağ ve komşu Trakya kesimleri) için geliştirilen **AHP Destekli Ekmeklik Buğday ve Yağlık Ayçiçeği Arazi Uygunluk & CMIP6 İklim Projeksiyonu Mekânsal Karar Destek Sisteminin** sunucu/veritabanı gerektirmeyen, tamamen **salt-okunur statik web yayınıdır**.

## İçerik
- **`index.html`**: Etkileşimli Leaflet harita uygulaması (45 aktif istasyon, 283 toprak noktası, 2 km sürekli izobantlar, 15 kriter pop-up karnesi, 98 kuru tarım noktası verim doğrulaması ve 24 CMIP6 iklim projeksiyonu).
- **`dashboard.html`**: Tezin tüm sayısal sonuçlarını, etkileşimli Chart.js grafiklerini, 4×4 hata matrisini ve il bazlı uyum önerilerini tek ekranda sunan **Analiz Dashboard'u**.
- **`data/`**: Veritabanından dışa aktarılmış 62 adet statik JSON dosyası (~19 MB).

---

## GitHub Pages Üzerinde 4 Adımda Yayınlama

1. **GitHub'da Yeni Depo Oluşturun:** GitHub hesabınıza girip **New repository** deyin (ör. `trakya-tarim-mkds`), erişimi **Public** yapın.
2. **Yalnızca Bu Klasörün İçindekileri Yükleyin:** `yayin_github_pages` klasörünün içindeki tüm dosya ve alt klasörleri (`index.html`, `dashboard.html`, `.nojekyll`, `assets/`, `data/`) deponun ana dizinine yükleyin *(veya Git ile `git push` yapın)*.
   > **Not:** `config/`, `api/`, `db/` veya veritabanı yedeklerini GitHub'a yüklemeyin.
3. **GitHub Pages'i Açın:** Depo sayfasında **Settings → Pages** menüsüne girin; **Source** kısmında `Deploy from a branch`, **Branch** olarak `main` ve `/ (root)` seçip **Save** butonuna tıklayın.
4. **Bağlantıları Paylaşın (1–2 dakika içinde aktif olur):**
   - **İnteraktif Harita:** `https://<kullanici-adiniz>.github.io/trakya-tarim-mkds/`
   - **Analiz Dashboard'u:** `https://<kullanici-adiniz>.github.io/trakya-tarim-mkds/dashboard.html`

## Verileri Güncelleme
Yerel bilgisayarınızda XAMPP + PostgreSQL üzerinden yeni bir analiz yaptıktan sonra:
```powershell
C:\xampp\php\php.exe c:\xampp\htdocs\doktora_app\tez_taslak\_araclar\export_github_pages_data.php
```
komutunu çalıştırarak `yayin_github_pages/data/` klasörünü tek seferde güncelleyebilirsiniz.
