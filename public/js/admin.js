// ===== DYNAMIC API BASE URL =====
const API_BASE_URL = window.location.origin;

let adminToken = localStorage.getItem('adminToken');
let tokenExpiryTimer = null;

// ===== TOKEN UTILITIES =====
function getTokenPayload(token) {
    try {
        const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        return JSON.parse(atob(base64));
    } catch (e) { return null; }
}

function isTokenExpired(token) {
    const payload = getTokenPayload(token);
    if (!payload || !payload.exp) return true;
    return Date.now() >= payload.exp * 1000;
}

function doAutoLogout(reason) {
    if (tokenExpiryTimer) clearTimeout(tokenExpiryTimer);
    if (window.adminRefreshInterval) clearInterval(window.adminRefreshInterval);
    localStorage.removeItem('adminToken');
    adminToken = null;
    showLoginForm();
    alert('⚠️ ' + (reason || 'Sesi telah berakhir. Silakan login kembali.'));
}

// Jadwalkan auto logout tepat saat token expired
function scheduleAutoLogout(token) {
    if (tokenExpiryTimer) clearTimeout(tokenExpiryTimer);
    const payload = getTokenPayload(token);
    if (!payload || !payload.exp) return;

    const msUntilExpiry = (payload.exp * 1000) - Date.now();
    if (msUntilExpiry <= 0) {
        doAutoLogout('Sesi telah berakhir. Silakan login kembali.');
        return;
    }

    const menit = Math.round(msUntilExpiry / 1000 / 60);
    console.log(`⏱️ Token akan expired dalam ${menit} menit`);

    tokenExpiryTimer = setTimeout(() => {
        doAutoLogout('Sesi kamu telah berakhir. Silakan login kembali.');
    }, msUntilExpiry);
}

// Intercept fetch — auto logout kalau server return 401
const _originalFetch = window.fetch.bind(window);
window.fetch = async function(...args) {
    const response = await _originalFetch(...args);
    if (response.status === 401 && adminToken) {
        doAutoLogout('Sesi tidak valid atau telah berakhir. Silakan login kembali.');
    }
    return response;
};

// ✅ Tunggu DOM siap dulu sebelum cek token & attach event
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('loginForm').addEventListener('submit', handleLogin);

    if (adminToken) {
        if (isTokenExpired(adminToken)) {
            localStorage.removeItem('adminToken');
            adminToken = null;
            showLoginForm();
            alert('⚠️ Sesi sebelumnya telah berakhir. Silakan login kembali.');
        } else {
            scheduleAutoLogout(adminToken);
            showAdminDashboard();
        }
    } else {
        showLoginForm();
    }
});

