window.currentPage = 1;
let totalPages = 1;
window.isViewingDetail = false; 

// Fungsi untuk membuang tag HTML pada teks pratinjau pendek
function stripHtml(html) {
    let tmp = document.createElement("DIV");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
}

document.addEventListener('DOMContentLoaded', function() {
    // ==== Cek URL saat website pertama direfresh/dimuat (Membaca Judul) ====
    const urlParams = new URLSearchParams(window.location.search);
    const viewSlug = urlParams.get('view');
    
    if (viewSlug && window.location.pathname === '/kegiatan') {
        const detailId = viewSlug.split('-').pop(); // Ambil ID dari bagian paling belakang
        loadKegiatanDetail(detailId);
    } else {
        loadKegiatan();
    }
    
    document.getElementById('kegiatanSearch').addEventListener('input', searchKegiatan);
});

async function loadKegiatan(page = 1) {
    window.isViewingDetail = false; 
    const data = await APIClient.get(`/kegiatan?page=${page}`);
    
    if (data.success) {
        window.currentPage = data.page;
        totalPages = data.pages;
        
        const container = document.getElementById('kegiatanContainer');
        
        if (data.data.length === 0) {
            container.innerHTML = '<p style="grid-column: 1/-1; text-align: center;">Tidak ada kegiatan ditemukan</p>';
        } else {
            container.innerHTML = data.data.map(kegiatan => {
                // ==== BUAT SLUG JUDUL UNTUK URL ====
                // Merubah "Rapat Tahunan 2026!" menjadi "rapat-tahunan-2026-id123"
                const slugJudul = kegiatan.judul.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/[\s-]+/g, '-');
                const slug = `${slugJudul}-${kegiatan.id}`;

                return `
                <div class="kegiatan-article">
                    <img src="${kegiatan.gambar[0] || 'https://via.placeholder.com/300x250'}" alt="${kegiatan.judul}" class="kegiatan-article-image">
                    <div class="kegiatan-article-body" style="overflow: hidden;">
                        <h2 style="word-wrap: break-word; word-break: break-word;">${kegiatan.judul}</h2>
                        <div class="kegiatan-article-meta">
                            <span><i class="fas fa-calendar"></i> ${new Date(kegiatan.tanggal).toLocaleDateString('id-ID')}</span>
                            <span style="margin-left: 1rem;"><i class="fas fa-map-marker-alt"></i> ${kegiatan.lokasi}</span>
                        </div>
                        <p class="kegiatan-article-text" style="word-wrap: break-word; word-break: break-word; overflow-wrap: break-word;">${stripHtml(kegiatan.deskripsi).substring(0, 200)}...</p>
                        
                        <a href="#" onclick="viewKegiatanDetail(event, '${kegiatan.id}', '${slug}')" class="btn-read-more">Baca Selengkapnya</a>
                    </div>
                </div>
                `;
            }).join('');
        }
        updatePagination();
    }
}

// ==== FUNGSI BACA SELENGKAPNYA (Mencatat Judul di URL) ====
window.viewKegiatanDetail = function(e, id, slug) {
    e.preventDefault();
    history.pushState({ menu: 'kegiatan', detailId: id }, '', `/kegiatan?view=${slug}`);
    loadKegiatanDetail(id);
};

async function loadKegiatanDetail(id) {
    window.isViewingDetail = true; 
    const data = await APIClient.get(`/kegiatan/${id}`);
    
    if (data.success) {
        const kegiatan = data.data;
        const container = document.getElementById('kegiatanContainer');
        
        const imageHTML = kegiatan.gambar.length > 0 
            ? kegiatan.gambar.map(img => `<img src="${img}" alt="Foto kegiatan" style="max-width: 100%; margin: 1rem 0; border-radius: 8px;">`).join('')
            : '';
        
        container.innerHTML = `
            <div style="max-width: 800px; margin: 0 auto; width: 100%; overflow: hidden;">
                <button onclick="kembaliKeDaftar()" style="background: var(--primary); color: white; padding: 0.6rem 1.2rem; border: none; border-radius: 8px; cursor: pointer; margin-bottom: 2rem; font-weight: 600; display: inline-flex; align-items: center; gap: 8px;">
                    <i class="fas fa-arrow-left"></i> Kembali ke Daftar
                </button>
                
                <h2 style="word-wrap: break-word; word-break: break-word;">${kegiatan.judul}</h2>
                
                <div class="kegiatan-article-meta" style="margin: 1rem 0; font-size: 0.9rem; color: #64748b;">
                    <span><i class="fas fa-calendar"></i> ${new Date(kegiatan.tanggal).toLocaleDateString('id-ID')}</span>
                    <span style="margin-left: 1rem;"><i class="fas fa-map-marker-alt"></i> ${kegiatan.lokasi}</span>
                </div>
                
                ${imageHTML}
                
                <div style="line-height: 1.8; color: #334155; margin-top: 20px; font-size: 1rem; word-wrap: break-word; word-break: break-word; overflow-wrap: break-word; width: 100%;">
                    ${kegiatan.deskripsi}
                </div>
            </div>
        `;
        document.getElementById('paginationContainer').innerHTML = '';
    }
}

// ==== FUNGSI KEMBALI KE DAFTAR ====
window.kembaliKeDaftar = function() {
    history.pushState({ menu: 'kegiatan' }, '', `/kegiatan`);
    loadKegiatan(window.currentPage);
};

function updatePagination() {
    const container = document.getElementById('paginationContainer');
    container.innerHTML = '';
    for (let i = 1; i <= totalPages; i++) {
        const button = document.createElement('button');
        button.textContent = i;
        button.className = i === currentPage ? 'active' : '';
        button.onclick = () => loadKegiatan(i);
        container.appendChild(button);
    }
}

function searchKegiatan() {
    const searchTerm = document.getElementById('kegiatanSearch').value.toLowerCase();
    const articles = document.querySelectorAll('.kegiatan-article');
    articles.forEach(article => {
        const text = article.textContent.toLowerCase();
        article.style.display = text.includes(searchTerm) ? 'grid' : 'none';
    });
}

let kegiatanRefreshInterval = null;
function startKegiatanRefresh() {
    if (kegiatanRefreshInterval) clearInterval(kegiatanRefreshInterval);
    kegiatanRefreshInterval = setInterval(() => {
        const kegiatanSection = document.getElementById('kegiatan');
        if (kegiatanSection && kegiatanSection.classList.contains('active') && !window.isViewingDetail) {
            loadKegiatan(window.currentPage);
        }
    }, 5000); 
}
startKegiatanRefresh();