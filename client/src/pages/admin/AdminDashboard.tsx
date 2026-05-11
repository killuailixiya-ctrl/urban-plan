import { useState, useEffect } from 'react';
import { Image, Vote, Tags, FileText, Activity } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { getOverviewStats, getTopImages } from '../../api';
import type { OverviewStats, ImageStats } from '../../types';

export default function AdminDashboard() {
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [topImages, setTopImages] = useState<ImageStats[]>([]);

  useEffect(() => {
    Promise.all([getOverviewStats(), getTopImages()])
      .then(([statsRes, topRes]) => {
        setStats(statsRes.data.data);
        setTopImages(topRes.data.data);
      })
      .catch(console.error);
  }, []);

  const cards = stats
    ? [
        { label: '总图片数', value: stats.imageCount, icon: Image, color: 'text-blue-600', bg: 'bg-blue-50' },
        { label: '总投票数', value: stats.voteCount, icon: Vote, color: 'text-emerald-600', bg: 'bg-emerald-50' },
        { label: '分类数', value: stats.categoryCount, icon: Tags, color: 'text-purple-600', bg: 'bg-purple-50' },
        { label: '专题数', value: stats.topicCount, icon: FileText, color: 'text-amber-600', bg: 'bg-amber-50' },
      ]
    : [];

  return (
    <div>
      <h1 className="text-2xl font-semibold text-slate-800 mb-6">数据总览</h1>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        {cards.map((card) => (
          <div key={card.label} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">{card.label}</p>
                <p className="text-3xl font-bold text-slate-800">{card.value}</p>
              </div>
              <div className={`p-3 rounded-xl ${card.bg}`}>
                <card.icon className={`w-6 h-6 ${card.color}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 投票趋势图 */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-5 h-5 text-emerald-600" />
            <h2 className="font-semibold text-slate-800">近7天投票趋势</h2>
          </div>
          {stats && stats.trends.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={stats.trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[250px] flex items-center justify-center text-slate-400 text-sm">暂无数据</div>
          )}
        </div>

        {/* 热门排行 */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
          <h2 className="font-semibold text-slate-800 mb-4">热门图片排行</h2>
          {topImages.length > 0 ? (
            <div className="space-y-3">
              {topImages.map((img, idx) => (
                <div key={img.id} className="flex items-center gap-3">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    idx < 3 ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {idx + 1}
                  </span>
                  <img src={img.url} alt={img.title} className="w-10 h-10 rounded-lg object-cover bg-slate-100" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700 truncate">{img.title}</p>
                    {img.category_name && <p className="text-xs text-slate-400">{img.category_name}</p>}
                  </div>
                  <span className="text-sm font-semibold text-emerald-600">{img.fit_count} 票</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-[250px] flex items-center justify-center text-slate-400 text-sm">暂无数据</div>
          )}
        </div>
      </div>
    </div>
  );
}
