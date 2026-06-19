// ==================== HOME.JS ====================

document.addEventListener('DOMContentLoaded', function() {
    loadHomeData();
    initCarousel(); 
    
    // FITUR BARU: Membuat kotak statistik (Kegiatan, Galeri, Dokumen) bisa diklik
    document.querySelectorAll('.stat-item').forEach(item => {
        item.addEventListener('click', function() {
            const target = this.getAttribute('data-target');
            if (target && typeof goToMenu === 'function') {
                goToMenu(target); // Memanggil fungsi pindah halaman yang ada di main.js
            }
        });
    });
    
    // Auto refresh data setiap 5 detik
    setInterval(function() {
        console.log('🔄 Auto refresh statistik...');
        loadHomeData();
    }, 5000);
});

// Fungsi untuk memuat data statistik & kegiatan terbaru dari API
async function loadHomeData() {
    try {
        const data = await APIClient.get('/home');
        
        if (data.success) {
            // Update statistik (3 kolom)
            const statKegiatan = document.getElementById('statKegiatan');
            const statGaleri = document.getElementById('statGaleri');
            const statDokumen = document.getElementById('statDokumen');
            
            if (statKegiatan) statKegiatan.textContent = data.data.totalKegiatan;
            if (statGaleri) statGaleri.textContent = data.data.totalGaleri;
            if (statDokumen) statDokumen.textContent = data.data.totalDokumen;
            
            const container = document.getElementById('recentKegiatanContainer');
            
            if (data.data.kegiatanTerbaru.length === 0) {
                container.innerHTML = '<p style="grid-column: 1/-1; text-align: center;">Belum ada kegiatan</p>';
            } else {
                // Fungsi pembantu untuk membuang tag HTML dari CKEditor agar pratinjau rapi
                const stripHtml = (html) => {
                    let tmp = document.createElement("DIV");
                    tmp.innerHTML = html;
                    return tmp.textContent || tmp.innerText || "";
                };

                container.innerHTML = data.data.kegiatanTerbaru.map(kegiatan => {
                    // ==== BUAT SLUG JUDUL UNTUK URL DI HOMEPAGE ====
                    const slugJudul = kegiatan.judul.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/[\s-]+/g, '-');
                    const slug = `${slugJudul}-${kegiatan.id}`;

                    return `
                    <div class="kegiatan-card" onclick="viewKegiatan('${kegiatan.id}', '${slug}')">
                        <img src="${kegiatan.gambar[0] || 'https://via.placeholder.com/280x200'}" alt="${kegiatan.judul}" class="kegiatan-image">
                        <div class="kegiatan-content">
                            <h3>${kegiatan.judul}</h3>
                            <p class="kegiatan-meta">
                                <i class="fas fa-calendar"></i> ${new Date(kegiatan.tanggal).toLocaleDateString('id-ID')}
                            </p>
                            <p>${stripHtml(kegiatan.deskripsi).substring(0, 100)}...</p>
                        </div>
                    </div>
                    `;
                }).join('');
            }
        } else {
            console.error('Gagal memuat data:', data);
        }
    } catch (error) {
        console.error('Error loading home data:', error);
    }
}

// Fungsi untuk navigasi langsung ke detail suatu kegiatan saat card-nya diklik
window.viewKegiatan = function(id, slug) {
    // ==== Update URL agar masuk riwayat browser menggunakan Judul ====
    history.pushState({ menu: 'kegiatan', detailId: id }, '', `/kegiatan?view=${slug}`);

    const section = document.getElementById('kegiatan');
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    section.classList.add('active');
    
    document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
    const navLinkTarget = document.querySelector('.nav-link[data-menu="kegiatan"]');
    if(navLinkTarget) navLinkTarget.classList.add('active');
    
    if (typeof loadKegiatanDetail === 'function') {
        loadKegiatanDetail(id);
    }
}

// ========== FUNGSI CAROUSEL HERO ==========
function initCarousel() {
    const slides = document.querySelectorAll('.hero-slide');
    if (slides.length === 0) return;

    let currentSlide = 0;
    const totalSlides = slides.length;

    function updateCarousel() {
        slides.forEach((slide, idx) => {
            slide.classList.toggle('active', idx === currentSlide);
        });
        const dots = document.querySelectorAll('.dot');
        dots.forEach((dot, idx) => {
            dot.classList.toggle('active', idx === currentSlide);
        });
    }

    function nextSlide() {
        currentSlide = (currentSlide + 1) % totalSlides;
        updateCarousel();
    }

    function prevSlide() {
        currentSlide = (currentSlide - 1 + totalSlides) % totalSlides;
        updateCarousel();
    }

    const btnPrev = document.getElementById('prevSlide');
    const btnNext = document.getElementById('nextSlide');
    if (btnPrev) btnPrev.addEventListener('click', prevSlide);
    if (btnNext) btnNext.addEventListener('click', nextSlide);

    let autoInterval = setInterval(nextSlide, 5000);
    const hero = document.querySelector('.hero');
    if (hero) {
        hero.addEventListener('mouseenter', () => clearInterval(autoInterval));
        hero.addEventListener('mouseleave', () => {
            autoInterval = setInterval(nextSlide, 5000);
        });
    }

    const dotsContainer = document.getElementById('carouselDots');
    if (dotsContainer) {
        dotsContainer.innerHTML = '';
        for (let i = 0; i < totalSlides; i++) {
            const dot = document.createElement('div');
            dot.classList.add('dot');
            if (i === 0) dot.classList.add('active');
            dot.addEventListener('click', () => {
                currentSlide = i;
                updateCarousel();
            });
            dotsContainer.appendChild(dot);
        }
    }
}x