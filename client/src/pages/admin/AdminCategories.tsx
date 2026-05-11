import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { getAdminCategories, createCategory, updateCategory, deleteCategory } from '../../api';

interface CategoryItem {
  id: number;
  name: string;
  description: string;
  image_count: number;
}

export default function AdminCategories() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<CategoryItem | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const fetchCategories = () => {
    getAdminCategories().then((res) => setCategories(res.data.data)).catch(console.error);
  };

  useEffect(() => { fetchCategories(); }, []);

  const handleSubmit = async () => {
    if (!name.trim()) return;
    try {
      if (editItem) {
        await updateCategory(editItem.id, { name, description });
      } else {
        await createCategory({ name, description });
      }
      setShowModal(false);
      fetchCategories();
    } catch (err) {
      console.error(err);
    }
  };

  const handleEdit = (item: CategoryItem) => {
    setEditItem(item);
    setName(item.name);
    setDescription(item.description);
    setShowModal(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除此分类吗？')) return;
    try {
      await deleteCategory(id);
      fetchCategories();
    } catch (err) {
      console.error(err);
    }
  };

  const openCreate = () => {
    setEditItem(null);
    setName('');
    setDescription('');
    setShowModal(true);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-slate-800">分类管理</h1>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors text-sm">
          <Plus className="w-4 h-4" />
          新建分类
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="text-left px-4 py-3 font-medium text-slate-600">名称</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">描述</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">图片数</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">操作</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id} className="border-b border-slate-100 hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-700">{c.name}</td>
                <td className="px-4 py-3 text-slate-500">{c.description || '-'}</td>
                <td className="px-4 py-3 text-slate-600">{c.image_count}</td>
                <td className="px-4 py-3 flex gap-1">
                  <button onClick={() => handleEdit(c)} className="p-1.5 text-blue-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(c.id)} className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
            {categories.length === 0 && (
              <tr><td colSpan={4} className="text-center py-10 text-slate-400">暂无分类</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md mx-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-slate-800 mb-4">{editItem ? '编辑分类' : '新建分类'}</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-slate-600 mb-1">名称 *</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:border-emerald-500 text-sm" />
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">描述</label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:border-emerald-500 text-sm resize-none" />
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setShowModal(false)} className="flex-1 py-2 border border-slate-300 rounded-xl text-sm text-slate-600 hover:bg-slate-50">取消</button>
                <button onClick={handleSubmit} className="flex-1 py-2 bg-emerald-600 text-white rounded-xl text-sm hover:bg-emerald-700">{editItem ? '保存' : '创建'}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