async function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
        const response = await fetch(`${API_BASE_URL}/admin-api/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            if (data.role === 'superadmin') {
                alert('Akses ditolak. Silakan login melalui halaman Super Admin.');
                return;
            }
            
            adminToken = data.token;
            localStorage.setItem('adminToken', adminToken);
            scheduleAutoLogout(adminToken); // ✅ auto logout saat token expired
            document.getElementById('loginUsername').value = '';
            document.getElementById('loginPassword').value = '';
            showAdminDashboard();
        } else {
            alert('Login gagal: ' + data.message);
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Terjadi kesalahan saat login');
    }
}

function showLoginForm() {
    document.getElementById('loginSection').style.display = 'flex';
    document.getElementById('adminSection').style.display = 'none';
}

function showAdminDashboard() {
    document.getElementById('loginSection').style.display = 'none';
    document.getElementById('adminSection').style.display = 'flex';
    setupAdminNav();
    loadDashboard();
    
    if (window.adminRefreshInterval) clearInterval(window.adminRefreshInterval);
    window.adminRefreshInterval = setInterval(() => {
        const activePage = document.querySelector('.admin-page.active');
        if (!activePage) return;
        const pageId = activePage.id;
        
        if (pageId === 'dashboard') {
            loadDashboard();
        } else if (pageId === 'kegiatan') {
            loadKegiatan();
            loadDashboard();
        } else if (pageId === 'galeri') {
            loadGaleri();
            loadDashboard();
        } else if (pageId === 'dokumen') {
            loadDokumen();
            loadDashboard();
        } else if (pageId === 'aspirasi') {
            loadAspirasi();
            loadDashboard();
        }
    }, 15000);
}

function setupAdminNav() {
    document.querySelectorAll('[data-menu]').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const menu = link.getAttribute('data-menu');
            showAdminPage(menu);
        });
    });
    
    document.getElementById('logoutBtn').addEventListener('click', () => {
        if (tokenExpiryTimer) clearTimeout(tokenExpiryTimer);
        if (window.adminRefreshInterval) clearInterval(window.adminRefreshInterval);
        localStorage.removeItem('adminToken');
        adminToken = null;
        showLoginForm();
    });
}

function showAdminPage(pageName) {
    document.querySelectorAll('.admin-page').forEach(page => page.classList.remove('active'));
    document.getElementById(pageName).classList.add('active');
    
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    document.querySelector(`[data-menu="${pageName}"]`).classList.add('active');
    
    if (pageName === 'kegiatan') loadKegiatan();
    if (pageName === 'galeri') loadGaleri();
    if (pageName === 'dokumen') loadDokumen();
    if (pageName === 'aspirasi') loadAspirasi();
}

async function loadDashboard() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/home`);
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('totalKegiatanStat').textContent = data.data.totalKegiatan;
            document.getElementById('totalGaleriStat').textContent = data.data.totalGaleri;
            document.getElementById('totalDokumenStat').textContent = data.data.totalDokumen;
            await loadTotalAspirasi();
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

async function loadTotalAspirasi() {
    try {
        const response = await fetch(`${API_BASE_URL}/admin-api/aspirasi`, {
            headers: { 'Authorization': `Bearer ${adminToken}` }
        });
        const data = await response.json();
        if (data.success) {
            document.getElementById('totalAspirasimStat').textContent = data.data.length;
        }
    } catch (error) {
        console.error('Error loading total aspirasi:', error);
        document.getElementById('totalAspirasimStat').textContent = '0';
    }
}

