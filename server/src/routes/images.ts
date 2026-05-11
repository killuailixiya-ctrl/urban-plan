import { Router, Request, Response } from 'express';
import pool from '../config/db';

const router = Router();

// 获取随机两张图片进行对比
router.get('/random', async (req: Request, res: Response) => {
  try {
    const categoryId = req.query.category_id as string;
    let query = 'SELECT id, title, filename, url, category_id FROM images';
    const params: any[] = [];

    if (categoryId) {
      query += ' WHERE category_id = ?';
      params.push(Number(categoryId));
    }

    query += ' ORDER BY RAND() LIMIT 2';
    const [rows] = await pool.query(query, params);
    const images = rows as any[];

    if (images.length < 2) {
      res.status(400).json({ error: '图片数量不足，无法进行对比（至少需要2张图片）' });
      return;
    }

    // 如果有分类筛选，确保两张属于同一分类
    res.json({ data: { left: images[0], right: images[1] } });
  } catch (err) {
    console.error('获取随机图片失败:', err);
    res.status(500).json({ error: '获取随机图片失败' });
  }
});

export default router;
