/**
 * FUNGSI GLOBAL
 */

// 1. Fungsi utama untuk berpindah section
function showSection(menuName) {
    if (!menuName) {
        console.warn('showSection: menuName tidak valid');
        menuName = 'home';
    }
    
    const sections = document.querySelectorAll('.section');
    if (sections.length === 0) {
        console.warn('showSection: Tidak ada .section ditemukan di DOM');
        return;
    }
    
    sections.forEach(section => section.classList.remove('active'));
    
    const activeSection = document.getElementById(menuName);
    if (activeSection) {
        activeSection.classList.add('active');
        window.scrollTo(0, 0);
        console.log('✅ Menampilkan section:', menuName);
    } else {
        console.warn('⚠️ Section tidak ditemukan:', menuName, '- menampilkan home');
        const homeSection = document.getElementById('home');
        if (homeSection) homeSection.classList.add('active');
    }

    // Update active class di navbar
    document.querySelectorAll('[data-menu]').forEach(link => {
        if (link.getAttribute('data-menu') === menuName) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
}

// 2. Fungsi navigasi dari tombol/card dengan path-based URL
function goToMenu(menuName) {
    history.pushState({ menu: menuName }, '', `/${menuName}`);
    showSection(menuName);
    const navMenu = document.getElementById('navMenu');
    if (navMenu) navMenu.classList.remove('active');
}

// 3. Parse menu dari URL path
function getCurrentMenuFromUrl() {
    const path = window.location.pathname;
    const validPages = ['home', 'tentang', 'kegiatan', 'galeri', 'dokumen', 'aspirasi', 'kegiatan-detail'];
    if (path === '/' || path === '') return 'home';
    const menu = path.substring(1);
    return validPages.includes(menu) ? menu : 'home';
}

// 4. Popstate di LUAR DOMContentLoaded — Mengatur aksi tombol Back/Forward Browser
window.addEventListener('popstate', function(event) {
    const menu = event.state ? event.state.menu : getCurrentMenuFromUrl();
    console.log('🔙 Back/Forward clicked, showing:', menu);
    showSection(menu);
    
    // ==== PERBAIKAN BUG MOBILE MENU STUCK ====
    // Saat user memencet Back/Kembali, kita wajib memastikan menu mobile ditutup 
    // dan scroll layar dibuka kembali agar tidak freeze.
    const navMenu = document.getElementById('navMenu');
    const menuToggle = document.getElementById('menuToggle');
    if (navMenu) navMenu.classList.remove('active');
    if (menuToggle) menuToggle.classList.remove('active');
    document.body.classList.remove('menu-open');

    // ==== Handle Back Button dengan URL Berisi Judul (Slug) ====
    if (menu === 'kegiatan') {
        const urlParams = new URLSearchParams(window.location.search);
        const viewSlug = urlParams.get('view'); 
        if (viewSlug) {
            // Ambil ID dari bagian paling belakang string (setelah tanda strip terakhir)
            const id = viewSlug.split('-').pop();
            if (typeof loadKegiatanDetail === 'function') loadKegiatanDetail(id);
        } else {
            // Jika tidak ada parameter tapi sedang di mode detail, kembali ke daftar
            if (typeof loadKegiatan === 'function' && window.isViewingDetail) {
                loadKegiatan(window.currentPage || 1);
            }
        }
    }
});

/**
 * EVENT LISTENERS
 */
document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ DOM Content Loaded');

    const currentMenu = getCurrentMenuFromUrl();
    console.log('📍 Current menu dari URL:', currentMenu);

    // Selalu sync state dengan URL saat ini
    history.replaceState({ menu: currentMenu }, '', window.location.pathname);

    const navMenu = document.getElementById('navMenu');
    const menuToggle = document.getElementById('menuToggle');

    // Tampilkan section sesuai URL
    const sections = document.querySelectorAll('.section');
    if (sections.length === 0) {
        console.error('❌ ERROR: Tidak ada sections di DOM!');
        return;
    }
    showSection(currentMenu);

    // Navigasi via semua elemen [data-menu] (navbar + card + tombol)
    document.addEventListener('click', function(e) {
        const target = e.target.closest('[data-menu]');
        
        // Abaikan jika bukan elemen data-menu
        if (!target) return;

        // Abaikan jika ini adalah stat-item (klik statistik, bukan navigasi link)
        if (target.classList.contains('stat-item')) return;

        e.preventDefault();
        e.stopPropagation(); 

        const menuName = target.getAttribute('data-menu');
        if (!menuName) return;

        console.log('🔗 data-menu clicked:', menuName);

        // Cegah pushState duplikat jika sudah di halaman yang sama (dan tidak ada parameter pencarian/id)
        if (window.location.pathname === `/${menuName}` && window.location.search === '') {
            showSection(menuName);
            if (navMenu) {
                navMenu.classList.remove('active');
                if (menuToggle) menuToggle.classList.remove('active');
                document.body.classList.remove('menu-open');
            }
            return;
        }

        history.pushState({ menu: menuName }, '', `/${menuName}`);
        showSection(menuName);

        // Jika menu kegiatan diklik dari navbar, reset ke daftar kegiatan
        if (menuName === 'kegiatan' && typeof loadKegiatan === 'function' && window.isViewingDetail) {
            loadKegiatan(window.currentPage || 1);
        }

        // Tutup menu setelah klik
        if (navMenu) {
            navMenu.classList.remove('active');
            if (menuToggle) menuToggle.classList.remove('active');
            document.body.classList.remove('menu-open');
        }
    });

    // Mobile menu toggle
    if (menuToggle && navMenu) {
        menuToggle.addEventListener('click', function(e) {
            e.stopPropagation();
            const isActive = navMenu.classList.toggle('active');
            menuToggle.classList.toggle('active', isActive);
            document.body.classList.toggle('menu-open', isActive);
        }, true);
    }

    // Klik di luar menu → tutup semua
    document.addEventListener('click', function(e) {
        if (!navMenu || !menuToggle) return;
        if (!navMenu.contains(e.target) && !menuToggle.contains(e.target)) {
            if (navMenu.classList.contains('active')) {
                navMenu.classList.remove('active');
                menuToggle.classList.remove('active');
                document.body.classList.remove('menu-open');
            }
        }
    });
});