// ===== KEGIATAN =====
async function loadKegiatan() {
    try {
        const response = await fetch(`${API_BASE_URL}/admin-api/kegiatan`, {
            headers: { 'Authorization': `Bearer ${adminToken}` }
        });
        const data = await response.json();
        const tbody = document.getElementById('kegiatanTable');
        tbody.innerHTML = '';
        if (data.success && data.data.length > 0) {
            data.data.forEach(kegiatan => {
                const row = tbody.insertRow();
                
                const cellJudul = row.insertCell(0);
                cellJudul.style.whiteSpace = 'nowrap';
                cellJudul.style.overflow = 'hidden';
                cellJudul.style.textOverflow = 'ellipsis';
                cellJudul.style.maxWidth = '180px';
                cellJudul.textContent = kegiatan.judul;
                
                const cellTanggal = row.insertCell(1);
                cellTanggal.style.whiteSpace = 'nowrap';
                cellTanggal.textContent = new Date(kegiatan.tanggal).toLocaleDateString('id-ID');
                
                const cellLokasi = row.insertCell(2);
                cellLokasi.style.whiteSpace = 'nowrap';
                cellLokasi.style.overflow = 'hidden';
                cellLokasi.style.textOverflow = 'ellipsis';
                cellLokasi.style.maxWidth = '180px';
                cellLokasi.textContent = kegiatan.lokasi;
                
                const cellAksi = row.insertCell(3);
                cellAksi.style.textAlign = 'center';
                cellAksi.style.whiteSpace = 'nowrap';
                cellAksi.style.verticalAlign = 'middle';
                cellAksi.style.padding = '8px 8px';
                
                const btnEdit = document.createElement('button');
                btnEdit.className = 'btn-edit';
                btnEdit.textContent = 'Edit';
                btnEdit.style.margin = '0 2px';
                btnEdit.style.display = 'inline-flex';
                btnEdit.style.alignItems = 'center';
                btnEdit.onclick = () => editKegiatan(kegiatan.id);
                
                const btnDelete = document.createElement('button');
                btnDelete.className = 'btn-delete';
                btnDelete.textContent = 'Hapus';
                btnDelete.style.margin = '0 2px';
                btnDelete.style.display = 'inline-flex';
                btnDelete.style.alignItems = 'center';
                btnDelete.onclick = () => deleteKegiatan(kegiatan.id);
                
                cellAksi.appendChild(btnEdit);
                cellAksi.appendChild(btnDelete);
            });
        } else {
            tbody.innerHTML = '<tr class="placeholder-row"><td colspan="4" style="text-align:center; padding:2rem;">Belum ada kegiatan</td></tr>';
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error loading kegiatan');
    }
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
                <label>Gambar (Max 5 file)</label>
                <div class="file-input-wrapper">
                    <label for="kgGambar" class="file-input-label">Klik untuk upload gambar</label>
                    <input type="file" id="kgGambar" multiple accept="image/*">
                </div>
                <div id="kgPreview" class="image-preview" style="margin-top:10px; display:flex; gap:10px; flex-wrap:wrap;"></div>
            </div>
            <div class="modal-buttons"><button type="button" class="btn-cancel" onclick="closeModal()">Batal</button><button type="submit" class="btn-submit">Simpan</button></div>
        </form>
    `;
    const fileInput = document.getElementById('kgGambar');
    const preview = document.getElementById('kgPreview');
    fileInput.addEventListener('change', function(e) {
        preview.innerHTML = '';
        const files = Array.from(e.target.files);
        files.forEach(file => {
            const reader = new FileReader();
            reader.onload = (ev) => {
                const img = document.createElement('img');
                img.src = ev.target.result;
                img.style.width = '80px';
                img.style.height = '80px';
                img.style.objectFit = 'cover';
                img.style.borderRadius = '5px';
                preview.appendChild(img);
            };
            reader.readAsDataURL(file);
        });
    });
    document.getElementById('kegiatanForm').addEventListener('submit', submitKegiatan);
    openModal();

    // AKTIFKAN FITUR EDITOR WORD
    setTimeout(() => {
        if(typeof CKEDITOR !== 'undefined') {
            if(CKEDITOR.instances.kgDeskripsi) {
                CKEDITOR.instances.kgDeskripsi.destroy(true);
            }
            CKEDITOR.replace('kgDeskripsi');
        }
    }, 200);
}

async function submitKegiatan(e) {
    e.preventDefault();
    const formData = new FormData();
    formData.append('judul', document.getElementById('kgJudul').value);
    
    // AMBIL DATA DARI EDITOR JIKA ADA
    const deskripsiVal = typeof CKEDITOR !== 'undefined' ? CKEDITOR.instances.kgDeskripsi.getData() : document.getElementById('kgDeskripsi').value;
    formData.append('deskripsi', deskripsiVal);

    formData.append('tanggal', document.getElementById('kgTanggal').value);
    formData.append('lokasi', document.getElementById('kgLokasi').value);
    formData.append('type', 'kegiatan');
    const files = document.getElementById('kgGambar').files;
    if(files.length === 0) { alert('Pilih minimal 1 gambar!'); return; }
    for(let f of files) formData.append('gambar', f);
    try {
        const response = await fetch(`${API_BASE_URL}/admin-api/kegiatan`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${adminToken}` },
            body: formData
        });
        const data = await response.json();
        if(data.success) {
            alert('✅ Kegiatan berhasil ditambahkan');
            closeModal();
            loadKegiatan();
            loadDashboard();
        } else {
            alert('❌ Error: ' + data.message);
        }
    } catch(err) { alert('Error: ' + err.message); }
}

