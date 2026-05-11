import { useEffect, useState } from 'react';
import { Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  LayoutDashboard, Image, Tags, FileText, Settings, LogOut, Building2,
} from 'lucide-react';

const navItems = [
  { path: '/admin', label: '数据总览', icon: LayoutDashboard },
  { path: '/admin/images', label: '图片管理', icon: Image },
  { path: '/admin/categories', label: '分类管理', icon: Tags },
  { path: '/admin/topics', label: '专题管理', icon: FileText },
  { path: '/admin/settings', label: '系统设置', icon: Settings },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [username] = useState(localStorage.getItem('admin_username') || '');

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (!token) {
      navigate('/admin/login');
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_username');
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* 侧边栏 */}
      <aside className="w-60 bg-slate-900 text-white flex flex-col">
        <div className="flex items-center gap-2 px-6 py-5 border-b border-slate-700">
          <Building2 className="w-6 h-6 text-emerald-400" />
          <span className="font-semibold">城市规划对比</span>
        </div>
        <nav className="flex-1 py-4">
          {navItems.map((item) => {
            const isActive = item.path === '/admin'
              ? location.pathname === '/admin'
              : location.pathname.startsWith(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-6 py-3 text-sm transition-colors ${
                  isActive
                    ? 'bg-emerald-600/20 text-emerald-300 border-r-2 border-emerald-400'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="px-6 py-4 border-t border-slate-700">
          <div className="text-sm text-slate-400 mb-2">{username}</div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-sm text-slate-400 hover:text-red-400 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            退出登录
          </button>
        </div>
      </aside>

      {/* 主内容区 */}
      <main className="flex-1 overflow-auto">
        <div className="p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
