import { Router, Request, Response } from 'express';
import pool from '../config/db';

const router = Router();

// 获取所有分类
router.get('/', async (_req: Request, res: Response) => {
  try {
    const [rows] = await pool.query('SELECT * FROM categories ORDER BY id ASC');
    res.json({ data: rows });
  } catch (err) {
    console.error('获取分类失败:', err);
    res.status(500).json({ error: '获取分类失败' });
  }
});

export default router;
