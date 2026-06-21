window.currentPage = 1;
let totalPages = 1;
window.isViewingDetail = false; 

let allKegiatan = [];
let filteredKegiatan = [];
const KEGIATAN_PAGE_LIMIT = 6;

function stripHtml(html) {
    let tmp = document.createElement("DIV");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
}

document.addEventListener('DOMContentLoaded', function() {
    const urlParams = new URLSearchParams(window.location.search);
    const viewSlug = urlParams.get('view');
    window.currentPage = parseInt(urlParams.get('page')) || 1;
    
    if (viewSlug && window.location.pathname === '/kegiatan') {
        const detailId = viewSlug.split('-').pop();
        loadKegiatanDetail(detailId);
    } else {
        loadKegiatanData();
    }
    
    document.getElementById('kegiatanSearch').addEventListener('input', function() {
        const query = this.value.toLowerCase();
        filteredKegiatan = allKegiatan.filter(keg => 
            keg.judul.toLowerCase().includes(query) || 
            keg.lokasi.toLowerCase().includes(query) ||
            (keg.deskripsi && stripHtml(keg.deskripsi).toLowerCase().includes(query))
        );
        window.currentPage = 1;
        window.renderKegiatan();
    });
});

async function loadKegiatanData() {
    window.isViewingDetail = false; 
    const data = await APIClient.get(`/kegiatan?limit=500`); 
    
    if (data.success) {
        allKegiatan = data.data;
        
        const query = document.getElementById('kegiatanSearch').value.toLowerCase();
        filteredKegiatan = allKegiatan.filter(keg => 
            keg.judul.toLowerCase().includes(query) || 
            keg.lokasi.toLowerCase().includes(query) ||
            (keg.deskripsi && stripHtml(keg.deskripsi).toLowerCase().includes(query))
        );
        
        window.renderKegiatan();
    }
}

// ==== DIEKSPOS KE GLOBAL ====
window.renderKegiatan = function() {
    const container = document.getElementById('kegiatanContainer');
    
    if (filteredKegiatan.length === 0) {
        container.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: #64748b;">Tidak ada kegiatan ditemukan</p>';
        document.getElementById('paginationContainer').innerHTML = '';
        return;
    }

    totalPages = Math.ceil(filteredKegiatan.length / KEGIATAN_PAGE_LIMIT);
    if (window.currentPage > totalPages) window.currentPage = totalPages;

    const startIdx = (window.currentPage - 1) * KEGIATAN_PAGE_LIMIT;
    const endIdx = startIdx + KEGIATAN_PAGE_LIMIT;
    const paginatedItems = filteredKegiatan.slice(startIdx, endIdx);

    container.innerHTML = paginatedItems.map(kegiatan => {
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

    updatePagination();
}

window.viewKegiatanDetail = function(e, id, slug) {
    e.preventDefault();
    history.pushState({ menu: 'kegiatan', detailId: id }, '', `/kegiatan?view=${slug}`);
    loadKegiatanDetail(id);
};

async function loadKegiatanDetail(id) {
    window.isViewingDetail = true; 
    
    const searchBox = document.querySelector('#kegiatan .filter-box');
    if (searchBox) searchBox.style.display = 'none';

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

window.kembaliKeDaftar = function() {
    window.isViewingDetail = false;
    // ==== PERBAIKAN: Ingat halaman terakhir saat ditekan "Back" ====
    history.pushState({ menu: 'kegiatan' }, '', `/kegiatan?page=${window.currentPage}`);
    
    const searchBox = document.querySelector('#kegiatan .filter-box');
    if (searchBox) searchBox.style.display = 'block';

    window.renderKegiatan();
};

function updatePagination() {
    const container = document.getElementById('paginationContainer');
    if (totalPages <= 1) {
        container.innerHTML = '';
        return;
    }

    let html = `<button onclick="changeKegiatanPage(${window.currentPage - 1})" ${window.currentPage === 1 ? 'disabled' : ''}>&laquo; Prev</button>`;
    
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= window.currentPage - 1 && i <= window.currentPage + 1)) {
            html += `<button class="${i === window.currentPage ? 'active' : ''}" onclick="changeKegiatanPage(${i})">${i}</button>`;
        } else if (i === window.currentPage - 2 || i === window.currentPage + 2) {
            html += `<span style="padding: 0.4rem; color: #64748b;">...</span>`;
        }
    }
    
    html += `<button onclick="changeKegiatanPage(${window.currentPage + 1})" ${window.currentPage === totalPages ? 'disabled' : ''}>Next &raquo;</button>`;
    container.innerHTML = html;
}

// ==== PERBAIKAN: Menyuntikkan ke History URL ====
window.changeKegiatanPage = function(page) {
    window.currentPage = page;
    history.pushState({ menu: 'kegiatan' }, '', `/kegiatan?page=${page}`);
    window.renderKegiatan();
    document.getElementById('kegiatan').scrollIntoView({ behavior: 'smooth' });
}

let kegiatanRefreshInterval = null;
function startKegiatanRefresh() {
    if (kegiatanRefreshInterval) clearInterval(kegiatanRefreshInterval);
    kegiatanRefreshInterval = setInterval(() => {
        const kegiatanSection = document.getElementById('kegiatan');
        if (kegiatanSection && kegiatanSection.classList.contains('active') && !window.isViewingDetail) {
            loadKegiatanData();
        }
    }, 5000); 
}
startKegiatanRefresh();