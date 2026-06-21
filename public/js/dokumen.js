let allDokumen = [];
let filteredDokumen = [];

const DOKUMEN_PAGE_LIMIT = 5; 
window.dokumenCurrentPage = 1;

document.addEventListener('DOMContentLoaded', function() {
    const dokumenSection = document.querySelector('#dokumen .container');
    const headerDokumen = dokumenSection.querySelector('.section-header');
    
    const searchHtml = `
        <div class="filter-box" style="margin-bottom: 2rem;">
            <input type="text" id="dokumenSearchInput" placeholder="🔍 Cari judul atau deskripsi dokumen...">
        </div>
    `;
    headerDokumen.insertAdjacentHTML('afterend', searchHtml);

    const paginationHtml = `<div class="pagination" id="dokumenPaginationContainer" style="margin-top: 2rem;"></div>`;
    document.getElementById('dokumenContainer').insertAdjacentHTML('afterend', paginationHtml);

    const urlParams = new URLSearchParams(window.location.search);
    window.dokumenCurrentPage = parseInt(urlParams.get('page')) || 1;

    document.getElementById('dokumenSearchInput').addEventListener('input', function() {
        const query = this.value.toLowerCase();
        filteredDokumen = allDokumen.filter(dok => 
            dok.judul.toLowerCase().includes(query) || 
            (dok.deskripsi && dok.deskripsi.toLowerCase().includes(query))
        );
        window.dokumenCurrentPage = 1;
        window.renderDokumen();
    });

    loadDokumen();
});

async function loadDokumen() {
    const data = await APIClient.get('/dokumen');
    
    if (data.success) {
        allDokumen = data.data;
        
        const query = document.getElementById('dokumenSearchInput')?.value.toLowerCase() || '';
        filteredDokumen = allDokumen.filter(dok => 
            dok.judul.toLowerCase().includes(query) || 
            (dok.deskripsi && dok.deskripsi.toLowerCase().includes(query))
        );

        window.renderDokumen();
    }
}

window.renderDokumen = function() {
    const container = document.getElementById('dokumenContainer');
    
    if (filteredDokumen.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #64748b;">Belum ada dokumen atau dokumen tidak ditemukan</p>';
        document.getElementById('dokumenPaginationContainer').innerHTML = '';
        return;
    }

    const totalPages = Math.ceil(filteredDokumen.length / DOKUMEN_PAGE_LIMIT);
    if (window.dokumenCurrentPage > totalPages) window.dokumenCurrentPage = totalPages;

    const startIdx = (window.dokumenCurrentPage - 1) * DOKUMEN_PAGE_LIMIT;
    const endIdx = startIdx + DOKUMEN_PAGE_LIMIT;
    const paginatedItems = filteredDokumen.slice(startIdx, endIdx);

    container.innerHTML = paginatedItems.map(dokumen => `
        <div class="dokumen-item">
            <h3>${dokumen.judul}</h3>
            <p>${dokumen.deskripsi}</p>
            <div class="dokumen-files">
                ${dokumen.file.map(f => `
                    <!-- PERBAIKAN: Menambahkan f.nama ke dalam atribut download -->
                    <a href="${f.url}" download="${f.nama}" class="dokumen-file">
                        <i class="fas fa-download"></i> ${f.nama}
                    </a>
                `).join('')}
            </div>
        </div>
    `).join('');

    renderDokumenPagination(totalPages);
}

function renderDokumenPagination(totalPages) {
    const container = document.getElementById('dokumenPaginationContainer');
    if (totalPages <= 1) {
        container.innerHTML = '';
        return;
    }

    let html = `<button onclick="changeDokumenPage(${window.dokumenCurrentPage - 1})" ${window.dokumenCurrentPage === 1 ? 'disabled' : ''}>&laquo; Prev</button>`;
    
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= window.dokumenCurrentPage - 1 && i <= window.dokumenCurrentPage + 1)) {
            html += `<button class="${i === window.dokumenCurrentPage ? 'active' : ''}" onclick="changeDokumenPage(${i})">${i}</button>`;
        } else if (i === window.dokumenCurrentPage - 2 || i === window.dokumenCurrentPage + 2) {
            html += `<span style="padding: 0.4rem; color: #64748b;">...</span>`;
        }
    }
    
    html += `<button onclick="changeDokumenPage(${window.dokumenCurrentPage + 1})" ${window.dokumenCurrentPage === totalPages ? 'disabled' : ''}>Next &raquo;</button>`;
    container.innerHTML = html;
}

window.changeDokumenPage = function(page) {
    window.dokumenCurrentPage = page;
    history.pushState({ menu: 'dokumen' }, '', `/dokumen?page=${page}`);
    window.renderDokumen();
    document.getElementById('dokumen').scrollIntoView({ behavior: 'smooth' });
}

let dokumenRefreshInterval = null;
function startDokumenRefresh() {
    if (dokumenRefreshInterval) clearInterval(dokumenRefreshInterval);
    dokumenRefreshInterval = setInterval(() => {
        const dokumenSection = document.getElementById('dokumen');
        if (dokumenSection && dokumenSection.classList.contains('active')) {
            loadDokumen();
        }
    }, 5000);
}
startDokumenRefresh();