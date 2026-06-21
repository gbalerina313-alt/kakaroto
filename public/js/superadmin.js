const API_BASE = window.location.origin;
let adminToken = localStorage.getItem('superadminToken');
let currentUser = null;

// ========== STATE MANAGEMENT (PAGINATION & SEARCH) ==========
const PAGE_LIMIT = 5;
const tableState = {
    kegiatan: { data: [], page: 1, search: '' },
    galeri: { data: [], page: 1, search: '' },
    dokumen: { data: [], page: 1, search: '' },
    aspirasi: { data: [], page: 1, search: '' },
    users: { data: [], page: 1, search: '' },
    activity: { data: [], page: 1, search: '' }
};

function searchMatch(item, query) {
    if (!query) return true;
    const q = query.toLowerCase();
    return Object.values(item).some(val => 
        val !== null && val !== undefined && String(val).toLowerCase().includes(q)
    );
}

function handleSearch(type) {
    tableState[type].search = document.getElementById(`${type}Search`).value;
    tableState[type].page = 1; 
    triggerRender(type);
}

function changePage(type, page) {
    tableState[type].page = page;
    history.pushState(null, '', `#${type}?page=${page}`); 
    triggerRender(type);
}

function triggerRender(type) {
    if (type === 'kegiatan') renderKegiatan();
    else if (type === 'galeri') renderGaleri();
    else if (type === 'dokumen') renderDokumen();
    else if (type === 'aspirasi') renderAspirasi();
    else if (type === 'users') renderAdmins();
    else if (type === 'activity') renderActivities();
}

function renderPagination(type, totalPages) {
    const container = document.getElementById(`${type}Pagination`);
    if (!container) return;
    const state = tableState[type];
    
    if (totalPages <= 1) { container.innerHTML = ''; return; }

    let html = `<button onclick="changePage('${type}', ${state.page - 1})" ${state.page === 1 ? 'disabled' : ''}>&laquo; Prev</button>`;
    
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= state.page - 1 && i <= state.page + 1)) {
            html += `<button class="${i === state.page ? 'active' : ''}" onclick="changePage('${type}', ${i})">${i}</button>`;
        } else if (i === state.page - 2 || i === state.page + 2) {
            html += `<span style="padding: 0.4rem; color: #64748b;">...</span>`;
        }
    }
    
    html += `<button onclick="changePage('${type}', ${state.page + 1})" ${state.page === totalPages ? 'disabled' : ''}>Next &raquo;</button>`;
    container.innerHTML = html;
}

// ========== FUNGSI BANTU ==========
function showToast(message, type = 'success') {
    const toast = document.createElement('div'); toast.className = `toast-notification ${type}`;
    toast.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i> ${message}`;
    document.body.appendChild(toast); setTimeout(() => toast.remove(), 3000);
}

function decodeToken(token) { try { return JSON.parse(atob(token.split('.')[1])); } catch(e) { return null; } }

function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/[&<>]/g, function(m) { return {'&':'&amp;','<':'&lt;','>':'&gt;'}[m] });
}

function showCustomConfirm(message, onConfirm) {
    let modal = document.getElementById('customConfirmModal');
    if (!modal) {
        modal = document.createElement('div'); modal.id = 'customConfirmModal'; modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 400px; text-align: center; padding: 2.5rem 2rem;">
                <div style="font-size: 4rem; color: var(--danger); margin-bottom: 1rem;"><i class="fas fa-exclamation-circle"></i></div>
                <h3 style="margin-bottom: 1.5rem; color: var(--dark); font-size: 1.2rem; font-weight: 600;" id="confirmMessageText"></h3>
                <div class="modal-buttons" style="display: flex; gap: 1rem; justify-content: center; margin-top: 0;">
                    <button id="btnConfirmCancel" class="btn-cancel" style="flex: 1;">Batal</button>
                    <button id="btnConfirmOk" class="btn-submit" style="flex: 1; background: var(--danger);">Ya, Lanjutkan!</button>
                </div>
            </div>`;
        document.body.appendChild(modal);
    }
    document.getElementById('confirmMessageText').textContent = message; modal.classList.add('show');
    const btnOk = document.getElementById('btnConfirmOk'), btnCancel = document.getElementById('btnConfirmCancel');
    const newBtnOk = btnOk.cloneNode(true), newBtnCancel = btnCancel.cloneNode(true);
    btnOk.parentNode.replaceChild(newBtnOk, btnOk); btnCancel.parentNode.replaceChild(newBtnCancel, btnCancel);
    newBtnOk.addEventListener('click', () => { modal.classList.remove('show'); onConfirm(); });
    newBtnCancel.addEventListener('click', () => { modal.classList.remove('show'); });
}

window.tokenExpiryTimeout = null;
function scheduleAutoLogout(token) {
    if (window.tokenExpiryTimeout) { clearTimeout(window.tokenExpiryTimeout); window.tokenExpiryTimeout = null; }
    const decoded = decodeToken(token); if (!decoded || !decoded.exp) return;
    const msUntilExpiry = (decoded.exp * 1000) - Date.now();
    if (msUntilExpiry <= 0) { handleSessionExpired(); return; }
    window.tokenExpiryTimeout = setTimeout(() => { handleSessionExpired(); }, msUntilExpiry);
}

