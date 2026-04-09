import { useEffect, useState } from 'react';
import { getUsers, updateUser } from '../../store';
import type { User } from '../../store';

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [msg, setMsg] = useState('');
  function load() { setUsers(getUsers()); }
  useEffect(() => { load(); }, []);
  function handleSave() {
    if (!editUser || !editUser.password || editUser.password.length < 4) { setMsg('密码至少4位'); return; }
    updateUser(editUser); load(); setEditUser(null); setMsg('✅ 保存成功！'); setTimeout(() => setMsg(''), 2500);
  }
  const accounts = [
    { u: 'admin',  p: 'energy2026', r: '🔑 总管理员（查看全部数据）' },
    { u: 'oper01', p: 'Wx7kQ2nZ',   r: '📋 管理员A' },
    { u: 'oper02', p: 'Rm9pTv4j',   r: '📋 管理员B' },
    { u: 'oper03', p: 'Hb3YcXd6',   r: '📋 管理员C' },
    { u: 'oper04', p: 'Nk8ZmWq1',   r: '📋 管理员D' },
  ];
  return (
    <div className="p-6 max-w-3xl">
      <div className="mb-6"><h1 className="text-xl font-bold text-slate-800">👤 账号管理</h1><p className="text-sm text-slate-500 mt-1">修改账号密码 · 总管理员可见</p></div>
      {msg && <div className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-2.5 rounded-xl text-sm">{msg}</div>}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden mb-6">
        <div className="bg-slate-50 px-4 py-3 border-b"><h3 className="text-sm font-semibold text-slate-700">账号列表</h3></div>
        <table className="w-full text-sm">
          <thead><tr className="text-left text-slate-500 text-xs">
            <th className="px-4 py-3 font-medium">账号</th><th className="px-4 py-3 font-medium">显示名</th><th className="px-4 py-3 font-medium">角色</th><th className="px-4 py-3 font-medium">操作</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">
            {users.map(u => (
              <tr key={u.username} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-slate-700">{u.username}</td>
                <td className="px-4 py-3 text-slate-600">{u.displayName}</td>
                <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full font-medium ${u.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>{u.role === 'admin' ? '🔑 总管理员' : '📋 普通用户'}</span></td>
                <td className="px-4 py-3"><button onClick={() => setEditUser({ ...u, password: '' })} className="text-blue-600 hover:text-blue-800 text-xs border border-blue-200 hover:border-blue-400 px-3 py-1 rounded-lg">修改密码</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4" onClick={() => setEditUser(null)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold text-slate-800 mb-1">修改密码</h3>
            <p className="text-sm text-slate-500 mb-4">账号：<span className="font-mono">{editUser.username}</span>（{editUser.displayName}）</p>
            <div className="space-y-3">
              <div><label className="block text-sm font-medium mb-1">新密码（至少4位）</label>
                <input type="password" value={editUser.password} onChange={e => setEditUser(u => u ? { ...u, password: e.target.value } : u)} placeholder="请输入新密码"
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-blue-500" /></div>
              <div className="flex gap-2">
                <button onClick={handleSave} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl font-medium text-sm">保存</button>
                <button onClick={() => setEditUser(null)} className="px-5 py-2.5 border border-slate-200 text-slate-600 rounded-xl text-sm hover:bg-slate-50">取消</button>
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <h3 className="text-sm font-semibold text-blue-800 mb-2">📋 初始账号密码</h3>
        <div className="space-y-1.5 text-sm">
          {accounts.map((a, i) => (
            <div key={i} className="flex items-center gap-3 text-blue-700">
              <span className="font-mono bg-blue-100 px-2 py-0.5 rounded text-xs">{a.u}</span>
              <span className="font-mono text-xs">/ {a.p}</span>
              <span className="text-blue-500 text-xs">→ {a.r}</span>
            </div>
          ))}
        </div>
        <p className="text-xs text-blue-400 mt-3">⚠️ 首次登录后请立即修改密码</p>
      </div>
    </div>
  );
}
