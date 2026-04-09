import { useEffect, useState } from 'react';
import { getSubmissions, getSurveys, getCampaigns } from '../../store';
import { generateWordReport } from '../../utils/wordExport';
import type { Submission, Survey, Question } from '../../types';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'];

function PieChart({ data, title }: { data: { label: string; count: number; color: string }[]; title: string }) {
  const total = data.reduce((s, d) => s + d.count, 0);
  if (total === 0) return <div className="text-center text-slate-400 py-8 text-sm">暂无数据</div>;
  const size = 140, cx = 70, cy = 70, r = 60;
  let current = 0;
  const colored = data.map(d => { current += d.count; return { ...d, end: current }; });
  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border">
      <h4 className="text-sm font-semibold text-slate-700 mb-3">{title}</h4>
      <div className="flex flex-col items-center gap-3">
        <svg width={size} height={size} viewBox="0 0 140 140">
          {colored.map((d, i) => {
            const start = ((d.end - d.count) / total) * 360 - 90;
            const end = (d.end / total) * 360 - 90;
            const x1 = cx + r * Math.cos(start * Math.PI / 180);
            const y1 = cy + r * Math.sin(start * Math.PI / 180);
            const x2 = cx + r * Math.cos(end * Math.PI / 180);
            const y2 = cy + r * Math.sin(end * Math.PI / 180);
            const large = d.count / total > 0.5 ? 1 : 0;
            return <path key={i} d={'M ' + cx + ' ' + cy + ' L ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' A ' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + ' Z'} fill={d.color} />;
          })}
          <circle cx={cx} cy={cy} r={35} fill="white" />
          <text x={cx} y={cy - 5} textAnchor="middle" fontSize="16" fontWeight="bold" fill="#334155">{total}</text>
          <text x={cx} y={cy + 12} textAnchor="middle" fontSize="10" fill="#94a3b8">份</text>
        </svg>
        <div className="w-full space-y-1">
          {data.filter(d => d.count > 0).map((d, i) => (
            <div key={i} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ backgroundColor: d.color }} />
                {d.label.slice(0, 14)}
              </div>
              <span className="text-slate-500">{d.count}人 ({total > 0 ? Math.round(d.count / total * 100) : 0}%)</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Analysis() {
  const [subs, setSubs] = useState<Submission[]>([]);
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [campaignFilter, setCampaignFilter] = useState('all');
  const [campaigns, setCampaigns] = useState<ReturnType<typeof getCampaigns>>([]);

  function load() { setSubs(getSubmissions()); setSurveys(getSurveys()); setCampaigns(getCampaigns()); }
  useEffect(() => { load(); }, []);

  const filtered = campaignFilter === 'all' ? subs : subs.filter(s => s.campaignId === campaignFilter);
  const survey = surveys[0];
  if (!survey) return <div className="p-6 text-slate-500">请先在「问卷管理」创建问卷</div>;

  function countAns(qId: string, opts?: string[]) {
    const answers = filtered.map(s => s.answers[qId]).filter(Boolean);
    if (!opts) return answers.length;
    return opts.map(opt => ({
      label: opt,
      count: answers.filter(a => Array.isArray(a) ? a.includes(opt) : a === opt).length
    }));
  }

  const questions: Question[] = survey.questions;
  const rows: Question[][] = [];
  for (let i = 0; i < questions.length; i += 2) {
    rows.push(questions.slice(i, i + 2));
  }

  const q5set = new Set(['已安装（年发电量约：___）', '正在建设', '有计划']);
  const q6set = new Set(['已安装（容量约：___）', '正在建设', '有计划']);
  const q8set = new Set(['有核算需求', '已统计碳排放']);

  const STATS = [
    { label: '参与企业', value: new Set(filtered.map(s => s.companyName)).size, color: 'text-blue-600' },
    { label: '有光伏意愿', value: filtered.filter(s => q5set.has(s.answers['q5'] as string || '')).length, color: 'text-green-600' },
    { label: '有储能意愿', value: filtered.filter(s => q6set.has(s.answers['q6'] as string || '')).length, color: 'text-purple-600' },
    { label: '有碳管理需求', value: filtered.filter(s => q8set.has(s.answers['q8'] as string || '')).length, color: 'text-orange-600' },
  ];

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">📈 数据分析</h1>
          <p className="text-sm text-slate-500 mt-1">自动分析各题目填写情况</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => generateWordReport(survey, filtered, campaigns)}
            disabled={filtered.length === 0}
            className="bg-green-600 hover:bg-green-700 disabled:opacity-40 text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 shadow-sm"
          >
            📥 导出Word分析报告
          </button>
          <div className="bg-white rounded-xl px-4 py-2 text-center shadow-sm border">
            <div className="text-2xl font-bold text-blue-600">{filtered.length}</div>
            <div className="text-xs text-slate-500">有效样本</div>
          </div>
        </div>
      </div>

      <div className="mb-4 flex gap-2 flex-wrap">
        <button onClick={() => setCampaignFilter('all')}
          className={'px-3 py-1.5 rounded-lg text-sm border ' + (campaignFilter === 'all' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600')}>
          全部
        </button>
        {campaigns.map(c => (
          <button key={c.id} onClick={() => setCampaignFilter(c.id)}
            className={'px-3 py-1.5 rounded-lg text-sm border ' + (campaignFilter === c.id ? 'bg-blue-600 text-white' : 'bg-white text-slate-600')}>
            {c.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        {STATS.map((s, i) => (
          <div key={i} className="bg-white rounded-xl p-4 shadow-sm border text-center">
            <div className={'text-2xl font-bold ' + s.color}>{s.value}</div>
            <div className="text-xs text-slate-500 mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {rows.map((pair, ri) => (
        <div key={ri} className="grid grid-cols-2 gap-4 mb-4">
          {pair.map(q => {
            const idx = questions.indexOf(q);
            const counts = q.type === 'text' ? [] : countAns(q.id, q.options) as { label: string; count: number }[];
            const chartData = Array.isArray(counts)
              ? counts.map((c, i) => ({ label: c.label, count: c.count, color: COLORS[i % COLORS.length] }))
              : [];
            const chartTitle = 'Q' + (idx + 1) + '：' + q.text;
            return (
              <PieChart
                key={q.id}
                title={chartTitle}
                data={chartData.length ? chartData : [{ label: '已填写', count: filtered.length, color: '#3B82F6' }]}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
