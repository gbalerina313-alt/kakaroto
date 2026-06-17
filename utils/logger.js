const db = require('../config/db');

async function logActivity(username, role, action, targetType, targetId, targetName, details = null) {
  try {
    const id = Date.now().toString();
    await db.query(
      `INSERT INTO activity_logs 
       (id, username, role, action, target_type, target_id, target_name, details, created_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [id, username, role, action, targetType, targetId, targetName, details]
    );
  } catch (error) {
    console.error('Gagal menyimpan log aktivitas:', error);
  }
}

module.exports = logActivity;