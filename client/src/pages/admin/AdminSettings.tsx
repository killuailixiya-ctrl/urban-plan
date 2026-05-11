import { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import { getAdminSettings, updateSettings } from '../../api';

export default function AdminSettings() {
  const [defaultQuestion, setDefaultQuestion] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    getAdminSettings()
      .then((res) => {
        const q = res.data.data.find((s) => s.setting_key === 'default_question');
        if (q) setDefaultQuestion(q.setting_value);
      })
      .catch(console.error);
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      await updateSettings('default_question', defaultQuestion);
      setMessage('保存成功');
      setTimeout(() => setMessage(''), 2000);
    } catch (err) {
      console.error(err);
      setMessage('保存失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold text-slate-800 mb-6">系统设置</h1>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 max-w-lg">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">默认对比问题</label>
            <p className="text-xs text-slate-400 mb-2">此问题将显示在随机对比页面上方</p>
            <input
              type="text"
              value={defaultQuestion}
              onChange={(e) => setDefaultQuestion(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 outline-none transition-all"
              placeholder="对比两张图片，你的倾向是？"
            />
          </div>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 disabled:opacity-50 transition-colors text-sm"
          >
            <Save className="w-4 h-4" />
            {saving ? '保存中...' : '保存设置'}
          </button>
          {message && (
            <p className={`text-sm ${message === '保存成功' ? 'text-emerald-600' : 'text-red-500'}`}>{message}</p>
          )}
        </div>
      </div>
    </div>
  );
}
