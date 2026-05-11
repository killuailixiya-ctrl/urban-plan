import { Router, Request, Response } from 'express';
import pool from '../config/db';

const router = Router();

// 获取公开设置（默认对比问题）
router.get('/public', async (_req: Request, res: Response) => {
  try {
    const [rows] = await pool.query(
      "SELECT setting_key, setting_value FROM settings WHERE setting_key = 'default_question'"
    );
    const settings = rows as any[];
    const defaultQuestion = settings.length > 0
      ? settings[0].setting_value
      : '对比两张图片，你的倾向是？';

    res.json({ data: { default_question: defaultQuestion } });
  } catch (err) {
    console.error('获取设置失败:', err);
    res.status(500).json({ error: '获取设置失败' });
  }
});

export default router;
