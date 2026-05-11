import { useState, useEffect } from 'react';
import { Upload, Trash2, Search } from 'lucide-react';
import { getAdminImages, getAdminCategories, uploadImage, deleteImage } from '../../api';
import type { AdminImage, Category } from '../../types';

export default function AdminImages() {
  const [images, setImages] = useState<AdminImage[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [categories, setCategories] = useState<Category[]>([]);
  const [filterCategory, setFilterCategory] = useState<number | ''>('');
  const [showUpload, setShowUpload] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState<number | ''>('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchImages = () => {
    setLoading(true);
    getAdminImages({ page, pageSize: 20, category_id: filterCategory || undefined })
      .then((res) => {
        setImages(res.data.data.list);
        setTotal(res.data.data.total);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    getAdminCategories().then((res) => setCategories(res.data.data)).catch(console.error);
  }, []);

  useEffect(() => {
    fetchImages();
  }, [page, filterCategory]);

  const handleUpload = async () => {
    if (!uploadFile) return;
    const formData = new FormData();
    formData.append('image', uploadFile);
    formData.append('title', uploadTitle || uploadFile.name);
    if (uploadCategory) formData.append('category_id', String(uploadCategory));
    try {
      await uploadImage(formData);
      setShowUpload(false);
      setUploadFile(null);
      setUploadTitle('');
      setUploadCategory('');
      fetchImages();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这张图片吗？')) return;
    try {
      await deleteImage(id);
      fetchImages();
    } catch (err) {
      console.error(err);
    }
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-slate-800">图片管理</h1>
        <button
          onClick={() => setShowUpload(true)}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors text-sm"
        >
          <Upload className="w-4 h-4" />
          上传图片
        </button>
      </div>

      {/* 分类筛选 */}
      <div className="flex items-center gap-2 mb-4">
        <Search className="w-4 h-4 text-slate-400" />
        <select
          value={filterCategory}
          onChange={(e) => { setFilterCategory(e.target.value as number | ''); setPage(1); }}
          className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm outline-none focus:border-emerald-500"
        >
          <option value="">全部分类</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* 图片列表 */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="text-left px-4 py-3 font-medium text-slate-600">图片</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">标题</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">分类</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">投票数</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">上传时间</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">操作</th>
            </tr>
          </thead>
          <tbody>
            {images.map((img) => (
              <tr key={img.id} className="border-b border-slate-100 hover:bg-slate-50">
                <td className="px-4 py-3">
                  <img src={img.url} alt={img.title} className="w-14 h-14 rounded-lg object-cover bg-slate-100" />
                </td>
                <td className="px-4 py-3 font-medium text-slate-700">{img.title}</td>
                <td className="px-4 py-3">
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full text-xs">
                    {img.category_name || '未分类'}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">{img.vote_count}</td>
                <td className="px-4 py-3 text-slate-400 text-xs">{new Date(img.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <button onClick={() => handleDelete(img.id)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
            {images.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center py-10 text-slate-400">暂无图片</td>
              </tr>
            )}
          </tbody>
        </table>
        {/* 分页 */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 p-4 border-t border-slate-200">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`w-8 h-8 rounded-lg text-sm font-medium ${page === p ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 上传弹窗 */}
      {showUpload && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => setShowUpload(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md mx-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-slate-800 mb-4">上传图片</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-600 mb-1">图片文件</label>
                <input type="file" accept="image/*" onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="w-full text-sm file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:text-emerald-700 file:text-sm file:font-medium hover:file:bg-emerald-100" />
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">标题</label>
                <input type="text" value={uploadTitle} onChange={(e) => setUploadTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:border-emerald-500 text-sm" placeholder="图片标题" />
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">分类</label>
                <select value={uploadCategory} onChange={(e) => setUploadCategory(e.target.value as number | '')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:border-emerald-500 text-sm">
                  <option value="">不选择</option>
                  {categories.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowUpload(false)} className="flex-1 py-2 border border-slate-300 rounded-xl text-sm text-slate-600 hover:bg-slate-50">取消</button>
                <button onClick={handleUpload} disabled={!uploadFile} className="flex-1 py-2 bg-emerald-600 text-white rounded-xl text-sm hover:bg-emerald-700 disabled:opacity-50">上传</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