let sessionExpiredHandled = false;
function handleSessionExpired(customMsg) {
    if (sessionExpiredHandled) return; sessionExpiredHandled = true;
    if (window.superadminRefreshInterval) clearInterval(window.superadminRefreshInterval);
    if (window.tokenExpiryTimeout) clearTimeout(window.tokenExpiryTimeout);
    localStorage.removeItem('superadminToken'); adminToken = null; currentUser = null;
    showToast(customMsg || 'Sesi berakhir. Silakan login kembali.', 'error');
    showLoginForm(); setTimeout(() => { sessionExpiredHandled = false; }, 3000);
}

async function apiFetch(url, options = {}) {
    const res = await fetch(url, options);
    if (res.status === 401 || res.status === 403 || res.status === 404) {
        let message = 'Sesi berakhir atau akun dinonaktifkan.';
        try { const data = await res.clone().json(); if (data?.message) message = data.message; } catch (e) {}
        if (window.superadminRefreshInterval) clearInterval(window.superadminRefreshInterval);
        if (window.tokenExpiryTimeout) clearTimeout(window.tokenExpiryTimeout);
        localStorage.removeItem('superadminToken'); adminToken = null; currentUser = null;
        if (!sessionExpiredHandled) { sessionExpiredHandled = true; showToast(message, 'error'); showLoginForm(); setTimeout(() => { sessionExpiredHandled = false; }, 3000); }
    }
    return res;
}

// ========== LOGIN ==========
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault(); 
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    try {
        const res = await fetch(`${API_BASE}/superadmin-api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
        const data = await res.json();
        if (data.success && data.role === 'superadmin') {
            adminToken = data.token; currentUser = decodeToken(adminToken); localStorage.setItem('superadminToken', adminToken);
            scheduleAutoLogout(adminToken); showToast('Login berhasil!', 'success'); showAdminDashboard();
        } else { showToast('Login gagal: ' + (data.message || 'Salah'), 'error'); }
    } catch (error) { showToast('Kesalahan server', 'error'); }
});

function showLoginForm() {
    document.getElementById('loginSection').style.display = 'flex'; document.getElementById('adminSection').style.display = 'none';
    document.querySelector('.admin-container').classList.add('login-active');
}

function showAdminDashboard() {
    document.getElementById('loginSection').style.display = 'none'; document.getElementById('adminSection').style.display = 'flex';
    document.querySelector('.admin-container').classList.remove('login-active');
    document.getElementById('userName').textContent = currentUser?.username || 'Super Admin';
    setupNavigation();
    if (window.superadminRefreshInterval) clearInterval(window.superadminRefreshInterval);
    window.superadminRefreshInterval = setInterval(() => {
        const activePage = document.querySelector('.admin-page.active'); if (!activePage) return;
        loadDashboard();
        if (activePage.id === 'kegiatan') loadKegiatan();
        else if (activePage.id === 'galeri') loadGaleri();
        else if (activePage.id === 'dokumen') loadDokumen();
        else if (activePage.id === 'aspirasi') loadAspirasi();
        else if (activePage.id === 'users') loadAdmins();
        else if (activePage.id === 'activity') loadActivities();
    }, 15000);
}

const VALID_MENUS = ['dashboard', 'kegiatan', 'galeri', 'dokumen', 'aspirasi', 'users', 'activity'];
const DEFAULT_MENU = 'dashboard';

function activateMenu(menu) {
    if (!VALID_MENUS.includes(menu)) menu = DEFAULT_MENU;
    document.querySelectorAll('.admin-page').forEach(p => p.classList.remove('active'));
    document.getElementById(menu)?.classList.add('active');
    document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
    document.querySelector(`.nav-item[data-menu="${menu}"]`)?.classList.add('active');

    loadDashboard();
    if (menu === 'kegiatan') loadKegiatan();
    else if (menu === 'galeri') loadGaleri();
    else if (menu === 'dokumen') loadDokumen();
    else if (menu === 'aspirasi') loadAspirasi();
    else if (menu === 'users') loadAdmins();
    else if (menu === 'activity') loadActivities();
}

function handleHashNavigation() {
    const hash = window.location.hash.replace('#', '');
    const menu = hash.split('?')[0] || DEFAULT_MENU;
    const params = new URLSearchParams(hash.split('?')[1] || '');
    const page = parseInt(params.get('page')) || 1;

    if (tableState[menu]) {
        tableState[menu].page = page;
    }

    const activePage = document.querySelector('.admin-page.active');
    if (activePage && activePage.id === menu) {
        triggerRender(menu);
    } else {
        activateMenu(menu);
    }
}

function setupNavigation() {
    document.querySelectorAll('[data-menu]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault(); const menu = link.getAttribute('data-menu');
            if (window.location.hash !== `#${menu}`) window.location.hash = menu; else activateMenu(menu);
        });
    });
    window.addEventListener('hashchange', handleHashNavigation); handleHashNavigation();
    const doLogout = () => {
        if (window.superadminRefreshInterval) clearInterval(window.superadminRefreshInterval);
        if (window.tokenExpiryTimeout) clearTimeout(window.tokenExpiryTimeout);
        localStorage.removeItem('superadminToken'); showLoginForm(); showToast('Logout berhasil!', 'success');
    };
    document.getElementById('logoutBtn').addEventListener('click', doLogout);
    document.getElementById('logoutBtnMobile').addEventListener('click', doLogout);
}

