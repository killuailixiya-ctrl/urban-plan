import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

async function seedAdmin() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: 'hhj20021217',
    database: 'urban_plan',
  });

  const passwordHash = await bcrypt.hash('admin123', 10);

  await connection.query(
    `INSERT IGNORE INTO admins (username, password_hash) VALUES (?, ?)`,
    ['admin', passwordHash]
  );

  console.log('✅ 管理员账号创建成功！');
  console.log('📝 用户名: admin');
  console.log('🔑 密码: admin123');

  await connection.end();
}

seedAdmin().catch(console.error);
