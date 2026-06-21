const express = require('express');
const router = express.Router();
const path = require('path');
const multer = require('multer');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const db = require('../config/db');
const logActivity = require('../utils/logger');

const JWT_SECRET = process.env.JWT_SECRET || 'your_secret_key';

// Middleware auth
const verifyToken = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ success: false, message: 'Token tidak ditemukan' });
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Akses ditolak. Khusus Admin.' });
    }
    const [rows] = await db.query('SELECT id FROM admins WHERE id = ?', [decoded.id]);
    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Sesi ditolak: Akun Anda telah dihapus.' });
    }
    req.admin = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token telah kadaluwarsa' });
    }
    return res.status(401).json({ success: false, message: 'Token tidak valid' });
  }
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let type = 'kegiatan';
    if (req.body.type === 'galeri') type = 'galeri';
    if (req.body.type === 'dokumen') type = 'dokumen';
    const dir = path.join(__dirname, `../uploads/${type}`);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const uploadImgConfig = multer({ storage, limits: { fileSize: 800 * 1024 } });
const uploadDocConfig = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

const handleImgUpload = (field, maxCount) => {
    const uploadFunc = uploadImgConfig.array(field, maxCount);
    return (req, res, next) => {
        uploadFunc(req, res, function (err) {
            if (err) {
                if (err.code === 'LIMIT_FILE_SIZE') {
                    return res.status(400).json({ success: false, message: 'Gagal! Ukuran gambar terlalu besar (Maks 800 KB per file).' });
                }
                return res.status(400).json({ success: false, message: err.message });
            }
            next();
        });
    };
};

