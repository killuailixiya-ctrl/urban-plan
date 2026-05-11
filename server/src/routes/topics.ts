import { Router, Request, Response } from 'express';
import pool from '../config/db';

const router = Router();

// 获取所有专题列表（含图片数量和投票数）
router.get('/', async (_req: Request, res: Response) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        t.*,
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

// 获取专题详情
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    const [topics] = await pool.query('SELECT * FROM topics WHERE id = ?', [id]);
    const topic = (topics as any[])[0];
    if (!topic) {
      res.status(404).json({ error: '专题不存在' });
      return;
    }

    const [images] = await pool.query(`
      SELECT i.* FROM images i
      JOIN topic_images ti ON i.id = ti.image_id
      WHERE ti.topic_id = ?
    `, [id]);

    res.json({ data: { ...topic, images } });
  } catch (err) {
    console.error('获取专题详情失败:', err);
    res.status(500).json({ error: '获取专题详情失败' });
  }
});

// 获取专题内随机一对图片进行对比
router.get('/:id/compare', async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);

    const [images] = await pool.query(`
      SELECT i.id, i.title, i.filename, i.url, i.category_id FROM images i
      JOIN topic_images ti ON i.id = ti.image_id
      WHERE ti.topic_id = ?
      ORDER BY RAND()
      LIMIT 2
    `, [id]);

    const imageList = images as any[];
    if (imageList.length < 2) {
      res.status(400).json({ error: '该专题图片数量不足，无法进行对比' });
      return;
    }

    const [topics] = await pool.query('SELECT id, title, question_text FROM topics WHERE id = ?', [id]);
    const topic = (topics as any[])[0];

    res.json({
      data: {
        topic,
        left: imageList[0],
        right: imageList[1],
      }
    });
  } catch (err) {
    console.error('获取专题对比图片失败:', err);
    res.status(500).json({ error: '获取专题对比图片失败' });
  }
});

export default router;
