import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import { ArrowLeft, ZoomIn, ZoomOut, RotateCcw, Shuffle, Check } from 'lucide-react';
import { getTopicCompare, submitVote } from '../api';
import type { ImageInfo, Topic } from '../types';

function getSessionId(): string {
  let id = localStorage.getItem('session_id');
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem('session_id', id);
  }
  return id;
}

/** 生成图对标识 */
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

export default function TopicComparePage() {
  const { id } = useParams<{ id: string }>();
  const [topic, setTopic] = useState<Topic | null>(null);
  const [leftImage, setLeftImage] = useState<ImageInfo | null>(null);
  const [rightImage, setRightImage] = useState<ImageInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [voted, setVoted] = useState(false);
  const [selectedVote, setSelectedVote] = useState<'left' | 'right' | 'both' | null>(null);
  const [allDone, setAllDone] = useState(false);

  const fetchCompare = async (retries = 20) => {
    if (!id) return;
    setLoading(true);
    setVoted(false);
    setSelectedVote(null);
    try {
      const res = await getTopicCompare(Number(id));
      const left = res.data.data.left;
      const right = res.data.data.right;
      const votedPairs = getVotedPairs();
      if (votedPairs.has(pairKey(left.id, right.id)) && retries > 0) {
        await fetchCompare(retries - 1);
        return;
      }
      setTopic(res.data.data.topic);
      setLeftImage(left);
      setRightImage(right);
      if (retries === 0) setAllDone(true);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompare();
  }, [id]);

  const handleVote = async (result: 'left' | 'right' | 'both') => {
    if (!leftImage || !rightImage || !topic || voted) return;
    setSelectedVote(result);
    try {
      await submitVote({
        left_image_id: leftImage.id,
        right_image_id: rightImage.id,
        result,
        topic_id: topic.id,
        session_id: getSessionId(),
      });
      saveVotedPair(leftImage.id, rightImage.id);
      setVoted(true);
    } catch (err: any) {
      if (err.response?.status === 409) {
        saveVotedPair(leftImage.id, rightImage.id);
        setVoted(true);
      }
    }
  };

  return (
    <div className="h-screen pt-16 bg-gradient-to-b from-slate-50 to-white flex flex-col">
      <div className="flex-1 max-w-7xl mx-auto px-4 py-4 flex flex-col min-h-0">
        <Link to="/topics" className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-700 mb-3 text-sm shrink-0">
          <ArrowLeft className="w-4 h-4" />
          返回专题列表
        </Link>

        {topic && (
          <h1 className="text-lg font-semibold text-slate-800 mb-0.5 shrink-0">{topic.title}</h1>
        )}
        <p className="text-slate-500 text-sm mb-3 shrink-0">{topic?.question_text || '对比两张图片，你的倾向是？'}</p>

        {loading ? (
          <div className="flex items-center justify-center flex-1">
            <div className="animate-spin rounded-full h-10 w-10 border-2 border-emerald-500 border-t-transparent" />
          </div>
        ) : allDone ? (
          <div className="flex items-center justify-center flex-1 text-slate-400">
            <p>你已评价完该专题的所有图片对比！</p>
          </div>
        ) : leftImage && rightImage ? (
          <>
            <div className="grid grid-cols-2 gap-3 flex-1 min-h-0 mb-3">
              {[leftImage, rightImage].map((img, idx) => (
                <div key={idx} className="bg-white rounded-xl shadow-lg overflow-hidden border border-slate-200 flex flex-col min-h-0">
                  <div className="flex-1 min-h-0 relative">
                    <TransformWrapper initialScale={1} minScale={0.5} maxScale={4} centerOnInit wheel={{ step: 0.1 }}>
                      {({ zoomIn, zoomOut, resetTransform }) => (
                        <>
                          <TransformComponent wrapperClass="!w-full !h-full" contentClass="!w-full !h-full">
                            <img src={img.url} alt={img.title} className="w-full h-full object-contain bg-slate-50" loading="lazy" />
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
                  </div>
                </div>
              ))}
            </div>

            {!voted ? (
              <div className="flex justify-center gap-4 shrink-0 pb-1">
                <button onClick={() => handleVote('left')} className={`px-7 py-2.5 rounded-xl text-sm font-medium transition-all ${selectedVote === 'left' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200' : 'bg-white text-slate-700 border-2 border-slate-200 hover:border-emerald-400 hover:shadow-md'}`}>
                  左图更贴合
                </button>
                <button onClick={() => handleVote('both')} className={`px-7 py-2.5 rounded-xl text-sm font-medium transition-all ${selectedVote === 'both' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200' : 'bg-white text-slate-700 border-2 border-slate-200 hover:border-emerald-400 hover:shadow-md'}`}>
                  两者相似
                </button>
                <button onClick={() => handleVote('right')} className={`px-7 py-2.5 rounded-xl text-sm font-medium transition-all ${selectedVote === 'right' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200' : 'bg-white text-slate-700 border-2 border-slate-200 hover:border-emerald-400 hover:shadow-md'}`}>
                  右图更贴合
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 shrink-0 pb-1">
                <div className="flex items-center gap-2 text-emerald-600">
                  <Check className="w-5 h-5" />
                  <span className="font-medium">投票成功！</span>
                </div>
                <button onClick={fetchCompare} className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200 text-sm">
                  <Shuffle className="w-4 h-4" />
                  下一组
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="flex items-center justify-center flex-1 text-slate-400">
            <p>该专题暂无可用图片</p>
          </div>
        )}
      </div>
    </div>
  );
}
