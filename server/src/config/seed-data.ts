import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';

const UPLOAD_DIR = path.join(__dirname, '../../uploads');
const GEN_DIR = path.join(__dirname, '../../../generated-images');

const imageData = [
  { title: '城市公园景观设计 A', filename: 'park_a.png', cat: '公园景观', desc: '现代化城市公园设计' },
  { title: '城市公园景观设计 B', filename: 'park_b.png', cat: '公园景观', desc: '生态友好型公园方案' },
  { title: '现代办公建筑设计 A', filename: 'building_a.png', cat: '建筑设计', desc: '玻璃幕墙办公大楼' },
  { title: '道路交通规划方案 A', filename: 'road_a.png', cat: '道路交通', desc: '现代化城市道路规划' },
  { title: '公共广场景观设计 A', filename: 'plaza_a.png', cat: '公共空间', desc: '城市中心广场方案' },
  { title: '住宅社区规划方案 A', filename: 'residential_a.png', cat: '住宅规划', desc: '绿色生态社区规划' },
  { title: '未来智慧城市设计 A', filename: 'smart_city_a.png', cat: '城市设计', desc: '可持续发展智慧城市' },
];

async function seed() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: 'hhj20021217',
    database: 'urban_plan',
  });

  // 1. 创建分类
  const catNames = [...new Set(imageData.map(d => d.cat))];
  const catMap: Record<string, number> = {};
  
  for (const name of catNames) {
    const [result] = await connection.query(
      'INSERT IGNORE INTO categories (name, description) VALUES (?, ?)',
      [name, `${name}类别`]
    );
    // 获取分类ID
    const [rows] = await connection.query('SELECT id FROM categories WHERE name = ?', [name]);
    catMap[name] = (rows as any[])[0].id;
  }

  console.log('✅ 分类创建完成:', Object.keys(catMap).join(', '));

  // 2. 复制图片并导入数据库
  // 获取生成图片列表
  const genFiles = fs.readdirSync(GEN_DIR).filter(f => f.endsWith('.png'));
  console.log(`📁 找到 ${genFiles.length} 张生成图片`);

  for (let i = 0; i < imageData.length; i++) {
    const img = imageData[i];
    const genFile = genFiles[i];
    
    if (!genFile) {
      console.warn(`⚠️ 缺少第 ${i + 1} 张图片源文件`);
      continue;
    }

    const srcPath = path.join(GEN_DIR, genFile);
    const destPath = path.join(UPLOAD_DIR, img.filename);

    // 复制文件
    fs.copyFileSync(srcPath, destPath);
    console.log(`📄 复制: ${genFile} -> ${img.filename}`);

    // 插入数据库
    await connection.query(
      'INSERT IGNORE INTO images (title, filename, original_name, category_id, url) VALUES (?, ?, ?, ?, ?)',
      [img.title, img.filename, genFile, catMap[img.cat], `/uploads/${img.filename}`]
    );
  }

  console.log('✅ 图片数据导入完成！');
  console.log('📊 总计:', imageData.length, '张图片');

  await connection.end();
}

seed().catch(console.error);
