import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { validateLogin } from '../store';
import type { User } from '../store';

export default function Login() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  function handleLogin() {
    if (!username.trim() || !password.trim()) { setError('请输入账号和密码'); return; }
    const user = validateLogin(username.trim(), password);
    if (!user) { setError('账号或密码错误'); return; }
    sessionStorage.setItem('es_session', username.trim());
    sessionStorage.setItem('es_user', JSON.stringify(user));
    navigate('/admin');
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">⚡</div>
          <h1 className="text-2xl font-bold text-white">飞鸽调研管理系统</h1>
          <p className="text-blue-300 text-sm mt-1">请登录以继续</p>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur">
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-blue-200 mb-1.5">登录账号</label>
              <input value={username} onChange={e => setUsername(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleLogin()}
                placeholder="请输入账号" autoComplete="username"
                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-blue-300/40 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30" />
            </div>
            <div>
              <label className="block text-sm text-blue-200 mb-1.5">登录密码</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleLogin()}
                placeholder="请输入密码" autoComplete="current-password"
                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-blue-300/40 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/30" />
            </div>
            {error && <div className="bg-red-500/20 border border-red-500/40 rounded-xl px-4 py-2.5 text-red-300 text-sm">{error}</div>}
            <button onClick={handleLogin} className="w-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold py-3.5 rounded-xl text-base shadow-lg shadow-blue-600/30 transition-all">
              登录
            </button>
          </div>
        </div>
        <p className="text-center text-blue-400/40 text-xs mt-4">飞鸽调研管理系统 · 免费共享</p>
      </div>
    </div>
  );
}
