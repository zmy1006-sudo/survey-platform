import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import type { User } from '../../store';

const NAV = [
  { to: '/admin/dashboard', label: '签到看板', icon: '📊', adminOnly: false },
  { to: '/admin/campaigns', label: '活动管理', icon: '📋', adminOnly: false },
  { to: '/admin/surveys',  label: '问卷管理', icon: '📝', adminOnly: false },
  { to: '/admin/analysis', label: '数据分析', icon: '📈', adminOnly: false },
  { to: '/admin/contacts', label: '联系人',   icon: '👥', adminOnly: false },
  { to: '/admin/users',    label: '账号管理', icon: '👤', adminOnly: true  },
  { to: '/admin/settings', label: '数据备份', icon: '💾', adminOnly: true  },
];

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const raw = sessionStorage.getItem('es_user');
  const user: User | null = raw ? JSON.parse(raw) : null;
  const isAdmin = user?.role === 'admin';

  function logout() {
    sessionStorage.removeItem('es_session');
    sessionStorage.removeItem('es_user');
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-slate-100 flex">
      <aside className={`bg-slate-900 text-white flex-shrink-0 flex flex-col transition-all duration-200 ${collapsed ? 'w-14' : 'w-48'}`}>
        <div className="px-3 py-4 border-b border-slate-700 flex items-center gap-2">
          <span className="text-lg">🕊️</span>
          {!collapsed && <span className="font-bold text-sm">飞鸽调研管理</span>}
          <button onClick={() => setCollapsed(c => !c)} className="ml-auto text-slate-400 hover:text-white text-xs">☰</button>
        </div>
        <nav className="flex-1 py-2">
          {NAV.filter(n => !n.adminOnly || isAdmin).map(item => (
            <NavLink key={item.to} to={item.to} end={item.to === '/admin/dashboard'}
              className={({ isActive }) => `flex items-center gap-2 px-3 py-2.5 text-sm transition-colors ${isActive ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}>
              <span className="text-sm">{item.icon}</span>
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>
        {!collapsed && (
          <div className="px-3 py-3 border-t border-slate-700 space-y-1">
            <div className="text-xs text-slate-400 px-1 truncate" title={user?.displayName || ''}>👤 {user?.displayName}</div>
            <button onClick={logout} className="w-full text-left text-slate-400 hover:text-white text-xs px-1">登出</button>
          </div>
        )}
        {collapsed && <button onClick={logout} className="px-3 py-3 border-t border-slate-700 text-slate-400 hover:text-white text-xs">🚪</button>}
      </aside>
      <main className="flex-1 overflow-auto"><Outlet /></main>
    </div>
  );
}
