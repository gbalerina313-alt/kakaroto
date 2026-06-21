let allGaleriImages = [];
let filteredGaleriImages = [];
let currentImageIndex = 0;

const GALERI_PAGE_LIMIT = 12; 
window.galeriCurrentPage = 1;

document.addEventListener('DOMContentLoaded', function() {
    const galeriSection = document.querySelector('#galeri .container');
    const headerGaleri = galeriSection.querySelector('.section-header');
    
    const searchHtml = `
        <div class="filter-box" style="margin-bottom: 2rem;">
            <input type="text" id="galeriSearchInput" placeholder="🔍 Cari foto kegiatan...">
        </div>
    `;
    headerGaleri.insertAdjacentHTML('afterend', searchHtml);

    const paginationHtml = `<div class="pagination" id="galeriPaginationContainer"></div>`;
    document.getElementById('galeriContainer').insertAdjacentHTML('afterend', paginationHtml);

    const urlParams = new URLSearchParams(window.location.search);
    window.galeriCurrentPage = parseInt(urlParams.get('page')) || 1;

    document.getElementById('galeriSearchInput').addEventListener('input', function() {
        const query = this.value.toLowerCase();
        filteredGaleriImages = allGaleriImages.filter(img => 
            img.caption.toLowerCase().includes(query) || 
            (img.kegiatan && img.kegiatan.toLowerCase().includes(query))
        );
        window.galeriCurrentPage = 1;
        window.renderGaleri();
    });

    loadGaleri();
    setupGalleryModal();
});

async function loadGaleri() {
    const data = await APIClient.get('/galeri');
    
    if (data.success) {
        allGaleriImages = [];
        data.data.forEach(galeri => {
            galeri.foto.forEach((foto) => {
                allGaleriImages.push({
                    src: foto,
                    caption: galeri.deskripsi,
                    kegiatan: galeri.kegiatan || 'Umum'
                });
            });
        });
        
        const query = document.getElementById('galeriSearchInput')?.value.toLowerCase() || '';
        filteredGaleriImages = allGaleriImages.filter(img => 
            img.caption.toLowerCase().includes(query) || 
            (img.kegiatan && img.kegiatan.toLowerCase().includes(query))
        );

        window.renderGaleri();
    }
}

window.renderGaleri = function() {
    const container = document.getElementById('galeriContainer');
    
    if (filteredGaleriImages.length === 0) {
        container.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: #64748b;">Galeri belum ada foto atau tidak ditemukan</p>';
        document.getElementById('galeriPaginationContainer').innerHTML = '';
        return;
    }

    const totalPages = Math.ceil(filteredGaleriImages.length / GALERI_PAGE_LIMIT);
    if (window.galeriCurrentPage > totalPages) window.galeriCurrentPage = totalPages;

    const startIdx = (window.galeriCurrentPage - 1) * GALERI_PAGE_LIMIT;
    const endIdx = startIdx + GALERI_PAGE_LIMIT;
    const paginatedItems = filteredGaleriImages.slice(startIdx, endIdx);

    let htmlContent = '';
    paginatedItems.forEach((image, index) => {
        const realIndex = allGaleriImages.findIndex(img => img.src === image.src);
        htmlContent += `
            <div class="gallery-item" onclick="openGalleryModal(${realIndex})">
                <img src="${image.src}" alt="Foto ${image.caption}">
                <div class="gallery-overlay">
                    <i class="fas fa-eye"></i>
                </div>
            </div>
        `;
    });
    container.innerHTML = htmlContent;

    renderGaleriPagination(totalPages);
}

function renderGaleriPagination(totalPages) {
    const container = document.getElementById('galeriPaginationContainer');
    if (totalPages <= 1) {
        container.innerHTML = '';
        return;
    }

    let html = `<button onclick="changeGaleriPage(${window.galeriCurrentPage - 1})" ${window.galeriCurrentPage === 1 ? 'disabled' : ''}>&laquo; Prev</button>`;
    
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= window.galeriCurrentPage - 1 && i <= window.galeriCurrentPage + 1)) {
            html += `<button class="${i === window.galeriCurrentPage ? 'active' : ''}" onclick="changeGaleriPage(${i})">${i}</button>`;
        } else if (i === window.galeriCurrentPage - 2 || i === window.galeriCurrentPage + 2) {
            html += `<span style="padding: 0.4rem; color: #64748b;">...</span>`;
        }
    }
    
    html += `<button onclick="changeGaleriPage(${window.galeriCurrentPage + 1})" ${window.galeriCurrentPage === totalPages ? 'disabled' : ''}>Next &raquo;</button>`;
    container.innerHTML = html;
}

window.changeGaleriPage = function(page) {
    window.galeriCurrentPage = page;
    history.pushState({ menu: 'galeri' }, '', `/galeri?page=${page}`);
    window.renderGaleri();
    document.getElementById('galeri').scrollIntoView({ behavior: 'smooth' });
}

function setupGalleryModal() {
    const modal = document.getElementById('galleryModal');
    const closeBtn = document.querySelector('.close');
    const prevBtn = document.getElementById('prevImage');
    const nextBtn = document.getElementById('nextImage');
    
    closeBtn.onclick = () => modal.classList.remove('show');
    prevBtn.onclick = () => changeImage(-1);
    nextBtn.onclick = () => changeImage(1);
    
    modal.onclick = (e) => {
        if (e.target === modal) modal.classList.remove('show');
    };
}

window.openGalleryModal = function(index) {
    const modal = document.getElementById('galleryModal');
    currentImageIndex = index;
    updateGalleryImage();
    modal.classList.add('show');
}

function changeImage(direction) {
    currentImageIndex += direction;
    if (currentImageIndex < 0) currentImageIndex = allGaleriImages.length - 1;
    if (currentImageIndex >= allGaleriImages.length) currentImageIndex = 0;
    updateGalleryImage();
}

function updateGalleryImage() {
    const image = allGaleriImages[currentImageIndex];
    document.getElementById('galleryImage').src = image.src;
    document.getElementById('galleryCaption').textContent = image.caption;
}

let galeriRefreshInterval = null;
function startGaleriRefresh() {
    if (galeriRefreshInterval) clearInterval(galeriRefreshInterval);
    galeriRefreshInterval = setInterval(() => {
        const galeriSection = document.getElementById('galeri');
        const modal = document.getElementById('galleryModal');
        if (galeriSection && galeriSection.classList.contains('active') && (!modal || !modal.classList.contains('show'))) {
            loadGaleri();
        }
    }, 5000);
}
startGaleriRefresh();