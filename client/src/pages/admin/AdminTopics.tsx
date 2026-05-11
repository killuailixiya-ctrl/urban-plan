import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { getAdminTopics, getAdminImages, createTopic, updateTopic, deleteTopic } from '../../api';
import type { Topic, AdminImage } from '../../types';

export default function AdminTopics() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [allImages, setAllImages] = useState<AdminImage[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const fetchData = async () => {
    try {
      const [tRes, iRes] = await Promise.all([getAdminTopics(), getAdminImages({ pageSize: 999 })]);
      setTopics(tRes.data.data);
      setAllImages(iRes.data.data.list);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async () => {
    if (!title.trim() || selectedIds.length < 2) return;
    try {
      if (editId) {
        await updateTopic(editId, { title, question_text: questionText, image_ids: selectedIds });
      } else {
        await createTopic({ title, question_text: questionText, image_ids: selectedIds });
      }
      setShowModal(false);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleEdit = (topic: Topic) => {
    setEditId(topic.id);
    setTitle(topic.title);
    setQuestionText(topic.question_text);
    setSelectedIds([]);
    setShowModal(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除此专题吗？')) return;
    try {
      await deleteTopic(id);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const openCreate = () => {
    setEditId(null);
    setTitle('');
    setQuestionText('');
    setSelectedIds([]);
    setShowModal(true);
  };

  const toggleImage = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-slate-800">专题管理</h1>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors text-sm">
          <Plus className="w-4 h-4" />
          新建专题
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {topics.map((topic) => (
          <div key={topic.id} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
            <h3 className="font-semibold text-slate-800 mb-1">{topic.title}</h3>
            {topic.question_text && <p className="text-xs text-slate-500 mb-3">{topic.question_text}</p>}
            <p className="text-xs text-slate-400 mb-3">{topic.image_count} 张图 · {topic.vote_count} 票</p>
            <div className="flex gap-2">
              <button onClick={() => handleEdit(topic)} className="flex-1 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50">编辑</button>
              <button onClick={() => handleDelete(topic.id)} className="flex-1 py-1.5 text-xs border border-red-200 rounded-lg text-red-500 hover:bg-red-50">删除</button>
            </div>
          </div>
        ))}
        {topics.length === 0 && (
          <div className="col-span-full text-center py-20 text-slate-400">暂无专题</div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg mx-4 shadow-xl max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-slate-800 mb-4">{editId ? '编辑专题' : '新建专题'}</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-600 mb-1">专题标题 *</label>
                <input type="text" value={title} onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:border-emerald-500 text-sm" />
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">自定义对比问题</label>
                <input type="text" value={questionText} onChange={(e) => setQuestionText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:border-emerald-500 text-sm" placeholder="留空则使用默认问题" />
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-2">选择图片（至少2张）</label>
                <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto">
                  {allImages.map((img) => (
                    <button key={img.id} onClick={() => toggleImage(img.id)}
                      className={`relative rounded-xl overflow-hidden border-2 transition-all ${selectedIds.includes(img.id) ? 'border-emerald-500 ring-2 ring-emerald-200' : 'border-slate-200 hover:border-slate-300'}`}>
                      <img src={img.url} alt={img.title} className="w-full h-16 object-cover" />
                      {selectedIds.includes(img.id) && (
                        <div className="absolute top-1 right-1 w-4 h-4 bg-emerald-500 rounded-full flex items-center justify-center">
                          <span className="text-white text-[10px]">✓</span>
                        </div>
                      )}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-400 mt-1">已选 {selectedIds.length} 张</p>
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowModal(false)} className="flex-1 py-2 border border-slate-300 rounded-xl text-sm text-slate-600 hover:bg-slate-50">取消</button>
                <button onClick={handleSubmit} disabled={selectedIds.length < 2} className="flex-1 py-2 bg-emerald-600 text-white rounded-xl text-sm hover:bg-emerald-700 disabled:opacity-50">
                  {editId ? '保存' : '创建'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