// ========== DASHBOARD ==========
async function loadDashboard() {
    try {
        const res = await fetch(`${API_BASE}/api/home`); const data = await res.json();
        if (data.success) {
            document.getElementById('totalKegiatanStat').textContent = data.data.totalKegiatan;
            document.getElementById('totalGaleriStat').textContent = data.data.totalGaleri;
            document.getElementById('totalDokumenStat').textContent = data.data.totalDokumen;
            const resAsp = await apiFetch(`${API_BASE}/superadmin-api/aspirasi`, { headers: { 'Authorization': `Bearer ${adminToken}` } });
            const dataAsp = await resAsp.json(); if (dataAsp.success) document.getElementById('totalAspirasiStat').textContent = dataAsp.data.length;
        }
    } catch(e) {}
}

// ==================== KEGIATAN ====================
async function loadKegiatan() {
    try {
        const res = await apiFetch(`${API_BASE}/superadmin-api/kegiatan`, { headers: { 'Authorization': `Bearer ${adminToken}` } });
        const data = await res.json(); if (data.success) { tableState.kegiatan.data = data.data; renderKegiatan(); }
    } catch(e) {}
}

function renderKegiatan() {
    const state = tableState.kegiatan;
    const filtered = state.data.filter(item => searchMatch(item, state.search));
    const totalPages = Math.ceil(filtered.length / PAGE_LIMIT) || 1;
    if (state.page > totalPages) state.page = totalPages;
    const paginated = filtered.slice((state.page - 1) * PAGE_LIMIT, state.page * PAGE_LIMIT);
    const tbody = document.getElementById('kegiatanTable');
    if (paginated.length) {
        tbody.innerHTML = paginated.map(k => `<tr><td>${escapeHtml(k.judul)}</td><td>${new Date(k.tanggal).toLocaleDateString('id-ID')}</td><td>${escapeHtml(k.lokasi)}</td><td><button class="btn-edit" onclick="editKegiatan('${k.id}')">Edit</button> <button class="btn-delete" onclick="deleteKegiatan('${k.id}')">Hapus</button></td></tr>`).join('');
    } else tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;">Data tidak ditemukan</td></tr>';
    renderPagination('kegiatan', totalPages);
}

