import { useState, useEffect, useCallback } from 'react';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import { Shuffle, ZoomIn, ZoomOut, RotateCcw, Check } from 'lucide-react';
import { getCategories, getRandomImages, submitVote, getPublicSettings } from '../api';
import type { Category, ImageInfo } from '../types';

function getSessionId(): string {
  let id = localStorage.getItem('session_id');
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem('session_id', id);
  }
  return id;
}

/** 生成图对标识（较小的id在前） */
function pairKey(id1: number, id2: number): string {
  return id1 < id2 ? `${id1}-${id2}` : `${id2}-${id1}`;
}

/** 获取已评图对的 Set */
function getVotedPairs(): Set<string> {
  const raw = localStorage.getItem('voted_pairs');
  return raw ? new Set(JSON.parse(raw)) : new Set();
}

/** 记录已评图对 */
function saveVotedPair(id1: number, id2: number) {
  const pairs = getVotedPairs();
  pairs.add(pairKey(id1, id2));
  localStorage.setItem('voted_pairs', JSON.stringify([...pairs]));
}

export default function HomePage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>(undefined);
  const [leftImage, setLeftImage] = useState<ImageInfo | null>(null);
  const [rightImage, setRightImage] = useState<ImageInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [voted, setVoted] = useState(false);
  const [selectedVote, setSelectedVote] = useState<'left' | 'right' | 'both' | null>(null);
  const [question, setQuestion] = useState('对比两张图片，你的倾向是？');
  const [error, setError] = useState('');

  useEffect(() => {
    getCategories().then((res) => setCategories(res.data.data)).catch(console.error);
    getPublicSettings().then((res) => setQuestion(res.data.data.default_question)).catch(console.error);
  }, []);

  const fetchImages = useCallback(async (categoryId?: number, retries = 30) => {
    setLoading(true);
    setVoted(false);
    setSelectedVote(null);
    setError('');
    try {
      const res = await getRandomImages(categoryId);
      const left = res.data.data.left;
      const right = res.data.data.right;
      const votedPairs = getVotedPairs();
      // 如果这组图对已经评过且还有重试次数，再抽一次
      if (votedPairs.has(pairKey(left.id, right.id)) && retries > 0) {
        await fetchImages(categoryId, retries - 1);
        return;
      }
      setLeftImage(left);
      setRightImage(right);
      // 全部已评完时显示提示
      if (retries === 0) {
        setError('你已评价完当前分类的所有图片对比！');
      }
    } catch (err: any) {
      setError(err.response?.data?.error || '获取图片失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchImages(selectedCategory);
  }, [selectedCategory, fetchImages]);

  const handleVote = async (result: 'left' | 'right' | 'both') => {
    if (!leftImage || !rightImage || voted) return;
    setSelectedVote(result);
    try {
      await submitVote({
        left_image_id: leftImage.id,
        right_image_id: rightImage.id,
        result,
        session_id: getSessionId(),
      });
      // 本地记录已评图对，下次自动跳过
      saveVotedPair(leftImage.id, rightImage.id);
      setVoted(true);
    } catch (err: any) {
      if (err.response?.status === 409) {
        // 服务端已记录，也存到本地避免重复请求
        saveVotedPair(leftImage.id, rightImage.id);
        setVoted(true);
      }
      console.error(err);
    }
  };

  return (
    <div className="h-screen pt-16 bg-gradient-to-b from-slate-50 to-white flex flex-col">
      <div className="flex-1 max-w-7xl mx-auto px-4 py-4 flex flex-col min-h-0">
        {/* 分类筛选 */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 scrollbar-hide shrink-0">
          <button
            onClick={() => setSelectedCategory(undefined)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
              selectedCategory === undefined
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            全部
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
                selectedCategory === cat.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* 对比问题 */}
        <p className="text-center text-slate-500 text-sm mb-3 shrink-0">{question}</p>

        {/* 双图对比区 */}
        {loading ? (
          <div className="flex items-center justify-center flex-1">
            <div className="animate-spin rounded-full h-10 w-10 border-2 border-emerald-500 border-t-transparent" />
          </div>
        ) : error ? (
          <div className="flex items-center justify-center flex-1 text-slate-400">
            <p>{error}</p>
          </div>
        ) : leftImage && rightImage ? (
          <>
            <div className="grid grid-cols-2 gap-3 flex-1 min-h-0 mb-3">
              {[leftImage, rightImage].map((img, idx) => (
                <div key={idx} className="bg-white rounded-xl shadow-lg overflow-hidden border border-slate-200 flex flex-col min-h-0">
                  <div className="flex-1 min-h-0 relative">
                    <TransformWrapper
                      initialScale={1}
                      minScale={0.5}
                      maxScale={4}
                      centerOnInit
                      wheel={{ step: 0.1 }}
                    >
                      {({ zoomIn, zoomOut, resetTransform }) => (
                        <>
                          <TransformComponent wrapperClass="!w-full !h-full" contentClass="!w-full !h-full">
                            <img
                              src={img.url}
                              alt={img.title}
                              className="w-full h-full object-contain bg-slate-50"
                              loading="lazy"
                            />
                          </TransformComponent>
                          <div className="absolute bottom-1 right-1 flex items-center gap-1 bg-white/80 backdrop-blur-sm rounded-lg p-1 shadow-sm">
                            <button onClick={() => zoomOut()} className="p-1 rounded hover:bg-slate-100 text-slate-500" title="缩小">
                              <ZoomOut className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => resetTransform()} className="p-1 rounded hover:bg-slate-100 text-slate-500" title="重置">
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => zoomIn()} className="p-1 rounded hover:bg-slate-100 text-slate-500" title="放大">
                              <ZoomIn className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </TransformWrapper>
                  </div>
                  <div className="p-2 bg-white border-t border-slate-100 shrink-0">
                    <p className="font-medium text-slate-800 text-xs truncate">{img.title}</p>
                    {img.category_name && (
                      <span className="inline-block mt-0.5 px-1.5 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] rounded-full">
                        {img.category_name}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* 投票面板 */}
            {!voted ? (
              <div className="flex justify-center gap-4 shrink-0 pb-1">
                <button
                  onClick={() => handleVote('left')}
                  className={`px-7 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    selectedVote === 'left'
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200'
                      : 'bg-white text-slate-700 border-2 border-slate-200 hover:border-emerald-400 hover:shadow-md'
                  }`}
                >
                  左图更贴合
                </button>
                <button
                  onClick={() => handleVote('both')}
                  className={`px-7 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    selectedVote === 'both'
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200'
                      : 'bg-white text-slate-700 border-2 border-slate-200 hover:border-emerald-400 hover:shadow-md'
                  }`}
                >
                  两者相似
                </button>
                <button
                  onClick={() => handleVote('right')}
                  className={`px-7 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    selectedVote === 'right'
                      ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200'
                      : 'bg-white text-slate-700 border-2 border-slate-200 hover:border-emerald-400 hover:shadow-md'
                  }`}
                >
                  右图更贴合
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 shrink-0 pb-1">
                <div className="flex items-center gap-2 text-emerald-600">
                  <Check className="w-5 h-5" />
                  <span className="font-medium">投票成功！</span>
                </div>
                <button
                  onClick={() => fetchImages(selectedCategory)}
                  className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200 text-sm"
                >
                  <Shuffle className="w-4 h-4" />
                  换一组对比
                </button>
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
