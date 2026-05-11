import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env') });

import categoryRoutes from './routes/categories';
import imageRoutes from './routes/images';
import topicRoutes from './routes/topics';
import voteRoutes from './routes/votes';
import settingRoutes from './routes/settings';
import adminRoutes from './routes/admin';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 静态文件服务 - 提供上传的图片访问
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// 健康检查
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', message: '城市规划图片对比平台 API 运行中' });
});

// 公开路由
app.use('/api/categories', categoryRoutes);
app.use('/api/images', imageRoutes);
app.use('/api/topics', topicRoutes);
app.use('/api/votes', voteRoutes);
app.use('/api/settings', settingRoutes);

// 管理路由
app.use('/api/admin', adminRoutes);

app.listen(PORT, () => {
  console.log(`🚀 服务器已启动: http://localhost:${PORT}`);
});
