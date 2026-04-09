import { useEffect, useState } from 'react';
import { getAccessibleSubmissions, getAccessibleCampaigns, updateSubmissionStatus, STATUS_LABELS } from '../../store';
import type { Submission, User, Campaign } from '../../store';

export default function Contacts() {
  const [subs, setSubs] = useState<Submission[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [campaignFilter, setCampaignFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  function load() {
    const raw = sessionStorage.getItem('es_user');
    const user: User | null = raw ? JSON.parse(raw) : null;
    setCurrentUser(user);
    setSubs(getAccessibleSubmissions(user!));
    setCampaigns(getAccessibleCampaigns(user!));
  }
  useEffect(() => { load(); }, []);

  function getCampaignName(id: string) {
    return campaigns.find(c => c.id === id)?.name || id;
  }
  function getInterest(q10: string | string[] | undefined) {
    if (!q10) return '';
    return Array.isArray(q10) ? q10.join('；') : String(q10);
  }

  function handleStatusChange(id: string, status: Submission['status']) {
    updateSubmissionStatus(id, status);
    load();
  }

  function handleExport() {
    const headers = ['企业名称','姓名','职位','电话','意向方向','跟进状态','提交时间','活动名称'];
    const rows = subs.map(s => [
      s.companyName,
      s.contact.name,
      s.contact.position,
      s.contact.phone,
      getInterest(s.answers['q10'] as string | string[] | undefined),
      STATUS_LABELS[s.status],
      new Date(s.submittedAt).toLocaleString('zh-CN'),
      getCampaignName(s.campaignId),
    ]);
    const csv = [headers, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `联系人汇总_${new Date().toLocaleDateString('zh-CN').replace(/\//g,'-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const displayed = subs
    .filter(s => campaignFilter === 'all' || s.campaignId === campaignFilter)
    .filter(s => statusFilter === 'all' || s.status === statusFilter)
    .sort((a, b) => b.submittedAt - a.submittedAt);

  const STATUS_COLORS: Record<string, string> = {
    new: 'bg-blue-50 border-blue-200 text-blue-600',
    contacted: 'bg-yellow-50 border-yellow-200 text-yellow-600',
    interested: 'bg-orange-50 border-orange-200 text-orange-600',
    signed: 'bg-green-50 border-green-200 text-green-600',
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">👥 联系人汇总</h1>
          <p className="text-sm text-slate-500 mt-1">
            {currentUser?.role === 'admin' ? '全部联系人' : currentUser?.displayName + ' 的联系人'} · 可导出表格
          </p>
        </div>
        <button
          onClick={handleExport}
          disabled={displayed.length === 0}
          className="bg-green-600 hover:bg-green-700 disabled:opacity-40 text-white px-4 py-2 rounded-xl text-sm font-medium shadow-sm"
        >
          📥 导出CSV
        </button>
      </div>

      <div className="mb-4 flex gap-3 flex-wrap">
        <select
          value={campaignFilter}
          onChange={e => setCampaignFilter(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm bg-white"
        >
          <option value="all">全部活动</option>
          {campaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm bg-white"
        >
          <option value="all">全部状态</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <span className="text-sm text-slate-400 self-center ml-2">共 {displayed.length} 条</span>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              {['企业名称','姓名','职位','电话','意向方向','活动','跟进状态','操作'].map(h => (
                <th key={h} className="text-left px-4 py-3 text-slate-600 font-medium whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {displayed.length === 0 ? (
              <tr><td colSpan={8} className="text-center py-12 text-slate-400">暂无联系人数据</td></tr>
            ) : displayed.map(s => (
              <tr key={s.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-800">{s.companyName}</td>
                <td className="px-4 py-3 text-slate-600">{s.contact.name}</td>
                <td className="px-4 py-3 text-slate-600">{s.contact.position}</td>
                <td className="px-4 py-3 text-slate-600 font-mono text-xs">{s.contact.phone}</td>
                <td className="px-4 py-3 text-slate-500 text-xs max-w-48">{getInterest(s.answers['q10'] as string | string[] | undefined)}</td>
                <td className="px-4 py-3 text-slate-400 text-xs whitespace-nowrap">{getCampaignName(s.campaignId)}</td>
                <td className="px-4 py-3">
                  <select
                    value={s.status}
                    onChange={e => handleStatusChange(s.id, e.target.value as Submission['status'])}
                    className={'text-xs rounded-lg px-2 py-1 border font-medium cursor-pointer ' + STATUS_COLORS[s.status]}
                  >
                    {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3">
                  <a href={'tel:' + s.contact.phone} className="text-blue-500 hover:text-blue-700 text-xs">📞 拨打</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