async function editKegiatan(id) {
    const res = await fetch(`${API_BASE_URL}/admin-api/kegiatan`, { headers: { 'Authorization': `Bearer ${adminToken}` } });
    const data = await res.json();
    const k = data.data.find(x => x.id === id);
    if (!k) { alert('Kegiatan tidak ditemukan'); return; }
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <h3>Edit Kegiatan</h3>
        <form id="editKegiatanForm" enctype="multipart/form-data">
            <div class="form-group"><label>Judul</label><input type="text" id="ekJudul" value="${k.judul.replace(/"/g, '&quot;')}" required></div>
            <div class="form-group"><label>Deskripsi</label><textarea id="ekDeskripsi" required>${k.deskripsi}</textarea></div>
            <div class="form-group"><label>Tanggal</label><input type="date" id="ekTanggal" value="${k.tanggal.split('T')[0]}" required></div>
            <div class="form-group"><label>Lokasi</label><input type="text" id="ekLokasi" value="${k.lokasi.replace(/"/g, '&quot;')}" required></div>
            <div class="form-group">
                <label>Gambar Baru (Opsional)</label>
                <div class="file-input-wrapper">
                    <label for="ekGambar" class="file-input-label">Upload gambar baru</label>
                    <input type="file" id="ekGambar" multiple accept="image/*">
                </div>
                <div id="ekPreview" class="image-preview"></div>
            </div>
            <input type="hidden" id="ekId" value="${id}">
            <div class="modal-buttons"><button type="button" class="btn-cancel" onclick="closeModal()">Batal</button><button type="submit" class="btn-submit">Update</button></div>
        </form>
    `;
    const fileInput = document.getElementById('ekGambar');
    const preview = document.getElementById('ekPreview');
    fileInput.addEventListener('change', function(e) {
        preview.innerHTML = '';
        for(let file of e.target.files) {
            const reader = new FileReader();
            reader.onload = (ev) => {
                const img = document.createElement('img');
                img.src = ev.target.result;
                img.style.width = '80px';
                img.style.height = '80px';
                preview.appendChild(img);
            };
            reader.readAsDataURL(file);
        }
    });
    document.getElementById('editKegiatanForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData();
        formData.append('judul', document.getElementById('ekJudul').value);
        
        // AMBIL DATA DARI EDITOR SAAT EDIT
        const deskripsiVal = typeof CKEDITOR !== 'undefined' ? CKEDITOR.instances.ekDeskripsi.getData() : document.getElementById('ekDeskripsi').value;
        formData.append('deskripsi', deskripsiVal);

        formData.append('tanggal', document.getElementById('ekTanggal').value);
        formData.append('lokasi', document.getElementById('ekLokasi').value);
        formData.append('type', 'kegiatan');
        const files = document.getElementById('ekGambar').files;
        for(let f of files) formData.append('gambar', f);
        const updateRes = await fetch(`${API_BASE_URL}/admin-api/kegiatan/${id}`, { method: 'PUT', headers: { 'Authorization': `Bearer ${adminToken}` }, body: formData });
        const updateData = await updateRes.json();
        if(updateData.success) { alert('✅ Kegiatan diupdate'); closeModal(); loadKegiatan(); }
        else { alert('❌ Gagal: ' + updateData.message); }
    });
    openModal();

    // AKTIFKAN FITUR EDITOR WORD SAAT EDIT
    setTimeout(() => {
        if(typeof CKEDITOR !== 'undefined') {
            if(CKEDITOR.instances.ekDeskripsi) {
                CKEDITOR.instances.ekDeskripsi.destroy(true);
            }
            CKEDITOR.replace('ekDeskripsi');
        }
    }, 200);
}

async function deleteKegiatan(id) {
    if(confirm('Yakin ingin menghapus kegiatan ini?')) {
        await fetch(`${API_BASE_URL}/admin-api/kegiatan/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${adminToken}` } });
        loadKegiatan(); loadDashboard();
    }
}

// ===== GALERI =====
async function loadGaleri() {
    try {
        const response = await fetch(`${API_BASE_URL}/admin-api/galeri`, {
            headers: { 'Authorization': `Bearer ${adminToken}` }
        });
        const data = await response.json();
        const tbody = document.getElementById('galeriTable');
        tbody.innerHTML = '';
        if (data.success && data.data.length > 0) {
            data.data.forEach(galeri => {
                const row = tbody.insertRow();
                
                const cellDeskripsi = row.insertCell(0);
                cellDeskripsi.style.whiteSpace = 'nowrap';
                cellDeskripsi.style.overflow = 'hidden';
                cellDeskripsi.style.textOverflow = 'ellipsis';
                cellDeskripsi.style.maxWidth = '180px';
                cellDeskripsi.textContent = galeri.deskripsi;
                
                const cellKegiatan = row.insertCell(1);
                cellKegiatan.style.whiteSpace = 'nowrap';
                cellKegiatan.style.overflow = 'hidden';
                cellKegiatan.style.textOverflow = 'ellipsis';
                cellKegiatan.style.maxWidth = '180px';
                cellKegiatan.textContent = galeri.kegiatan;
                
                const cellAksi = row.insertCell(2);
                cellAksi.style.textAlign = 'center';
                cellAksi.style.whiteSpace = 'nowrap';
                cellAksi.style.verticalAlign = 'middle';
                cellAksi.style.padding = '8px 8px';
                
                const btnDelete = document.createElement('button');
                btnDelete.className = 'btn-delete';
                btnDelete.textContent = 'Hapus';
                btnDelete.style.margin = '0 2px';
                btnDelete.style.display = 'inline-flex';
                btnDelete.style.alignItems = 'center';
                btnDelete.onclick = () => deleteGaleri(galeri.id);
                cellAksi.appendChild(btnDelete);
            });
        } else {
            tbody.innerHTML = '<tr class="placeholder-row"><td colspan="3" style="text-align:center; padding:2rem;">Belum ada galeri</td></tr>';
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error loading galeri');
    }
}

function openGaleriForm() {
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <h3>Tambah Galeri</h3>
        <form id="galeriForm" enctype="multipart/form-data">
            <div class="form-group"><label>Deskripsi</label><input type="text" id="glDeskripsi" required></div>
            <div class="form-group"><label>Kegiatan</label><input type="text" id="glKegiatan" placeholder="Nama kegiatan (opsional)"></div>
            <div class="form-group">
                <label>Foto (Max 10 file)</label>
                <div class="file-input-wrapper">
                    <label for="glFoto" class="file-input-label">Klik untuk upload foto</label>
                    <input type="file" id="glFoto" multiple accept="image/*">
                </div>
                <div id="glPreview" class="image-preview" style="margin-top:10px; display:flex; gap:10px; flex-wrap:wrap;"></div>
            </div>
            <div class="modal-buttons"><button type="button" class="btn-cancel" onclick="closeModal()">Batal</button><button type="submit" class="btn-submit">Simpan</button></div>
        </form>
    `;
    const fileInput = document.getElementById('glFoto');
    const preview = document.getElementById('glPreview');
    fileInput.addEventListener('change', function(e) {
        preview.innerHTML = '';
        for(let file of e.target.files) {
            const reader = new FileReader();
            reader.onload = (ev) => {
                const img = document.createElement('img');
                img.src = ev.target.result;
                img.style.width = '80px';
                img.style.height = '80px';
                preview.appendChild(img);
            };
            reader.readAsDataURL(file);
        }
    });
    document.getElementById('galeriForm').addEventListener('submit', submitGaleri);
    openModal();
}

