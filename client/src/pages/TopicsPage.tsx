import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Image, Vote } from 'lucide-react';
import { getTopics } from '../api';
import type { Topic } from '../types';

export default function TopicsPage() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    getTopics()
      .then((res) => setTopics(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen pt-16 flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-emerald-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-16 bg-gradient-to-b from-slate-50 to-white">
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-8">
          <FileText className="w-6 h-6 text-emerald-600" />
          <h1 className="text-2xl font-semibold text-slate-800">专题对比</h1>
        </div>

        {topics.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>暂无专题</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {topics.map((topic) => (
              <button
                key={topic.id}
                onClick={() => navigate(`/topics/${topic.id}`)}
                className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hover:shadow-lg hover:border-emerald-200 transition-all text-left group"
              >
                <h3 className="font-semibold text-slate-800 text-lg mb-3 group-hover:text-emerald-700 transition-colors">
                  {topic.title}
                </h3>
                {topic.question_text && (
                  <p className="text-sm text-slate-500 mb-4 line-clamp-2">{topic.question_text}</p>
                )}
                <div className="flex items-center gap-4 text-sm text-slate-400">
                  <span className="flex items-center gap-1">
                    <Image className="w-4 h-4" />
                    {topic.image_count} 张图
                  </span>
                  <span className="flex items-center gap-1">
                    <Vote className="w-4 h-4" />
                    {topic.vote_count} 票
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
