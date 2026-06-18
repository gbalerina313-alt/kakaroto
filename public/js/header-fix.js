// ==================== HEADER-FIX.JS ====================
// File ini BERDIRI SENDIRI, tidak menimpa main.js / home.js.
// Cukup tambahkan satu baris di index.html sebelum </body>:
//
//   <script src="js/header-fix.js"></script>
//
// Fungsinya:
// 1. Menghitung tinggi header (.header) secara otomatis dan
//    menyimpannya sebagai CSS variable --header-height,
//    supaya posisi menu mobile (.nav-menu) di responsive.css
//    selalu pas, di section manapun.
// 2. Mengatur toggle buka/tutup menu mobile (burger button)
//    dan mengunci scroll body saat menu aktif.
//
// CATATAN: Kalau di main.js KAMU SUDAH ADA logic toggle untuk
// #menuToggle dan #navMenu, maka akan ada DUA event listener
// yang jalan bersamaan (yang ini + yang di main.js). Ini TIDAK
// akan merusak apa-apa (cuma class di-toggle dua kali, hasil
// akhirnya tetap sama), tapi kalau mau rapi, kamu bisa hapus
// logic toggle lama di main.js nanti. Untuk sekarang, aman
// dibiarkan dobel.

(function () {

    // ---------- 1. Hitung tinggi header otomatis ----------
    function setHeaderHeightVar() {
        const header = document.querySelector('.header');
        if (!header) return;
        const height = header.getBoundingClientRect().height;
        document.documentElement.style.setProperty('--header-height', height + 'px');
    }

    document.addEventListener('DOMContentLoaded', setHeaderHeightVar);
    window.addEventListener('resize', setHeaderHeightVar);
    window.addEventListener('orientationchange', setHeaderHeightVar);

    if (document.fonts) {
        document.fonts.ready.then(setHeaderHeightVar);
    }

    // ---------- 2. Toggle menu mobile ----------
    function initMenuToggle() {
        const menuToggle = document.getElementById('menuToggle');
        const navMenu = document.getElementById('navMenu');

        if (!menuToggle || !navMenu) {
            console.warn('Menu elements not found');
            return;
        }

        // Fungsi helper untuk menutup menu
        function closeMenu() {
            menuToggle.classList.remove('active');
            navMenu.classList.remove('active');
            document.body.classList.remove('lock-scroll');
        }

        // Toggle menu saat burger button diklik
        menuToggle.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('Menu toggle clicked, active:', !menuToggle.classList.contains('active'));
            
            menuToggle.classList.toggle('active');
            navMenu.classList.toggle('active');
            document.body.classList.toggle('lock-scroll');
        });

        // Tutup menu otomatis saat salah satu nav-link diklik
        navMenu.querySelectorAll('.nav-link').forEach(function (link) {
            link.addEventListener('click', function (e) {
                e.preventDefault();
                closeMenu();
                // Handle navigation
                const menuName = this.getAttribute('data-menu');
                if (menuName && typeof goToMenu === 'function') {
                    goToMenu(menuName);
                }
            });
        });

        // Tutup menu saat tekan ESC
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && navMenu.classList.contains('active')) {
                closeMenu();
            }
        });
    }

    // Run saat DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initMenuToggle);
    } else {
        initMenuToggle();
    }

})();