async function submitGaleri(e) {
    e.preventDefault();
    const formData = new FormData();
    formData.append('deskripsi', document.getElementById('glDeskripsi').value);
    formData.append('kegiatan', document.getElementById('glKegiatan').value || 'Umum');
    formData.append('type', 'galeri');
    const files = document.getElementById('glFoto').files;
    if(files.length === 0) { alert('Pilih minimal 1 foto!'); return; }
    for(let f of files) formData.append('foto', f);
    try {
        const response = await fetch(`${API_BASE_URL}/admin-api/galeri`, { method: 'POST', headers: { 'Authorization': `Bearer ${adminToken}` }, body: formData });
        const data = await response.json();
        if(data.success) { alert('✅ Galeri berhasil ditambahkan'); closeModal(); loadGaleri(); loadDashboard(); }
        else { alert('❌ Error: ' + data.message); }
    } catch(err) { alert('Error: ' + err.message); }
}

async function deleteGaleri(id) {
    if(confirm('Yakin ingin menghapus galeri ini?')) {
        await fetch(`${API_BASE_URL}/admin-api/galeri/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${adminToken}` } });
        loadGaleri(); loadDashboard();
    }
}

// ===== DOKUMEN =====
async function loadDokumen() {
    try {
        const response = await fetch(`${API_BASE_URL}/admin-api/dokumen`, {
            headers: { 'Authorization': `Bearer ${adminToken}` }
        });
        const data = await response.json();
        const tbody = document.getElementById('dokumenTable');
        tbody.innerHTML = '';
        if (data.success && data.data.length > 0) {
            data.data.forEach(dokumen => {
                const row = tbody.insertRow();
                
                const cellJudul = row.insertCell(0);
                cellJudul.style.whiteSpace = 'nowrap';
                cellJudul.style.overflow = 'hidden';
                cellJudul.style.textOverflow = 'ellipsis';
                cellJudul.style.maxWidth = '180px';
                cellJudul.textContent = dokumen.judul;
                
                const cellTanggal = row.insertCell(1);
                cellTanggal.style.whiteSpace = 'nowrap';
                cellTanggal.textContent = new Date(dokumen.tglDibuat).toLocaleDateString('id-ID');
                
                const cellAksi = row.insertCell(2);
                cellAksi.style.textAlign = 'center';
                cellAksi.style.whiteSpace = 'nowrap';
                cellAksi.style.verticalAlign = 'middle';
                cellAksi.style.padding = '8px 8px';
                
                const btnDelete = document.createElement('button');
                btnDelete.className = 'btn-delete';
                btnDelete.textContent = 'Hapus';
                btnDelete.style.margin = '0 2px';
                btnDelete.style.display = 'inline-flex';
                btnDelete.style.alignItems = 'center';
                btnDelete.onclick = () => deleteDokumen(dokumen.id);
                cellAksi.appendChild(btnDelete);
            });
        } else {
            tbody.innerHTML = '<tr class="placeholder-row"><td colspan="3" style="text-align:center; padding:2rem;">Belum ada dokumen</td></tr>';
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error loading dokumen');
    }
}

function openDokumenForm() {
    const modalBody = document.getElementById('modalBody');
    modalBody.innerHTML = `
        <h3>Tambah Dokumen</h3>
        <form id="dokumenForm" enctype="multipart/form-data">
            <div class="form-group"><label>Judul</label><input type="text" id="dkJudul" required></div>
            <div class="form-group"><label>Deskripsi</label><textarea id="dkDeskripsi" placeholder="Opsional"></textarea></div>
            <div class="form-group">
                <label>File (Max 5 file)</label>
                <div class="file-input-wrapper">
                    <label for="dkFile" class="file-input-label">Klik untuk upload file</label>
                    <input type="file" id="dkFile" multiple>
                </div>
                <div id="dkPreview" style="margin-top:10px; font-size:12px; color:#666;"></div>
            </div>
            <div class="modal-buttons"><button type="button" class="btn-cancel" onclick="closeModal()">Batal</button><button type="submit" class="btn-submit">Simpan</button></div>
        </form>
    `;
    const fileInput = document.getElementById('dkFile');
    const preview = document.getElementById('dkPreview');
    fileInput.addEventListener('change', function(e) {
        preview.innerHTML = `<i class="fas fa-file"></i> ${this.files.length} file dipilih`;
    });
    document.getElementById('dokumenForm').addEventListener('submit', submitDokumen);
    openModal();
}

async function submitDokumen(e) {
    e.preventDefault();
    const formData = new FormData();
    formData.append('judul', document.getElementById('dkJudul').value);
    formData.append('deskripsi', document.getElementById('dkDeskripsi').value);
    formData.append('type', 'dokumen');
    const files = document.getElementById('dkFile').files;
    if(files.length === 0) { alert('Pilih minimal 1 file!'); return; }
    for(let f of files) formData.append('file', f);
    try {
        const response = await fetch(`${API_BASE_URL}/admin-api/dokumen`, { method: 'POST', headers: { 'Authorization': `Bearer ${adminToken}` }, body: formData });
        const data = await response.json();
        if(data.success) { alert('✅ Dokumen berhasil ditambahkan'); closeModal(); loadDokumen(); loadDashboard(); }
        else { alert('❌ Error: ' + data.message); }
    } catch(err) { alert('Error: ' + err.message); }
}

async function deleteDokumen(id) {
    if(confirm('Yakin ingin menghapus dokumen ini?')) {
        await fetch(`${API_BASE_URL}/admin-api/dokumen/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${adminToken}` } });
        loadDokumen(); loadDashboard();
    }
}