const handleDocUpload = (field, maxCount) => {
    const uploadFunc = uploadDocConfig.array(field, maxCount);
    return (req, res, next) => {
        uploadFunc(req, res, function (err) {
            if (err) {
                if (err.code === 'LIMIT_FILE_SIZE') {
                    return res.status(400).json({ success: false, message: 'Gagal! Ukuran dokumen terlalu besar (Maks 50 MB per file).' });
                }
                return res.status(400).json({ success: false, message: err.message });
            }
            next();
        });
    };
};

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const [rows] = await db.query('SELECT * FROM admins WHERE username = ? AND password = ? AND role = ?', [username, password, 'admin']);
    if (rows.length > 0) {
      const user = rows[0];
      const token = jwt.sign({ username: user.username, role: user.role, id: user.id }, JWT_SECRET, { expiresIn: '10h' });
      return res.json({ success: true, token, role: user.role, message: 'Login berhasil' });
    }
    res.status(401).json({ success: false, message: 'Username atau password salah' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== KEGIATAN ====================
// HAPUS SEMUA (Harus di atas /:id)
router.delete('/kegiatan/all', verifyToken, async (req, res) => {
  try {
    await db.query('DELETE FROM kegiatan');
    await logActivity(req.admin.username, req.admin.role, 'menghapus SEMUA kegiatan', 'kegiatan', 'ALL', '-');
    res.json({ success: true, message: 'Semua kegiatan berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/kegiatan', verifyToken, handleImgUpload('gambar', 5), async (req, res) => {
  try {
    const { judul, deskripsi, tanggal, lokasi } = req.body;
    const id = Date.now().toString();
    const gambar = req.files ? JSON.stringify(req.files.map(f => `/uploads/kegiatan/${f.filename}`)) : '[]';
    await db.query('INSERT INTO kegiatan (id, judul, deskripsi, tanggal, lokasi, gambar) VALUES (?, ?, ?, ?, ?, ?)', [id, judul, deskripsi, tanggal, lokasi, gambar]);
    await logActivity(req.admin.username, req.admin.role, 'menambah kegiatan', 'kegiatan', id, judul);
    res.json({ success: true, message: 'Kegiatan berhasil ditambahkan', id });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/kegiatan', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM kegiatan ORDER BY tglDibuat DESC');
    const data = rows.map(row => {
      let gambar = [];
      try { gambar = typeof row.gambar === 'string' ? JSON.parse(row.gambar) : (row.gambar || []); } catch(e) { gambar = []; }
      return { ...row, gambar };
    });
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/kegiatan/:id', verifyToken, handleImgUpload('gambar', 5), async (req, res) => {
  try {
    const { judul, deskripsi, tanggal, lokasi } = req.body;
    const id = req.params.id;
    if (req.files && req.files.length > 0) {
      const gambar = JSON.stringify(req.files.map(f => `/uploads/kegiatan/${f.filename}`));
      await db.query('UPDATE kegiatan SET judul = ?, deskripsi = ?, tanggal = ?, lokasi = ?, gambar = ? WHERE id = ?', [judul, deskripsi, tanggal, lokasi, gambar, id]);
    } else {
      await db.query('UPDATE kegiatan SET judul = ?, deskripsi = ?, tanggal = ?, lokasi = ? WHERE id = ?', [judul, deskripsi, tanggal, lokasi, id]);
    }
    await logActivity(req.admin.username, req.admin.role, 'mengedit kegiatan', 'kegiatan', id, judul);
    res.json({ success: true, message: 'Kegiatan berhasil diupdate' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/kegiatan/:id', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT judul FROM kegiatan WHERE id = ?', [req.params.id]);
    const namaKegiatan = rows[0]?.judul || '';
    await logActivity(req.admin.username, req.admin.role, 'menghapus kegiatan', 'kegiatan', req.params.id, namaKegiatan);
    await db.query('DELETE FROM kegiatan WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Kegiatan berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== GALERI ====================
// HAPUS SEMUA
router.delete('/galeri/all', verifyToken, async (req, res) => {
  try {
    await db.query('DELETE FROM galeri');
    await logActivity(req.admin.username, req.admin.role, 'menghapus SEMUA galeri', 'galeri', 'ALL', '-');
    res.json({ success: true, message: 'Semua galeri berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/galeri', verifyToken, handleImgUpload('foto', 10), async (req, res) => {
  try {
    const { deskripsi, kegiatan } = req.body;
    const id = Date.now().toString();
    const foto = req.files ? JSON.stringify(req.files.map(f => `/uploads/galeri/${f.filename}`)) : '[]';
    await db.query('INSERT INTO galeri (id, deskripsi, kegiatan, foto) VALUES (?, ?, ?, ?)', [id, deskripsi, kegiatan || 'Umum', foto]);
    await logActivity(req.admin.username, req.admin.role, 'menambah galeri', 'galeri', id, deskripsi);
    res.json({ success: true, message: 'Galeri berhasil ditambahkan', id });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/galeri', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM galeri ORDER BY tglDibuat DESC');
    const data = rows.map(row => {
      let foto = [];
      try { foto = typeof row.foto === 'string' ? JSON.parse(row.foto) : (row.foto || []); } catch(e) { foto = []; }
      return { ...row, foto };
    });
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/galeri/:id', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT deskripsi FROM galeri WHERE id = ?', [req.params.id]);
    const namaGaleri = rows[0]?.deskripsi || '';
    await logActivity(req.admin.username, req.admin.role, 'menghapus galeri', 'galeri', req.params.id, namaGaleri);
    await db.query('DELETE FROM galeri WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Galeri berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== DOKUMEN ====================
// HAPUS SEMUA
router.delete('/dokumen/all', verifyToken, async (req, res) => {
  try {
    await db.query('DELETE FROM dokumen');
    await logActivity(req.admin.username, req.admin.role, 'menghapus SEMUA dokumen', 'dokumen', 'ALL', '-');
    res.json({ success: true, message: 'Semua dokumen berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/dokumen', verifyToken, handleDocUpload('file', 5), async (req, res) => {
  try {
    const { judul, deskripsi } = req.body;
    const id = Date.now().toString();
    const fileData = req.files ? JSON.stringify(req.files.map(f => ({ nama: f.originalname, url: `/uploads/dokumen/${f.filename}` }))) : '[]';
    await db.query('INSERT INTO dokumen (id, judul, deskripsi, file) VALUES (?, ?, ?, ?)', [id, judul, deskripsi || '', fileData]);
    await logActivity(req.admin.username, req.admin.role, 'menambah dokumen', 'dokumen', id, judul);
    res.json({ success: true, message: 'Dokumen berhasil ditambahkan', id });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/dokumen', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM dokumen ORDER BY tglDibuat DESC');
    const data = rows.map(row => {
      let file = [];
      try { file = typeof row.file === 'string' ? JSON.parse(row.file) : (row.file || []); } catch(e) { file = []; }
      return { ...row, file };
    });
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/dokumen/:id', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT judul FROM dokumen WHERE id = ?', [req.params.id]);
    const namaDokumen = rows[0]?.judul || '';
    await logActivity(req.admin.username, req.admin.role, 'menghapus dokumen', 'dokumen', req.params.id, namaDokumen);
    await db.query('DELETE FROM dokumen WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Dokumen berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ==================== ASPIRASI ====================
// HAPUS SEMUA
router.delete('/aspirasi/all', verifyToken, async (req, res) => {
  try {
    await db.query('DELETE FROM aspirasi');
    await logActivity(req.admin.username, req.admin.role, 'menghapus SEMUA aspirasi', 'aspirasi', 'ALL', '-');
    res.json({ success: true, message: 'Semua aspirasi berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/aspirasi', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM aspirasi ORDER BY tanggal DESC');
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/aspirasi/:id/baca', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT judul FROM aspirasi WHERE id = ?', [req.params.id]);
    const judulAspirasi = rows[0]?.judul || '';
    await db.query('UPDATE aspirasi SET dibaca = TRUE WHERE id = ?', [req.params.id]);
    await logActivity(req.admin.username, req.admin.role, 'menandai dibaca aspirasi', 'aspirasi', req.params.id, judulAspirasi);
    res.json({ success: true, message: 'Status aspirasi diupdate' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/aspirasi/:id', verifyToken, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT judul FROM aspirasi WHERE id = ?', [req.params.id]);
    const judulAspirasi = rows[0]?.judul || '';
    await logActivity(req.admin.username, req.admin.role, 'menghapus aspirasi', 'aspirasi', req.params.id, judulAspirasi);
    await db.query('DELETE FROM aspirasi WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Aspirasi berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;