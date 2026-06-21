/**
 * FUNGSI GLOBAL
 */

function showSection(menuName) {
    if (!menuName) {
        console.warn('showSection: menuName tidak valid');
        menuName = 'home';
    }
    
    const sections = document.querySelectorAll('.section');
    if (sections.length === 0) return;
    
    sections.forEach(section => section.classList.remove('active'));
    
    const activeSection = document.getElementById(menuName);
    if (activeSection) {
        activeSection.classList.add('active');
        window.scrollTo(0, 0);
    } else {
        const homeSection = document.getElementById('home');
        if (homeSection) homeSection.classList.add('active');
    }

    document.querySelectorAll('[data-menu]').forEach(link => {
        if (link.getAttribute('data-menu') === menuName) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
}

function goToMenu(menuName) {
    history.pushState({ menu: menuName }, '', `/${menuName}`);
    showSection(menuName);
    const navMenu = document.getElementById('navMenu');
    if (navMenu) navMenu.classList.remove('active');
}

function getCurrentMenuFromUrl() {
    const path = window.location.pathname;
    const validPages = ['home', 'tentang', 'kegiatan', 'galeri', 'dokumen', 'aspirasi'];
    if (path === '/' || path === '') return 'home';
    const menu = path.substring(1);
    return validPages.includes(menu) ? menu : 'home';
}

// ==== PERBAIKAN: Tangkap event Popstate (Back/Forward Browser) dengan URL Halaman ====
window.addEventListener('popstate', function(event) {
    const menu = event.state ? event.state.menu : getCurrentMenuFromUrl();
    showSection(menu);
    
    const navMenu = document.getElementById('navMenu');
    const menuToggle = document.getElementById('menuToggle');
    if (navMenu) navMenu.classList.remove('active');
    if (menuToggle) menuToggle.classList.remove('active');
    document.body.classList.remove('menu-open');

    // MENGAMBIL INFORMASI HALAMAN (PAGE) DARI URL
    const urlParams = new URLSearchParams(window.location.search);
    const page = parseInt(urlParams.get('page')) || 1;

    if (menu === 'kegiatan') {
        const viewSlug = urlParams.get('view'); 
        if (viewSlug) {
            const id = viewSlug.split('-').pop();
            if (typeof loadKegiatanDetail === 'function') loadKegiatanDetail(id);
        } else {
            if (typeof window.renderKegiatan === 'function') {
                window.currentPage = page;
                window.isViewingDetail = false;
                const searchBox = document.querySelector('#kegiatan .filter-box');
                if (searchBox) searchBox.style.display = 'block';
                window.renderKegiatan();
            } else if (typeof loadKegiatanData === 'function') {
                window.currentPage = page;
                loadKegiatanData();
            }
        }
    } else if (menu === 'galeri') {
        if (typeof window.renderGaleri === 'function') {
            window.galeriCurrentPage = page;
            window.renderGaleri();
        }
    } else if (menu === 'dokumen') {
        if (typeof window.renderDokumen === 'function') {
            window.dokumenCurrentPage = page;
            window.renderDokumen();
        }
    }
});

/**
 * EVENT LISTENERS
 */
document.addEventListener('DOMContentLoaded', function() {
    const currentMenu = getCurrentMenuFromUrl();
    history.replaceState({ menu: currentMenu }, '', window.location.pathname);

    const navMenu = document.getElementById('navMenu');
    const menuToggle = document.getElementById('menuToggle');

    const sections = document.querySelectorAll('.section');
    if (sections.length > 0) showSection(currentMenu);

    document.addEventListener('click', function(e) {
        const target = e.target.closest('[data-menu]');
        if (!target) return;
        if (target.classList.contains('stat-item')) return;

        e.preventDefault();
        e.stopPropagation(); 

        const menuName = target.getAttribute('data-menu');
        if (!menuName) return;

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

        // RESET PAGINATION KE HALAMAN 1 JIKA KLIK DARI NAVBAR
        if (menuName === 'kegiatan' && typeof window.renderKegiatan === 'function') {
            window.currentPage = 1;
            window.isViewingDetail = false;
            const searchBox = document.querySelector('#kegiatan .filter-box');
            if (searchBox) searchBox.style.display = 'block';
            window.renderKegiatan();
        } else if (menuName === 'galeri' && typeof window.renderGaleri === 'function') {
            window.galeriCurrentPage = 1;
            window.renderGaleri();
        } else if (menuName === 'dokumen' && typeof window.renderDokumen === 'function') {
            window.dokumenCurrentPage = 1;
            window.renderDokumen();
        }

        if (navMenu) {
            navMenu.classList.remove('active');
            if (menuToggle) menuToggle.classList.remove('active');
            document.body.classList.remove('menu-open');
        }
    });

    if (menuToggle && navMenu) {
        menuToggle.addEventListener('click', function(e) {
            e.stopPropagation();
            const isActive = navMenu.classList.toggle('active');
            menuToggle.classList.toggle('active', isActive);
            document.body.classList.toggle('menu-open', isActive);
        }, true);
    }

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