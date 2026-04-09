import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { getSurveys, saveSurvey } from '../../store';
import type { Survey, Question } from '../../types';

const Q_TYPES = [
  { value: 'single', label: '单选题' },
  { value: 'multiple', label: '多选题' },
  { value: 'text', label: '文本输入' },
];

// 为每个问题生成默认序号（1,2,3...）
function getDefaultOrder(idx: number): number {
  return idx + 1;
}

export default function SurveyEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [survey, setSurvey] = useState<Survey>({ id: '', name: '', questions: [], createdAt: Date.now() });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const fromTemplate = params.get('fromTemplate');
    const templateName = params.get('name');

    // 从模板创建：使用 location.state 中的 questions
    if (fromTemplate === '1' && location.state && (location.state as any).questions) {
      const qs: Question[] = (location.state as any).questions;
      setSurvey({ id: 's' + Date.now(), name: decodeURIComponent(templateName || '新建问卷'), questions: qs, createdAt: Date.now() });
      return;
    }

    if (id && id !== 'new') {
      const ex = getSurveys().find(s => s.id === id);
      if (ex) setSurvey(ex);
    } else if (templateName) {
      setSurvey(s => ({ ...s, name: decodeURIComponent(templateName) }));
    }
  }, [id, location]);

  function addQuestion() {
    const newOrder = survey.questions.length + 1;
    setSurvey(s => ({ ...s, questions: [...s.questions, { id: 'q' + Date.now(), text: '', type: 'single', options: [''], required: true, order: newOrder }] }));
  }
  
  // 更新题目序号时，自动检测重复并调整后续序号，同时按序号排序
  function updateQ(idx: number, u: Partial<Question>) {
    if (u.order !== undefined) {
      const newOrder = u.order;
      // 检查是否有其他题目使用了相同序号，如果有则自动调整
      setSurvey(s => {
        const updated = s.questions.map((q, i) => {
          if (i === idx) {
            return { ...q, ...u };
          }
          // 如果其他题目的序号 >= 新序号且不是当前题目，则序号+1
          if (q.order && q.order >= newOrder && idx !== i) {
            return { ...q, order: q.order + 1 };
          }
          return q;
        });
        // 按order排序
        updated.sort((a, b) => (a.order || 0) - (b.order || 0));
        return { ...s, questions: updated };
      });
    } else {
      setSurvey(s => ({ ...s, questions: s.questions.map((q, i) => i === idx ? { ...q, ...u } : q) }));
    }
  }
  function removeQ(idx: number) { setSurvey(s => ({ ...s, questions: s.questions.filter((_, i) => i !== idx) })); }
  function updateOpt(qIdx: number, oIdx: number, val: string) {
    setSurvey(s => ({ ...s, questions: s.questions.map((q, i) => i !== qIdx ? q : { ...q, options: (q.options || []).map((o, j) => j === oIdx ? val : o) }) }));
  }
  function addOpt(qIdx: number) { setSurvey(s => ({ ...s, questions: s.questions.map((q, i) => i !== qIdx ? q : { ...q, options: [...(q.options || []), ''] }) })); }
  function removeOpt(qIdx: number, oIdx: number) {
    setSurvey(s => ({ ...s, questions: s.questions.map((q, i) => i !== qIdx ? q : { ...q, options: (q.options || []).filter((_, j) => j !== oIdx) }) }));
  }

  function handleSave() {
    if (!survey.name.trim()) return alert('请填写问卷名称');
    if (survey.questions.some(q => !q.text.trim())) return alert('请填写所有题目内容');
    const s: Survey = { ...survey, id: survey.id || 's' + Date.now(), createdAt: survey.createdAt || Date.now() };
    saveSurvey(s);
    setSaved(true);
    setTimeout(() => navigate('/admin/surveys'), 1200);
  }

  return (
    <div className="p-6 max-w-3xl">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/admin/surveys')} className="text-slate-400 hover:text-slate-600">← 返回</button>
        <h1 className="text-xl font-bold text-slate-800">{id === 'new' ? '新建问卷' : '编辑问卷'}</h1>
      </div>
      <div className="bg-white rounded-xl p-5 shadow-sm border mb-6">
        <label className="block text-sm font-medium text-slate-700 mb-2">问卷名称</label>
        <input value={survey.name} onChange={e => setSurvey(s => ({ ...s, name: e.target.value }))} placeholder="如：工业企业能源现状调研"
          className="w-full border border-slate-200 rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500" />
      </div>
      <div className="space-y-4 mb-6">
        {survey.questions.map((q, qIdx) => (
          <div key={q.id} className="bg-white rounded-xl p-4 shadow-sm border">
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  {/* 序号编辑输入框 */}
                  <input
                    type="number"
                    value={q.order || getDefaultOrder(qIdx)}
                    onChange={e => updateQ(qIdx, { order: parseInt(e.target.value) || (qIdx + 1) })}
                    className="w-12 text-center border border-slate-200 rounded-lg px-2 py-1 text-sm font-bold text-blue-600 focus:outline-none focus:border-blue-500"
                    min={1}
                  />
                  <span className="text-sm font-bold text-blue-600 bg-blue-50 rounded-lg px-2 py-0.5">Q{Number.isFinite(q.order) && q.order > 0 ? q.order : qIdx + 1}</span>
                  <input value={q.text} onChange={e => updateQ(qIdx, { text: e.target.value })} placeholder="请输入题目内容"
                    className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
                  <label className="flex items-center gap-1 text-xs text-slate-500 whitespace-nowrap cursor-pointer">
                    <input type="checkbox" checked={q.required} onChange={e => updateQ(qIdx, { required: e.target.checked })} className="accent-blue-600" />必填
                  </label>
                </div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs text-slate-500">题型：</span>
                  {Q_TYPES.map(t => (
                    <button key={t.value} onClick={() => updateQ(qIdx, { type: t.value as Question['type'], options: t.value === 'text' ? undefined : (q.options?.length ? q.options : ['']) })}
                      className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${q.type === t.value ? 'bg-blue-50 border-blue-400 text-blue-600' : 'bg-slate-50 border-slate-200 text-slate-500'}`}>{t.label}</button>
                  ))}
                </div>
                {(q.type === 'single' || q.type === 'multiple') && (
                  <div className="space-y-2">
                    {(q.options || []).map((opt, oIdx) => (
                      <div key={oIdx} className="flex items-center gap-2">
                        <span className="text-slate-300 text-xs w-4">{String.fromCharCode(65 + oIdx)}.</span>
                        <input value={opt} onChange={e => updateOpt(qIdx, oIdx, e.target.value)} placeholder={`选项${String.fromCharCode(65 + oIdx)}`}
                          className="flex-1 border border-slate-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-blue-500" />
                        {(q.options?.length || 0) > 1 && <button onClick={() => removeOpt(qIdx, oIdx)} className="text-red-400 hover:text-red-600 text-xs">✕</button>}
                      </div>
                    ))}
                    <button onClick={() => addOpt(qIdx)} className="text-blue-500 hover:text-blue-700 text-xs flex items-center gap-1 mt-1">+ 添加选项</button>
                  </div>
                )}
              </div>
              <button onClick={() => removeQ(qIdx)} className="text-red-400 hover:text-red-600 mt-1 text-sm">🗑</button>
            </div>
          </div>
        ))}
      </div>
      <button onClick={addQuestion} className="w-full border-2 border-dashed border-blue-300 text-blue-600 hover:border-blue-500 hover:bg-blue-50 rounded-xl py-3 text-sm font-medium mb-6 transition-colors">+ 添加题目</button>
      <div className="flex gap-3">
        <button onClick={handleSave} className={`flex-1 py-3 rounded-xl text-white font-semibold shadow-sm transition-all ${saved ? 'bg-green-500' : 'bg-blue-600 hover:bg-blue-700'}`}>{saved ? '✅ 已保存！' : '💾 保存问卷'}</button>
        <button onClick={() => navigate('/admin/surveys')} className="px-6 py-3 rounded-xl border border-slate-200 text-slate-600 text-sm hover:bg-slate-50">取消</button>
      </div>
    </div>
  );
}