function openKegiatanForm() {
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <h3>Tambah Kegiatan</h3>
        <form id="kegiatanForm" enctype="multipart/form-data">
            <div class="form-group"><label>Judul</label><input type="text" id="kgJudul" required></div>
            <div class="form-group"><label>Deskripsi</label><textarea id="kgDeskripsi" required></textarea></div>
            <div class="form-group"><label>Tanggal</label><input type="date" id="kgTanggal" required></div>
            <div class="form-group"><label>Lokasi</label><input type="text" id="kgLokasi" required></div>
            <div class="form-group">
                <label>Gambar (Max 5 file, maks 800 KB/file)</label>
                <div class="file-input-wrapper">
                    <label for="kgGambar" class="file-input-label">Klik untuk upload gambar</label>
                    <input type="file" id="kgGambar" multiple accept="image/*">
                </div>
                <div id="kgPreview" class="image-preview" style="margin-top:10px; display:flex; gap:10px; flex-wrap:wrap;"></div>
            </div>
            <div class="modal-buttons"><button type="button" class="btn-cancel" onclick="closeModal()">Batal</button><button type="submit" class="btn-submit">Simpan</button></div>
        </form>
    `;
    document.getElementById('kgGambar').addEventListener('change', function(e) {
        document.getElementById('kgPreview').innerHTML = '';
        Array.from(e.target.files).forEach(f => { const r = new FileReader(); r.onload = ev => { document.getElementById('kgPreview').innerHTML += `<img src="${ev.target.result}" style="width:80px;height:80px;object-fit:cover;border-radius:5px;">`; }; r.readAsDataURL(f); });
    });
    
    document.getElementById('kegiatanForm').addEventListener('submit', async (e) => {
        e.preventDefault(); 
        const fd = new FormData(); 
        fd.append('judul', document.getElementById('kgJudul').value);
        
        let deskripsiVal = document.getElementById('kgDeskripsi').value;
        if (typeof CKEDITOR !== 'undefined' && CKEDITOR.instances.kgDeskripsi) {
            deskripsiVal = CKEDITOR.instances.kgDeskripsi.getData();
        }
        fd.append('deskripsi', deskripsiVal);

        fd.append('tanggal', document.getElementById('kgTanggal').value); 
        fd.append('lokasi', document.getElementById('kgLokasi').value); 
        fd.append('type', 'kegiatan');
        
        const files = document.getElementById('kgGambar').files; 
        if (files.length === 0) { showToast('Pilih gambar!', 'error'); return; }
        
        for (let f of files) {
            if (f.size > 800 * 1024) {
                showToast(`Ukuran gambar "${f.name}" melebihi 800 KB!`, 'error');
                return;
            }
            fd.append('gambar', f);
        }
        
        try {
            const res = await apiFetch(`${API_BASE}/superadmin-api/kegiatan`, { method: 'POST', headers: { 'Authorization': `Bearer ${adminToken}` }, body: fd });
            const data = await res.json(); 
            if (data.success) { showToast('Berhasil!', 'success'); closeModal(); loadKegiatan(); loadDashboard(); } 
            else showToast(data.message, 'error');
        } catch (err) { showToast('Error: ' + err.message, 'error'); }
    }); 
    
    openModal(); 
    
    setTimeout(() => { 
        if (typeof CKEDITOR !== 'undefined') { 
            if (CKEDITOR.instances.kgDeskripsi) {
                CKEDITOR.instances.kgDeskripsi.destroy(true); 
            }
            CKEDITOR.replace('kgDeskripsi', { versionCheck: false }); 
        } 
    }, 200);
}

async function editKegiatan(id) {
    const k = tableState.kegiatan.data.find(x => x.id === id); if (!k) return showToast('Tidak ditemukan', 'error');
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <h3>Edit Kegiatan</h3>
        <form id="editKegiatanForm" enctype="multipart/form-data">
            <div class="form-group"><label>Judul</label><input type="text" id="ekJudul" value="${k.judul.replace(/"/g, '&quot;')}" required></div>
            <div class="form-group"><label>Deskripsi</label><textarea id="ekDeskripsi" required>${k.deskripsi}</textarea></div>
            <div class="form-group"><label>Tanggal</label><input type="date" id="ekTanggal" value="${k.tanggal.split('T')[0]}" required></div>
            <div class="form-group"><label>Lokasi</label><input type="text" id="ekLokasi" value="${k.lokasi.replace(/"/g, '&quot;')}" required></div>
            <div class="form-group"><label>Gambar Baru (Maks 800 KB/file)</label><div class="file-input-wrapper"><label for="ekGambar" class="file-input-label">Upload baru</label><input type="file" id="ekGambar" multiple accept="image/*"></div><div id="ekPreview" class="image-preview" style="margin-top:10px; display:flex; gap:10px; flex-wrap:wrap;"></div></div>
            <input type="hidden" id="ekId" value="${id}">
            <div class="modal-buttons"><button type="button" class="btn-cancel" onclick="closeModal()">Batal</button><button type="submit" class="btn-submit">Update</button></div>
        </form>`;
        
    document.getElementById('ekGambar').addEventListener('change', function(e) {
        document.getElementById('ekPreview').innerHTML = '';
        Array.from(e.target.files).forEach(f => { const r = new FileReader(); r.onload = ev => { document.getElementById('ekPreview').innerHTML += `<img src="${ev.target.result}" style="width:80px;height:80px;object-fit:cover;">`; }; r.readAsDataURL(f); });
    });
    
    document.getElementById('editKegiatanForm').addEventListener('submit', async (e) => {
        e.preventDefault(); const fd = new FormData(); 
        fd.append('judul', document.getElementById('ekJudul').value);
        
        let deskripsiVal = document.getElementById('ekDeskripsi').value;
        if (typeof CKEDITOR !== 'undefined' && CKEDITOR.instances.ekDeskripsi) {
            deskripsiVal = CKEDITOR.instances.ekDeskripsi.getData();
        }
        fd.append('deskripsi', deskripsiVal);

        fd.append('tanggal', document.getElementById('ekTanggal').value); 
        fd.append('lokasi', document.getElementById('ekLokasi').value); 
        fd.append('type', 'kegiatan');
        
        const files = document.getElementById('ekGambar').files;
        for (let f of files) {
            if (f.size > 800 * 1024) {
                showToast(`Ukuran gambar "${f.name}" melebihi 800 KB!`, 'error');
                return;
            }
            fd.append('gambar', f);
        }
        
        try {
            const res = await apiFetch(`${API_BASE}/superadmin-api/kegiatan/${id}`, { method: 'PUT', headers: { 'Authorization': `Bearer ${adminToken}` }, body: fd });
            const data = await res.json(); 
            if (data.success) { showToast('Update berhasil!', 'success'); closeModal(); loadKegiatan(); } 
            else showToast(data.message, 'error');
        } catch (err) { showToast('Error: ' + err.message, 'error'); }
    }); 
    
    openModal(); 
    
    setTimeout(() => { 
        if (typeof CKEDITOR !== 'undefined') { 
            if (CKEDITOR.instances.ekDeskripsi) {
                CKEDITOR.instances.ekDeskripsi.destroy(true); 
            }
            CKEDITOR.replace('ekDeskripsi', { versionCheck: false }); 
        } 
    }, 200);
}

async function deleteKegiatan(id) {
    showCustomConfirm('Hapus kegiatan ini?', async () => {
        await apiFetch(`${API_BASE}/superadmin-api/kegiatan/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${adminToken}` } });
        showToast('Berhasil dihapus!', 'success'); loadKegiatan(); loadDashboard();
    });
}