// ===== ASPIRASI =====
async function loadAspirasi() {
    try {
        const response = await fetch(`${API_BASE_URL}/admin-api/aspirasi`, {
            headers: { 'Authorization': `Bearer ${adminToken}` }
        });
        const data = await response.json();
        const tbody = document.getElementById('aspirasiTable');
        tbody.innerHTML = '';
        if (data.success && data.data.length > 0) {
            data.data.forEach(aspirasi => {
                const row = tbody.insertRow();
                
                const cellNama = row.insertCell(0);
                cellNama.style.whiteSpace = 'nowrap';
                cellNama.style.overflow = 'hidden';
                cellNama.style.textOverflow = 'ellipsis';
                cellNama.style.maxWidth = '120px';
                cellNama.textContent = aspirasi.nama;
                
                const cellEmail = row.insertCell(1);
                cellEmail.style.whiteSpace = 'nowrap';
                cellEmail.style.overflow = 'hidden';
                cellEmail.style.textOverflow = 'ellipsis';
                cellEmail.style.maxWidth = '150px';
                cellEmail.textContent = aspirasi.email;
                
                const cellJudul = row.insertCell(2);
                cellJudul.style.whiteSpace = 'nowrap';
                cellJudul.style.overflow = 'hidden';
                cellJudul.style.textOverflow = 'ellipsis';
                cellJudul.style.maxWidth = '150px';
                cellJudul.textContent = aspirasi.judul;
                
                const cellStatus = row.insertCell(3);
                cellStatus.style.whiteSpace = 'nowrap';
                const spanStatus = document.createElement('span');
                spanStatus.className = `status-badge ${aspirasi.dibaca ? 'dibaca' : 'belum'}`;
                spanStatus.textContent = aspirasi.dibaca ? 'Dibaca' : 'Belum dibaca';
                cellStatus.appendChild(spanStatus);
                
                const cellAksi = row.insertCell(4);
                cellAksi.style.textAlign = 'center';
                cellAksi.style.whiteSpace = 'nowrap';
                cellAksi.style.verticalAlign = 'middle';
                cellAksi.style.padding = '8px 8px';
                
                const btnView = document.createElement('button');
                btnView.className = 'btn-view';
                btnView.innerHTML = 'Lihat';
                btnView.style.margin = '0 2px';
                btnView.style.display = 'inline-flex';
                btnView.style.alignItems = 'center';
                btnView.onclick = () => viewAspirasi(aspirasi.id);
                cellAksi.appendChild(btnView);
                
                if (!aspirasi.dibaca) {
                    const btnMark = document.createElement('button');
                    btnMark.className = 'btn-edit';
                    btnMark.innerHTML = '✅ Tandai dibaca';
                    btnMark.style.margin = '0 2px';
                    btnMark.style.display = 'inline-flex';
                    btnMark.style.alignItems = 'center';
                    btnMark.onclick = () => markAsRead(aspirasi.id);
                    cellAksi.appendChild(btnMark);
                }
                
                const btnDelete = document.createElement('button');
                btnDelete.className = 'btn-delete';
                btnDelete.textContent = 'Hapus';
                btnDelete.style.margin = '0 2px';
                btnDelete.style.display = 'inline-flex';
                btnDelete.style.alignItems = 'center';
                btnDelete.onclick = () => deleteAspirasi(aspirasi.id);
                cellAksi.appendChild(btnDelete);
            });
        } else {
            tbody.innerHTML = '<tr class="placeholder-row"><td colspan="5" style="text-align:center; padding:2rem;">Belum ada aspirasi</td></tr>';
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error loading aspirasi');
    }
}

async function viewAspirasi(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/admin-api/aspirasi`, {
            headers: { 'Authorization': `Bearer ${adminToken}` }
        });
        const data = await response.json();
        const aspirasi = data.data.find(a => a.id === id);
        if (!aspirasi) {
            alert('Aspirasi tidak ditemukan');
            return;
        }
        
        const modalBody = document.getElementById('modalBody');
        const tanggal = new Date(aspirasi.tanggal).toLocaleString('id-ID', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
        });
        const escapeHtml = (str) => {
            if (!str) return '';
            return str.replace(/[&<>]/g, function(m) {
                if (m === '&') return '&amp;';
                if (m === '<') return '&lt;';
                if (m === '>') return '&gt;';
                return m;
            });
        };
        
        // PERBAIKAN: Spasi pada template literal dihilangkan agar text sejajar kiri
        modalBody.innerHTML = `
            <div class="aspirasi-detail" style="max-width: 100%; text-align: left;">
                <h3 style="text-align: center; margin-bottom: 25px;">📋 Detail Aspirasi</h3>
                <div class="detail-row"><label>👤 Nama:</label><p><strong>${escapeHtml(aspirasi.nama)}</strong></p></div>
                <div class="detail-row"><label>📧 Email:</label><p><a href="mailto:${aspirasi.email}">${aspirasi.email}</a></p></div>
                <div class="detail-row"><label>✍️ Judul:</label><p><strong>${escapeHtml(aspirasi.judul)}</strong></p></div>
                <div class="detail-row"><label>📅 Tanggal Dikirim:</label><p>${tanggal}</p></div>
                <div class="detail-row"><label>🔖 Status:</label><p><span class="status-badge ${aspirasi.dibaca ? 'dibaca' : 'belum'}">${aspirasi.dibaca ? '✅ Sudah Dibaca' : '❌ Belum Dibaca'}</span></p></div>
                <div class="detail-row" style="margin-bottom: 8px;"><label>💬 Isi Aspirasi:</label></div>
                <div style="background: #f8fafc; padding: 16px; border-radius: 8px; margin-bottom: 25px; max-height: 300px; overflow-y: auto; word-wrap: break-word; white-space: pre-wrap; border: 1px solid #e2e8f0; border-left: 4px solid #2563eb; font-size: 14.5px; line-height: 1.6; text-align: left;">${escapeHtml(aspirasi.isi || '-')}</div>
                <div class="modal-buttons" style="margin-top: 10px; display: flex; gap: 12px;">
                    <button type="button" class="btn-cancel" onclick="closeModal()" style="flex: 1;">Tutup</button>
                    ${!aspirasi.dibaca ? `<button type="button" class="btn-submit" onclick="markAsRead('${aspirasi.id}'); closeModal(); loadAspirasi();" style="flex: 1;">Tandai Sudah Dibaca</button>` : ''}
                </div>
            </div>
        `;
        openModal();
    } catch (error) {
        console.error('Error:', error);
        alert('Error membuka detail aspirasi');
    }
}

async function markAsRead(id) {
    await fetch(`${API_BASE_URL}/admin-api/aspirasi/${id}/baca`, { method: 'PUT', headers: { 'Authorization': `Bearer ${adminToken}` } });
    loadAspirasi();
    loadDashboard();
}

async function deleteAspirasi(id) {
    if(confirm('Yakin ingin menghapus aspirasi ini?')) {
        await fetch(`${API_BASE_URL}/admin-api/aspirasi/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${adminToken}` } });
        loadAspirasi();
        loadDashboard();
    }
}

// ===== MODAL =====
function openModal() { document.getElementById('formModal').classList.add('show'); }
function closeModal() { document.getElementById('formModal').classList.remove('show'); }
document.getElementById('formModal').addEventListener('click', (e) => { if(e.target === document.getElementById('formModal')) closeModal(); });