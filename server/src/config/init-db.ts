import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';

async function initDB() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: 'hhj20021217',
  });

  // 创建数据库
  await connection.query(`CREATE DATABASE IF NOT EXISTS urban_plan DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await connection.query(`USE urban_plan`);

  // 读取并执行 schema.sql
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sqlContent = fs.readFileSync(schemaPath, 'utf-8');

  // 按分号分割并逐条执行
  const statements = sqlContent
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0 && !s.startsWith('--'));

  for (const stmt of statements) {
    try {
      await connection.query(stmt);
    } catch (err: any) {
      console.error('执行 SQL 错误:', err.message);
    }
  }

  // 验证表
  const [tables] = await connection.query(`SHOW TABLES FROM urban_plan`);
  console.log('✅ 数据库 urban_plan 初始化完成！');
  console.log('📋 已创建的表:', (tables as any[]).map((t: any) => Object.values(t)[0]).join(', '));

  await connection.end();
}

initDB().catch(console.error);