// ==== PERBAIKAN: HAPUS SEMUA KEGIATAN ====
async function deleteAllKegiatan() {
    showCustomConfirm('PERINGATAN: Apakah Anda yakin ingin menghapus SEMUA data kegiatan? Data tidak dapat dikembalikan.', async () => {
        const res = await apiFetch(`${API_BASE}/superadmin-api/kegiatan/all`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${adminToken}` } });
        const data = await res.json();
        if (data.success) { showToast('Semua kegiatan berhasil dihapus!', 'success'); loadKegiatan(); loadDashboard(); } 
        else { showToast(data.message, 'error'); }
    });
}

// ==================== GALERI ====================
async function loadGaleri() {
    try {
        const res = await apiFetch(`${API_BASE}/superadmin-api/galeri`, { headers: { 'Authorization': `Bearer ${adminToken}` } });
        const data = await res.json(); if (data.success) { tableState.galeri.data = data.data; renderGaleri(); }
    } catch(e) {}
}

function renderGaleri() {
    const state = tableState.galeri;
    const filtered = state.data.filter(item => searchMatch(item, state.search));
    const totalPages = Math.ceil(filtered.length / PAGE_LIMIT) || 1;
    if (state.page > totalPages) state.page = totalPages;
    const paginated = filtered.slice((state.page - 1) * PAGE_LIMIT, state.page * PAGE_LIMIT);
    const tbody = document.getElementById('galeriTable');
    if (paginated.length) {
        tbody.innerHTML = paginated.map(g => `<tr><td>${escapeHtml(g.deskripsi)}</td><td>${escapeHtml(g.kegiatan)}</td><td><button class="btn-delete" onclick="deleteGaleri('${g.id}')">Hapus</button></td></tr>`).join('');
    } else tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;">Data tidak ditemukan</td></tr>';
    renderPagination('galeri', totalPages);
}

function openGaleriForm() {
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `<h3>Tambah Galeri</h3><form id="galeriForm" enctype="multipart/form-data"><div class="form-group"><label>Deskripsi</label><textarea id="glDeskripsi" required></textarea></div><div class="form-group"><label>Kegiatan (Opsional)</label><input type="text" id="glKegiatan" placeholder="Umum"></div><div class="form-group"><label>Foto (Max 10 file, maks 800 KB/file)</label><div class="file-input-wrapper"><label for="glFoto" class="file-input-label">Upload foto</label><input type="file" id="glFoto" multiple accept="image/*"></div><div id="glPreview" class="image-preview" style="margin-top:10px; display:flex; gap:10px; flex-wrap:wrap;"></div></div><div class="modal-buttons"><button type="button" class="btn-cancel" onclick="closeModal()">Batal</button><button type="submit" class="btn-submit">Simpan</button></div></form>`;
    document.getElementById('glFoto').addEventListener('change', function(e) {
        document.getElementById('glPreview').innerHTML = '';
        Array.from(e.target.files).forEach(f => { const r = new FileReader(); r.onload = ev => { document.getElementById('glPreview').innerHTML += `<img src="${ev.target.result}" style="width:80px;height:80px;object-fit:cover;border-radius:5px;">`; }; r.readAsDataURL(f); });
    });
    document.getElementById('galeriForm').addEventListener('submit', async (e) => {
        e.preventDefault(); const fd = new FormData(); fd.append('deskripsi', document.getElementById('glDeskripsi').value); fd.append('kegiatan', document.getElementById('glKegiatan').value || 'Umum'); fd.append('type', 'galeri');
        const files = document.getElementById('glFoto').files; if (!files.length) return showToast('Pilih foto!', 'error');
        
        for (let f of files) {
            if (f.size > 800 * 1024) {
                showToast(`Ukuran foto "${f.name}" melebihi 800 KB!`, 'error');
                return;
            }
            fd.append('foto', f);
        }
        
        const res = await apiFetch(`${API_BASE}/superadmin-api/galeri`, { method: 'POST', headers: { 'Authorization': `Bearer ${adminToken}` }, body: fd });
        const data = await res.json(); if (data.success) { showToast('Berhasil!', 'success'); closeModal(); loadGaleri(); loadDashboard(); } else showToast(data.message, 'error');
    }); openModal();
}

async function deleteGaleri(id) {
    showCustomConfirm('Hapus foto ini?', async () => {
        await apiFetch(`${API_BASE}/superadmin-api/galeri/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${adminToken}` } });
        showToast('Dihapus!', 'success'); loadGaleri(); loadDashboard();
    });
}

// ==== PERBAIKAN: HAPUS SEMUA GALERI ====
async function deleteAllGaleri() {
    showCustomConfirm('PERINGATAN: Apakah Anda yakin ingin menghapus SEMUA data galeri? Data tidak dapat dikembalikan.', async () => {
        const res = await apiFetch(`${API_BASE}/superadmin-api/galeri/all`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${adminToken}` } });
        const data = await res.json();
        if (data.success) { showToast('Semua galeri berhasil dihapus!', 'success'); loadGaleri(); loadDashboard(); } 
        else { showToast(data.message, 'error'); }
    });
}

// ==================== DOKUMEN ====================
async function loadDokumen() {
    try {
        const res = await apiFetch(`${API_BASE}/superadmin-api/dokumen`, { headers: { 'Authorization': `Bearer ${adminToken}` } });
        const data = await res.json(); if (data.success) { tableState.dokumen.data = data.data; renderDokumen(); }
    } catch(e) {}
}

