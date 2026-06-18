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

// 4. Popstate di LUAR DOMContentLoaded — hanya satu, tidak duplikat
window.addEventListener('popstate', function(event) {
    const menu = event.state ? event.state.menu : getCurrentMenuFromUrl();
    console.log('🔙 Back/Forward clicked, showing:', menu);
    showSection(menu);
    const navMenu = document.getElementById('navMenu');
    if (navMenu) navMenu.classList.remove('active');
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
    console.log('🔍 Ditemukan', sections.length, 'sections di DOM');
    if (sections.length === 0) {
        console.error('❌ ERROR: Tidak ada sections di DOM!');
        return;
    }
    showSection(currentMenu);

    // Navigasi via semua elemen [data-menu] (navbar + card + tombol)
    // Gunakan event delegation di document agar tidak perlu re-attach saat konten berubah
    document.addEventListener('click', function(e) {
        const target = e.target.closest('[data-menu]');
        
        // Abaikan jika bukan elemen data-menu
        if (!target) return;

        // Abaikan jika ini adalah stat-item (klik statistik, bukan navigasi link)
        if (target.classList.contains('stat-item')) return;

        e.preventDefault();
        e.stopPropagation(); // Cegah event bubble ke handler lain

        const menuName = target.getAttribute('data-menu');
        if (!menuName) return;

        console.log('🔗 data-menu clicked:', menuName);

        // Cegah pushState duplikat jika sudah di halaman yang sama
        if (window.location.pathname === `/${menuName}`) {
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

        if (navMenu) {
            navMenu.classList.remove('active');
            if (menuToggle) menuToggle.classList.remove('active');
            document.body.classList.remove('menu-open');
        }
    });

    // Mobile menu toggle — capture:true agar tidak diblokir stopPropagation lain
    if (menuToggle && navMenu) {
        menuToggle.addEventListener('click', function(e) {
            e.stopPropagation();
            const isActive = navMenu.classList.toggle('active');
            menuToggle.classList.toggle('active', isActive);
            // menu-open: kunci scroll + trigger header slide-up via CSS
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