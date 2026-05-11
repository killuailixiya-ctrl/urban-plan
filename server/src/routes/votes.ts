import { Router, Request, Response } from 'express';
import pool from '../config/db';

const router = Router();

// 提交投票
router.post('/', async (req: Request, res: Response) => {
  try {
    const { left_image_id, right_image_id, result, topic_id, session_id } = req.body;

    // 参数校验
    if (!left_image_id || !right_image_id || !result || !session_id) {
      res.status(400).json({ error: '缺少必要参数' });
      return;
    }

    if (!['left', 'right', 'both'].includes(result)) {
      res.status(400).json({ error: '无效的投票结果' });
      return;
    }

    // 防重复投票：同一 session 对同一对图片（或同一专题）只能投一次
    let checkSql: string;
    let checkParams: any[];

    if (topic_id) {
      // 专题内：同一 session 对同一专题只允许投一次
      checkSql = 'SELECT id FROM votes WHERE session_id = ? AND topic_id = ?';
      checkParams = [session_id, topic_id];
    } else {
      // 随机对比：同一 session 对同一对图片只允许投一次（不考虑左右顺序）
      checkSql = `SELECT id FROM votes WHERE session_id = ? AND (
        (left_image_id = ? AND right_image_id = ?) OR (left_image_id = ? AND right_image_id = ?)
      ) AND topic_id IS NULL`;
      checkParams = [session_id, left_image_id, right_image_id, right_image_id, left_image_id];
    }

    const [existing] = await pool.query(checkSql, checkParams);
    if ((existing as any[]).length > 0) {
      res.status(409).json({ error: '你已经对此图片对投过票了' });
      return;
    }

    await pool.query(
      'INSERT INTO votes (left_image_id, right_image_id, result, topic_id, session_id) VALUES (?, ?, ?, ?, ?)',
      [left_image_id, right_image_id, result, topic_id || null, session_id]
    );

    res.json({ message: '投票成功' });
  } catch (err) {
    console.error('提交投票失败:', err);
    res.status(500).json({ error: '提交投票失败' });
  }
});

export default router;