function renderDokumen() {
    const state = tableState.dokumen;
    const filtered = state.data.filter(item => searchMatch(item, state.search));
    const totalPages = Math.ceil(filtered.length / PAGE_LIMIT) || 1;
    if (state.page > totalPages) state.page = totalPages;
    const paginated = filtered.slice((state.page - 1) * PAGE_LIMIT, state.page * PAGE_LIMIT);
    const tbody = document.getElementById('dokumenTable');
    if (paginated.length) {
        tbody.innerHTML = paginated.map(d => `<tr><td>${escapeHtml(d.judul)}</td><td>${new Date(d.tglDibuat).toLocaleDateString('id-ID')}</td><td><button class="btn-delete" onclick="deleteDokumen('${d.id}')">Hapus</button></td></tr>`).join('');
    } else tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;">Data tidak ditemukan</td></tr>';
    renderPagination('dokumen', totalPages);
}

function openDokumenForm() {
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `<h3>Tambah Dokumen</h3><form id="dokumenForm" enctype="multipart/form-data"><div class="form-group"><label>Judul</label><input type="text" id="dkJudul" required></div><div class="form-group"><label>Deskripsi</label><textarea id="dkDeskripsi"></textarea></div><div class="form-group"><label>File (Max 5)</label><div class="file-input-wrapper"><label for="dkFile" class="file-input-label">Upload file</label><input type="file" id="dkFile" multiple></div><div id="dkPreview" style="margin-top:10px; font-size:12px; color:#666;"></div></div><div class="modal-buttons"><button type="button" class="btn-cancel" onclick="closeModal()">Batal</button><button type="submit" class="btn-submit">Simpan</button></div></form>`;
    document.getElementById('dkFile').addEventListener('change', function(e) { document.getElementById('dkPreview').innerHTML = `<i class="fas fa-file"></i> ${this.files.length} file dipilih`; });
    document.getElementById('dokumenForm').addEventListener('submit', async (e) => {
        e.preventDefault(); const fd = new FormData(); fd.append('judul', document.getElementById('dkJudul').value); fd.append('deskripsi', document.getElementById('dkDeskripsi').value); fd.append('type', 'dokumen');
        const files = document.getElementById('dkFile').files; if (!files.length) return showToast('Pilih file!', 'error');
        for (let f of files) fd.append('file', f);
        const res = await apiFetch(`${API_BASE}/superadmin-api/dokumen`, { method: 'POST', headers: { 'Authorization': `Bearer ${adminToken}` }, body: fd });
        const data = await res.json(); if (data.success) { showToast('Berhasil!', 'success'); closeModal(); loadDokumen(); loadDashboard(); } else showToast(data.message, 'error');
    }); openModal();
}

async function deleteDokumen(id) {
    showCustomConfirm('Hapus dokumen ini?', async () => {
        await apiFetch(`${API_BASE}/superadmin-api/dokumen/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${adminToken}` } });
        showToast('Dihapus!', 'success'); loadDokumen(); loadDashboard();
    });
}

