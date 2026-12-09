// =============================================================================
// API MODÜLÜ - assets/js/api.js
// =============================================================================

const Api = {
    showLoader() {
        const loader = document.getElementById('loader');
        if (loader) loader.style.display = 'flex';
    },
    
    hideLoader() {
        const loader = document.getElementById('loader');
        if (loader) loader.style.display = 'none';
    },

    showError(mesaj, detay = '') {
        const tam = detay ? `${mesaj}\n\nDetay: ${detay}` : mesaj;
        alert(tam);
        console.error('[HATA]', mesaj, detay);
    },

    async request(url, options = {}) {
        this.showLoader();
        try {
            // Disable cache for GET requests by appending a timestamp
            if (!options.method || options.method === 'GET') {
                url += (url.includes('?') ? '&' : '?') + 't=' + Date.now();
            }
            
            const response = await fetch(url, options);
            if (!response.ok) throw new Error(`HTTP Hata: ${response.status}`);
            
            const result = await response.json();
            return result;
        } catch (err) {
            console.error('API İsteği Başarısız:', err);
            this.showError('İşlem sırasında bir hata oluştu.', err.message);
            throw err; 
        } finally {
            this.hideLoader();
        }
    },

    async get(url) {
        return this.request(url, { method: 'GET' });
    },

    async post(url, data) {
        return this.request(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
    }
};

// Global kullanım için (Eski fonksiyonların kırılmaması adına yönlendirmeler)
window.showLoader = () => Api.showLoader();
window.hideLoader = () => Api.hideLoader();
window.showError = (m, d) => Api.showError(m, d);
