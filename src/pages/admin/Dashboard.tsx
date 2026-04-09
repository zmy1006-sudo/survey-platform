import { useEffect, useState } from 'react';
import { getAccessibleSubmissions, getAccessibleCampaigns, updateSubmissionStatus, STATUS_LABELS } from '../../store';
import type { Submission, Campaign, User } from '../../store';

export default function Dashboard() {
  const [subs, setSubs] = useState<Submission[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [filter, setFilter] = useState('all');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  function load() {
    const raw = sessionStorage.getItem('es_user');
    const user: User | null = raw ? JSON.parse(raw) : null;
    setCurrentUser(user);
    setSubs(getAccessibleSubmissions(user!).sort((a, b) => b.submittedAt - a.submittedAt));
    setCampaigns(getAccessibleCampaigns(user!));
  }
  useEffect(() => { load(); }, []);
  const filtered = filter === 'all' ? subs : subs.filter(s => s.campaignId === filter);
  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-xl font-bold text-slate-800">📊 签到看板</h1><p className="text-sm text-slate-500 mt-1">{currentUser?.role === 'admin' ? '总管理员视图（全部数据）' : `${currentUser?.displayName} 的数据`}</p></div>
        <div className="bg-white rounded-xl px-4 py-2 text-center shadow-sm border"><div className="text-2xl font-bold text-blue-600">{subs.length}</div><div className="text-xs text-slate-500">总签到数</div></div>
      </div>
      <div className="grid grid-cols-4 gap-4 mb-6">
        {(['new','contacted','interested','signed'] as const).map(status => {
          const count = subs.filter(s => s.status === status).length;
          const colors = ['bg-blue-50 border-blue-200','bg-yellow-50 border-yellow-200','bg-orange-50 border-orange-200','bg-green-50 border-green-200'];
          const colorIdx = ['new','contacted','interested','signed'].indexOf(status);
          return <div key={status} className={`rounded-xl p-4 border ${colors[colorIdx]}`}><div className="text-2xl font-bold text-slate-800">{count}</div><div className="text-xs text-slate-500 mt-1">{STATUS_LABELS[status]}</div></div>;
        })}
      </div>
      <div className="mb-4 flex gap-2 flex-wrap">
        <button onClick={() => setFilter('all')} className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${filter === 'all' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200 hover:border-blue-400'}`}>全部活动</button>
        {campaigns.map(c => <button key={c.id} onClick={() => setFilter(c.id)} className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${filter === c.id ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200'}`}>{c.name}</button>)}
      </div>
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50"><tr>{['企业名称','姓名','职位','电话','活动','提交时间','状态'].map(h => <th key={h} className="text-left px-4 py-3 text-slate-600 font-medium">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? <tr><td colSpan={7} className="text-center py-12 text-slate-400">暂无签到数据</td></tr>
            : filtered.map(s => (
              <tr key={s.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-800">{s.companyName}</td>
                <td className="px-4 py-3 text-slate-600">{s.contact.name}</td>
                <td className="px-4 py-3 text-slate-600">{s.contact.position}</td>
                <td className="px-4 py-3 text-slate-600 font-mono text-xs">{s.contact.phone}</td>
                <td className="px-4 py-3 text-slate-400 text-xs">{campaigns.find(c => c.id === s.campaignId)?.name || s.campaignId}</td>
                <td className="px-4 py-3 text-slate-400 text-xs">{new Date(s.submittedAt).toLocaleString('zh-CN')}</td>
                <td className="px-4 py-3">
                  <select value={s.status} onChange={e => { updateSubmissionStatus(s.id, e.target.value as Submission['status']); load(); }}
                    className={`text-xs rounded-lg px-2 py-1 border font-medium cursor-pointer ${
                      s.status === 'new' ? 'bg-blue-50 border-blue-200 text-blue-600' :
                      s.status === 'contacted' ? 'bg-yellow-50 border-yellow-200 text-yellow-600' :
                      s.status === 'interested' ? 'bg-orange-50 border-orange-200 text-orange-600' :
                      'bg-green-50 border-green-200 text-green-600'}`}>
                    {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