// ==== PERBAIKAN: HAPUS SEMUA DOKUMEN ====
async function deleteAllDokumen() {
    showCustomConfirm('PERINGATAN: Apakah Anda yakin ingin menghapus SEMUA data dokumen? Data tidak dapat dikembalikan.', async () => {
        const res = await apiFetch(`${API_BASE}/superadmin-api/dokumen/all`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${adminToken}` } });
        const data = await res.json();
        if (data.success) { showToast('Semua dokumen berhasil dihapus!', 'success'); loadDokumen(); loadDashboard(); } 
        else { showToast(data.message, 'error'); }
    });
}

// ==================== ASPIRASI ====================
async function loadAspirasi() {
    try {
        const res = await apiFetch(`${API_BASE}/superadmin-api/aspirasi`, { headers: { 'Authorization': `Bearer ${adminToken}` } });
        const data = await res.json(); if (data.success) { tableState.aspirasi.data = data.data; renderAspirasi(); }
    } catch(e) {}
}

function renderAspirasi() {
    const state = tableState.aspirasi;
    const filtered = state.data.filter(item => searchMatch(item, state.search));
    const totalPages = Math.ceil(filtered.length / PAGE_LIMIT) || 1;
    if (state.page > totalPages) state.page = totalPages;
    const paginated = filtered.slice((state.page - 1) * PAGE_LIMIT, state.page * PAGE_LIMIT);
    const tbody = document.getElementById('aspirasiTable');
    if (paginated.length) {
        tbody.innerHTML = paginated.map(a => `<tr><td>${escapeHtml(a.nama)}</td><td>${escapeHtml(a.email)}</td><td>${escapeHtml(a.judul)}</td><td><span class="status-badge ${a.dibaca ? 'dibaca' : 'belum'}">${a.dibaca ? 'Dibaca' : 'Belum dibaca'}</span></td><td><button class="btn-view" onclick="viewAspirasiDetail('${a.id}')">Lihat</button> ${!a.dibaca ? `<button class="btn-edit" onclick="markAsRead('${a.id}')">Tandai dibaca</button>` : ''} <button class="btn-delete" onclick="deleteAspirasi('${a.id}')">Hapus</button></td></tr>`).join('');
    } else tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Data tidak ditemukan</td></tr>';
    renderPagination('aspirasi', totalPages);
}

async function viewAspirasiDetail(id) {
    const a = tableState.aspirasi.data.find(x => x.id === id); if (!a) return;
    const tanggal = new Date(a.tanggal).toLocaleString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    document.getElementById('modalBody').innerHTML = `
        <div class="aspirasi-detail" style="max-width: 100%; text-align: left;">
            <h3 style="text-align: center; margin-bottom: 25px; color: #2563eb; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px;">📋 Detail Aspirasi</h3>
            <div class="detail-row"><label>👤 Nama:</label><p><strong>${escapeHtml(a.nama)}</strong></p></div>
            <div class="detail-row"><label>📧 Email:</label><p><a href="mailto:${a.email}" style="color: #2563eb; text-decoration: none;">${escapeHtml(a.email)}</a></p></div>
            <div class="detail-row"><label>✍️ Judul:</label><p><strong>${escapeHtml(a.judul)}</strong></p></div>
            <div class="detail-row"><label>📅 Tanggal Dikirim:</label><p>${tanggal}</p></div>
            <div class="detail-row"><label>🔖 Status:</label><p><span class="status-badge ${a.dibaca ? 'dibaca' : 'belum'}" style="padding: 4px 10px; border-radius: 12px; font-size: 12px; font-weight: bold; background: ${a.dibaca ? '#d1fae5' : '#fef3c7'}; color: ${a.dibaca ? '#065f46' : '#92400e'};">${a.dibaca ? '✅ Sudah Dibaca' : '❌ Belum Dibaca'}</span></p></div>
            <div class="detail-row" style="margin-bottom: 8px;"><label>💬 Isi Aspirasi:</label></div>
            <div style="background: #f8fafc; padding: 16px; border-radius: 8px; margin-bottom: 25px; max-height: 300px; overflow-y: auto; word-wrap: break-word; white-space: pre-wrap; border: 1px solid #e2e8f0; border-left: 4px solid #2563eb; font-size: 14.5px; line-height: 1.6;">${escapeHtml(a.isi || '-')}</div>
            <div class="modal-buttons" style="margin-top: 10px; display: flex; gap: 12px;">
                <button type="button" class="btn-cancel" onclick="closeModal()" style="flex: 1; padding: 10px; border-radius: 8px; border: none; background: #e2e8f0; cursor: pointer; font-weight: bold;">Tutup</button>
                ${!a.dibaca ? `<button type="button" class="btn-submit" onclick="markAsRead('${a.id}'); closeModal();" style="flex: 1; padding: 10px; border-radius: 8px; border: none; background: #2563eb; color: white; cursor: pointer; font-weight: bold;">Tandai Sudah Dibaca</button>` : ''}
            </div>
        </div>
    `;
    openModal();
}

async function markAsRead(id) {
    await apiFetch(`${API_BASE}/superadmin-api/aspirasi/${id}/baca`, { method: 'PUT', headers: { 'Authorization': `Bearer ${adminToken}` } });
    showToast('Ditandai dibaca!', 'success'); loadAspirasi();
}

async function deleteAspirasi(id) {
    showCustomConfirm('Hapus aspirasi ini?', async () => {
        await apiFetch(`${API_BASE}/superadmin-api/aspirasi/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${adminToken}` } });
        showToast('Dihapus!', 'success'); loadAspirasi(); loadDashboard();
    });
}

// ==== PERBAIKAN: HAPUS SEMUA ASPIRASI ====
async function deleteAllAspirasi() {
    showCustomConfirm('PERINGATAN: Apakah Anda yakin ingin menghapus SEMUA data aspirasi? Data tidak dapat dikembalikan.', async () => {
        const res = await apiFetch(`${API_BASE}/superadmin-api/aspirasi/all`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${adminToken}` } });
        const data = await res.json();
        if (data.success) { showToast('Semua aspirasi berhasil dihapus!', 'success'); loadAspirasi(); loadDashboard(); } 
        else { showToast(data.message, 'error'); }
    });
}

// ==================== KELOLA ADMIN ====================
async function loadAdmins() {
    try {
        const res = await apiFetch(`${API_BASE}/superadmin-api/admins`, { headers: { 'Authorization': `Bearer ${adminToken}` } });
        const data = await res.json(); if (data.success) { tableState.users.data = data.data; renderAdmins(); }
    } catch(e) {}
}

function renderAdmins() {
    const state = tableState.users;
    const filtered = state.data.filter(item => searchMatch(item, state.search));
    const totalPages = Math.ceil(filtered.length / PAGE_LIMIT) || 1;
    if (state.page > totalPages) state.page = totalPages;
    const paginated = filtered.slice((state.page - 1) * PAGE_LIMIT, state.page * PAGE_LIMIT);
    const tbody = document.getElementById('adminTable');
    if (paginated.length) {
        tbody.innerHTML = paginated.map(u => `<tr><td>${escapeHtml(u.username)}</td><td><span class="status-badge dibaca">Admin</span></td><td>${new Date(u.createdAt).toLocaleDateString('id-ID')}</td><td><button class="btn-delete" onclick="deleteAdmin('${u.id}', '${u.username}')">Hapus</button></td></tr>`).join('');
    } else tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;">Data tidak ditemukan</td></tr>';
    renderPagination('users', totalPages);
}

