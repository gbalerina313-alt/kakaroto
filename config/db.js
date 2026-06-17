// WAJIB tambahkan /promise di belakangnya
const mysql = require('mysql2/promise'); 

// Gunakan createPool agar koneksi lebih stabil dan mendukung banyak request
const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT,
  ssl: {
    rejectUnauthorized: false // Mematikan validasi sertifikat Aiven sementara untuk development
  },
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Test koneksi saat aplikasi berjalan
db.getConnection()
  .then((connection) => {
    console.log('✅ Database terhubung dengan sukses via Promise Pool!');
    connection.release(); // Lepaskan kembali koneksi ke pool
  })
  .catch((err) => {
    console.error('❌ Gagal terhubung ke database:', err.message);
  });

// WAJIB diexport langsung seperti ini
module.exports = db;