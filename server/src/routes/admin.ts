import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import pool from '../config/db';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'urban-plan-jwt-secret-key-2026';

// ===== 文件上传配置 =====
const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    cb(null, `${timestamp}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('仅支持 jpg/png/webp 格式的图片'));
    }
  },
});

// ===== 管理员登录 =====
router.post('/login', async (req: AuthRequest, res: Response) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      res.status(400).json({ error: '请输入用户名和密码' });
      return;
    }

    const [rows] = await pool.query('SELECT * FROM admins WHERE username = ?', [username]);
    const admin = (rows as any[])[0];

    if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
      res.status(401).json({ error: '用户名或密码错误' });
      return;
    }

    const token = jwt.sign({ id: admin.id }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ data: { token, username: admin.username } });
  } catch (err) {
    console.error('登录失败:', err);
    res.status(500).json({ error: '登录失败' });
  }
});

// ===== 以下所有路由需要 JWT 认证 =====
router.use(authenticateToken);

// ===== 图片管理 =====
// 上传图片
router.post('/images', upload.single('image'), async (req: AuthRequest, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: '请选择要上传的图片' });
      return;
    }

    const { title, category_id } = req.body;
    const filename = req.file.filename;
    const url = `/uploads/${filename}`;

    const [result] = await pool.query(
      'INSERT INTO images (title, filename, original_name, category_id, url) VALUES (?, ?, ?, ?, ?)',
      [title || filename, filename, req.file.originalname, category_id || null, url]
    );

    res.json({ message: '图片上传成功', data: { id: (result as any).insertId, url } });
  } catch (err) {
    console.error('上传图片失败:', err);
    res.status(500).json({ error: '上传图片失败' });
  }
});

// 获取图片列表（分页）
router.get('/images', async (req: AuthRequest, res: Response) => {
  try {
    const page = Number(req.query.page) || 1;
    const pageSize = Number(req.query.pageSize) || 20;
    const categoryId = req.query.category_id as string;
    const offset = (page - 1) * pageSize;

    let whereSql = '';
    const params: any[] = [];
    if (categoryId) {
      whereSql = 'WHERE i.category_id = ?';
      params.push(Number(categoryId));
    }

    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM images i ${whereSql}`, params
    );
    const total = (countResult as any[])[0].total;

    const [rows] = await pool.query(
      `SELECT i.*, c.name as category_name,
        (SELECT COUNT(*) FROM votes WHERE left_image_id = i.id OR right_image_id = i.id) as vote_count
      FROM images i
      LEFT JOIN categories c ON i.category_id = c.id
      ${whereSql}
      ORDER BY i.created_at DESC
      LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    res.json({ data: { list: rows, total, page, pageSize } });
  } catch (err) {
    console.error('获取图片列表失败:', err);
    res.status(500).json({ error: '获取图片列表失败' });
  }
});

// 删除图片
router.delete('/images/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.query('SELECT filename FROM images WHERE id = ?', [id]);
    const image = (rows as any[])[0];

    if (!image) {
      res.status(404).json({ error: '图片不存在' });
      return;
    }

    // 删除文件
    const filePath = path.join(uploadDir, image.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await pool.query('DELETE FROM images WHERE id = ?', [id]);
    res.json({ message: '图片删除成功' });
  } catch (err) {
    console.error('删除图片失败:', err);
    res.status(500).json({ error: '删除图片失败' });
  }
});

// ===== 分类管理 =====
router.get('/categories', async (_req: AuthRequest, res: Response) => {
  try {
    const [rows] = await pool.query(`
      SELECT c.*, COUNT(i.id) as image_count
      FROM categories c
      LEFT JOIN images i ON c.id = i.category_id
      GROUP BY c.id
      ORDER BY c.id ASC
    `);
    res.json({ data: rows });
  } catch (err) {
    console.error('获取分类列表失败:', err);
    res.status(500).json({ error: '获取分类列表失败' });
  }
});

router.post('/categories', async (req: AuthRequest, res: Response) => {
  try {
    const { name, description } = req.body;
    if (!name) {
      res.status(400).json({ error: '请输入分类名称' });
      return;
    }
    const [result] = await pool.query(
      'INSERT INTO categories (name, description) VALUES (?, ?)',
      [name, description || '']
    );
    res.json({ message: '分类创建成功', data: { id: (result as any).insertId } });
  } catch (err) {
    console.error('创建分类失败:', err);
    res.status(500).json({ error: '创建分类失败' });
  }
});

router.put('/categories/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { name, description } = req.body;
    await pool.query(
      'UPDATE categories SET name = ?, description = ? WHERE id = ?',
      [name, description || '', id]
    );
    res.json({ message: '分类更新成功' });
  } catch (err) {
    console.error('更新分类失败:', err);
    res.status(500).json({ error: '更新分类失败' });
  }
});

router.delete('/categories/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    await pool.query('DELETE FROM categories WHERE id = ?', [id]);
    res.json({ message: '分类删除成功' });
  } catch (err) {
    console.error('删除分类失败:', err);
    res.status(500).json({ error: '删除分类失败' });
  }
});

// ===== 专题管理 =====
router.get('/topics', async (_req: AuthRequest, res: Response) => {
  try {
    const [rows] = await pool.query(`
      SELECT t.*,
        COUNT(DISTINCT ti.image_id) as image_count,
        COUNT(DISTINCT v.id) as vote_count
      FROM topics t
      LEFT JOIN topic_images ti ON t.id = ti.topic_id
      LEFT JOIN votes v ON v.topic_id = t.id
      GROUP BY t.id
      ORDER BY t.created_at DESC
    `);
    res.json({ data: rows });
  } catch (err) {
    console.error('获取专题列表失败:', err);
    res.status(500).json({ error: '获取专题列表失败' });
  }
});

router.post('/topics', async (req: AuthRequest, res: Response) => {
  try {
    const { title, question_text, image_ids } = req.body;
    if (!title || !image_ids || !Array.isArray(image_ids) || image_ids.length < 2) {
      res.status(400).json({ error: '请输入专题标题并至少选择2张图片' });
      return;
    }

    const [result] = await pool.query(
      'INSERT INTO topics (title, question_text) VALUES (?, ?)',
      [title, question_text || '']
    );
    const topicId = (result as any).insertId;

    // 关联图片
    const values = image_ids.map((imgId: number) => `(${topicId}, ${imgId})`).join(',');
    await pool.query(`INSERT INTO topic_images (topic_id, image_id) VALUES ${values}`);

    res.json({ message: '专题创建成功', data: { id: topicId } });
  } catch (err) {
    console.error('创建专题失败:', err);
    res.status(500).json({ error: '创建专题失败' });
  }
});

router.put('/topics/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const { title, question_text, image_ids } = req.body;

    await pool.query(
      'UPDATE topics SET title = ?, question_text = ? WHERE id = ?',
      [title, question_text || '', id]
    );

    if (image_ids && Array.isArray(image_ids)) {
      // 重新关联图片
      await pool.query('DELETE FROM topic_images WHERE topic_id = ?', [id]);
      if (image_ids.length > 0) {
        const values = image_ids.map((imgId: number) => `(${id}, ${imgId})`).join(',');
        await pool.query(`INSERT INTO topic_images (topic_id, image_id) VALUES ${values}`);
      }
    }

    res.json({ message: '专题更新成功' });
  } catch (err) {
    console.error('更新专题失败:', err);
    res.status(500).json({ error: '更新专题失败' });
  }
});

router.delete('/topics/:id', async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    await pool.query('DELETE FROM topics WHERE id = ?', [id]);
    res.json({ message: '专题删除成功' });
  } catch (err) {
    console.error('删除专题失败:', err);
    res.status(500).json({ error: '删除专题失败' });
  }
});

// ===== 统计数据 =====
// 总览统计
router.get('/stats/overview', async (_req: AuthRequest, res: Response) => {
  try {
    const [[imageCount], [voteCount], [categoryCount], [topicCount], [trends]] = await Promise.all([
      pool.query('SELECT COUNT(*) as count FROM images'),
      pool.query('SELECT COUNT(*) as count FROM votes'),
      pool.query('SELECT COUNT(*) as count FROM categories'),
      pool.query('SELECT COUNT(*) as count FROM topics'),
      pool.query(`
        SELECT DATE(created_at) as date, COUNT(*) as count
        FROM votes
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
        GROUP BY DATE(created_at)
        ORDER BY date ASC
      `),
    ]);

    res.json({
      data: {
        imageCount: (imageCount as any[])[0].count,
        voteCount: (voteCount as any[])[0].count,
        categoryCount: (categoryCount as any[])[0].count,
        topicCount: (topicCount as any[])[0].count,
        trends: trends,
      }
    });
  } catch (err) {
    console.error('获取统计数据失败:', err);
    res.status(500).json({ error: '获取统计数据失败' });
  }
});

// 按图片统计投票
router.get('/stats/by-image', async (_req: AuthRequest, res: Response) => {
  try {
    const [rows] = await pool.query(`
      SELECT i.id, i.title, i.filename, i.url, c.name as category_name,
        SUM(CASE WHEN v.result = 'left' AND v.left_image_id = i.id THEN 1 ELSE 0 END) as left_wins,
        SUM(CASE WHEN v.result = 'right' AND v.right_image_id = i.id THEN 1 ELSE 0 END) as right_wins,
        SUM(CASE WHEN v.result = 'both' AND (v.left_image_id = i.id OR v.right_image_id = i.id) THEN 1 ELSE 0 END) as both_count,
        COUNT(v.id) as total_votes
      FROM images i
      LEFT JOIN categories c ON i.category_id = c.id
      LEFT JOIN votes v ON v.left_image_id = i.id OR v.right_image_id = i.id
      GROUP BY i.id
      HAVING total_votes > 0
      ORDER BY total_votes DESC
    `);
    res.json({ data: rows });
  } catch (err) {
    console.error('获取图片统计失败:', err);
    res.status(500).json({ error: '获取图片统计失败' });
  }
});

// 按分类统计投票
router.get('/stats/by-category', async (_req: AuthRequest, res: Response) => {
  try {
    const [rows] = await pool.query(`
      SELECT c.id, c.name,
        COUNT(v.id) as total_votes,
        SUM(CASE WHEN v.result = 'left' THEN 1 ELSE 0 END) as left_wins,
        SUM(CASE WHEN v.result = 'right' THEN 1 ELSE 0 END) as right_wins,
        SUM(CASE WHEN v.result = 'both' THEN 1 ELSE 0 END) as both_count
      FROM categories c
      LEFT JOIN images i ON c.id = i.category_id
      LEFT JOIN votes v ON v.left_image_id = i.id OR v.right_image_id = i.id
      GROUP BY c.id
      HAVING total_votes > 0
      ORDER BY total_votes DESC
    `);
    res.json({ data: rows });
  } catch (err) {
    console.error('获取分类统计失败:', err);
    res.status(500).json({ error: '获取分类统计失败' });
  }
});

// 按专题统计投票
router.get('/stats/by-topic', async (_req: AuthRequest, res: Response) => {
  try {
    const [rows] = await pool.query(`
      SELECT t.id, t.title,
        COUNT(v.id) as total_votes,
        SUM(CASE WHEN v.result = 'left' THEN 1 ELSE 0 END) as left_wins,
        SUM(CASE WHEN v.result = 'right' THEN 1 ELSE 0 END) as right_wins,
        SUM(CASE WHEN v.result = 'both' THEN 1 ELSE 0 END) as both_count
      FROM topics t
      LEFT JOIN votes v ON v.topic_id = t.id
      GROUP BY t.id
      HAVING total_votes > 0
      ORDER BY total_votes DESC
    `);
    res.json({ data: rows });
  } catch (err) {
    console.error('获取专题统计失败:', err);
    res.status(500).json({ error: '获取专题统计失败' });
  }
});

// 热门图片排行（被选为"更贴合"最多的Top10）
router.get('/stats/top-images', async (_req: AuthRequest, res: Response) => {
  try {
    const [rows] = await pool.query(`
      SELECT i.id, i.title, i.filename, i.url, c.name as category_name,
        SUM(CASE
          WHEN (v.result = 'left' AND v.left_image_id = i.id) OR
               (v.result = 'right' AND v.right_image_id = i.id)
          THEN 1 ELSE 0
        END) as fit_count
      FROM images i
      LEFT JOIN categories c ON i.category_id = c.id
      LEFT JOIN votes v ON v.left_image_id = i.id OR v.right_image_id = i.id
      GROUP BY i.id
      HAVING fit_count > 0
      ORDER BY fit_count DESC
      LIMIT 10
    `);
    res.json({ data: rows });
  } catch (err) {
    console.error('获取热门图片排行失败:', err);
    res.status(500).json({ error: '获取热门图片排行失败' });
  }
});

// 投票趋势（近7天）
router.get('/stats/trends', async (_req: AuthRequest, res: Response) => {
  try {
    const [rows] = await pool.query(`
      SELECT DATE(created_at) as date, COUNT(*) as count
      FROM votes
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `);
    res.json({ data: rows });
  } catch (err) {
    console.error('获取投票趋势失败:', err);
    res.status(500).json({ error: '获取投票趋势失败' });
  }
});

// ===== 系统设置 =====
router.put('/settings', async (req: AuthRequest, res: Response) => {
  try {
    const { key, value } = req.body;
    if (!key) {
      res.status(400).json({ error: '请提供设置键名' });
      return;
    }
    await pool.query(
      'INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?',
      [key, value, value]
    );
    res.json({ message: '设置更新成功' });
  } catch (err) {
    console.error('更新设置失败:', err);
    res.status(500).json({ error: '更新设置失败' });
  }
});

// 获取所有设置
router.get('/settings', async (_req: AuthRequest, res: Response) => {
  try {
    const [rows] = await pool.query('SELECT * FROM settings');
    res.json({ data: rows });
  } catch (err) {
    console.error('获取设置失败:', err);
    res.status(500).json({ error: '获取设置失败' });
  }
});

export default router;