function openTambahAdminForm() {
    document.getElementById('modalBody').innerHTML = `<h3>Tambah Admin</h3><form id="tambahAdminForm"><div class="form-group"><label>Username</label><input type="text" id="newUser" required></div><div class="form-group"><label>Password</label><input type="password" id="newPass" required></div><div class="modal-buttons"><button type="button" class="btn-cancel" onclick="closeModal()">Batal</button><button type="submit" class="btn-submit">Simpan</button></div></form>`;
    document.getElementById('tambahAdminForm').addEventListener('submit', async (e) => {
        e.preventDefault(); const u = document.getElementById('newUser').value, p = document.getElementById('newPass').value;
        if(u.length < 3) return showToast('Username min 3 char', 'error'); if(p.length < 4) return showToast('Password min 4 char', 'error');
        const res = await apiFetch(`${API_BASE}/superadmin-api/admins`, { method: 'POST', headers: { 'Authorization': `Bearer ${adminToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ username: u, password: p }) });
        const data = await res.json(); if(data.success) { showToast('Admin ditambah!', 'success'); closeModal(); loadAdmins(); } else showToast(data.message, 'error');
    }); openModal();
}

async function deleteAdmin(id, user) {
    showCustomConfirm(`Hapus admin "${user}"?`, async () => {
        await apiFetch(`${API_BASE}/superadmin-api/admins/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${adminToken}` } });
        showToast('Dihapus!', 'success'); loadAdmins();
    });
}

// ==== PERBAIKAN: HAPUS SEMUA ADMIN ====
async function deleteAllAdmins() {
    showCustomConfirm('PERINGATAN: Yakin menghapus SEMUA akun admin? (Akun Super Admin Anda akan tetap aman).', async () => {
        const res = await apiFetch(`${API_BASE}/superadmin-api/admins/all`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${adminToken}` } });
        const data = await res.json();
        if (data.success) { showToast('Semua admin dihapus!', 'success'); loadAdmins(); } 
        else { showToast(data.message, 'error'); }
    });
}

// ==================== RIWAYAT ====================
async function loadActivities() {
    try {
        const res = await apiFetch(`${API_BASE}/superadmin-api/activity-logs`, { headers: { 'Authorization': `Bearer ${adminToken}` } });
        const data = await res.json(); if (data.success) { tableState.activity.data = data.data; renderActivities(); }
    } catch(e) {}
}

function renderActivities() {
    const state = tableState.activity;
    const filtered = state.data.filter(item => searchMatch(item, state.search));
    const totalPages = Math.ceil(filtered.length / PAGE_LIMIT) || 1;
    if (state.page > totalPages) state.page = totalPages;
    const paginated = filtered.slice((state.page - 1) * PAGE_LIMIT, state.page * PAGE_LIMIT);
    const tbody = document.getElementById('activityTable');
    if (paginated.length) {
        tbody.innerHTML = paginated.map(l => `<tr><td>${new Date(l.created_at).toLocaleString('id-ID')}</td><td>${escapeHtml(l.username)}</td><td><span class="status-badge ${l.role === 'superadmin' ? 'dibaca' : 'belum'}">${l.role}</span></td><td>${escapeHtml(l.action)} <strong>${escapeHtml(l.target_name)}</strong></td><td>${escapeHtml(l.target_type)} <small>(${l.target_id})</small></td></tr>`).join('');
    } else tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Data tidak ditemukan</td></tr>';
    renderPagination('activity', totalPages);
}

async function deleteAllActivities() {
    showCustomConfirm('Hapus SEMUA riwayat?', async () => {
        const res = await apiFetch(`${API_BASE}/superadmin-api/activity-logs`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${adminToken}` } });
        const data = await res.json(); if(data.success) { showToast('Semua dihapus!', 'success'); loadActivities(); } else showToast(data.message, 'error');
    });
}

function openModal() { document.getElementById('formModal').classList.add('show'); }
function closeModal() { document.getElementById('formModal').classList.remove('show'); }
document.getElementById('formModal').addEventListener('click', (e) => { if (e.target === document.getElementById('formModal')) closeModal(); });

window.handleSearch = handleSearch; window.changePage = changePage;
window.openKegiatanForm = openKegiatanForm; window.openGaleriForm = openGaleriForm; window.openDokumenForm = openDokumenForm; window.openTambahAdminForm = openTambahAdminForm;
window.editKegiatan = editKegiatan; window.deleteKegiatan = deleteKegiatan; window.deleteGaleri = deleteGaleri; window.deleteDokumen = deleteDokumen; window.deleteAspirasi = deleteAspirasi; window.viewAspirasiDetail = viewAspirasiDetail; window.markAsRead = markAsRead; window.deleteAdmin = deleteAdmin; 

// EXPOSE FUNGSI DELETE ALL
window.deleteAllKegiatan = deleteAllKegiatan;
window.deleteAllGaleri = deleteAllGaleri;
window.deleteAllDokumen = deleteAllDokumen;
window.deleteAllAspirasi = deleteAllAspirasi;
window.deleteAllAdmins = deleteAllAdmins;
window.deleteAllActivities = deleteAllActivities; 
window.closeModal = closeModal;

if (adminToken) {
    const user = decodeToken(adminToken);
    if (user && user.role === 'superadmin') {
        if (user.exp && user.exp <= Math.floor(Date.now() / 1000)) { localStorage.removeItem('superadminToken'); adminToken = null; showLoginForm(); }
        else { scheduleAutoLogout(adminToken); showAdminDashboard(); }
    } else { localStorage.removeItem('superadminToken'); showLoginForm(); }
} else { showLoginForm(); }