import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getSurveys, deleteSurvey, BUILTIN_TEMPLATES } from '../../store';
import type { Survey, Question } from '../../types';

function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

export default function SurveyManage() {
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const navigate = useNavigate();
  function load() { setSurveys(getSurveys()); }
  useEffect(() => { load(); }, []);

  function useTemplate(tpl: typeof BUILTIN_TEMPLATES[0]) {
    const qs: Question[] = tpl.questions.map(q => ({ ...q, id: genId() } as Question));
    navigate(`/admin/surveys/new?fromTemplate=1&name=${encodeURIComponent(tpl.name)}`, { state: { questions: qs } });
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">📝 问卷管理</h1>
          <p className="text-sm text-slate-500 mt-1">创建、编辑调研问卷题目</p>
        </div>
        <Link to="/admin/surveys/new" className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-medium shadow-sm">
          + 新建问卷
        </Link>
      </div>

      {/* 模板选择区 */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-3">
          <h2 className="font-bold text-slate-700 text-base">📋 从模板创建</h2>
          <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">快速开始</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {BUILTIN_TEMPLATES.map(tpl => (
            <div key={tpl.id} className="bg-white border border-slate-200 rounded-xl p-4 hover:border-blue-400 transition-all group">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <span className="text-xs bg-blue-50 text-blue-600 border border-blue-100 px-2 py-0.5 rounded-full font-medium">{tpl.industry}</span>
                  <h3 className="font-semibold text-slate-800 text-sm mt-2">{tpl.name}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{tpl.description}</p>
                  <p className="text-xs text-slate-400 mt-1">{tpl.questions.length}道题目</p>
                </div>
              </div>
              <button
                onClick={() => useTemplate(tpl)}
                className="w-full mt-3 bg-blue-600 hover:bg-blue-700 text-white text-xs py-2 rounded-lg font-medium transition-colors">
                使用此模板 →
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 我的问卷列表 */}
      <div className="space-y-4">
        {surveys.map(s => (
          <div key={s.id} className="bg-white rounded-xl p-5 shadow-sm border">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-slate-800">{s.name}</h3>
                <p className="text-sm text-slate-400 mt-1">{s.questions.length} 道题目 · {new Date(s.createdAt).toLocaleDateString('zh-CN')} 创建</p>
              </div>
              <div className="flex gap-2">
                <Link to={`/admin/surveys/${s.id}`} className="text-blue-600 hover:text-blue-800 text-sm border border-blue-200 hover:border-blue-400 px-3 py-1.5 rounded-lg">编辑题目</Link>
                <button onClick={() => { if(confirm('确认删除？')) { deleteSurvey(s.id); load(); }}} className="text-red-500 hover:text-red-700 text-sm border border-red-200 hover:border-red-400 px-3 py-1.5 rounded-lg">删除</button>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {s.questions.slice(0, 6).map((q, i) => (
                <span key={q.id} className="bg-slate-100 text-slate-500 text-xs px-2 py-0.5 rounded">Q{i+1}: {q.text.slice(0, 10)}</span>
              ))}
              {s.questions.length > 6 && <span className="text-slate-400 text-xs">+{s.questions.length - 6}题</span>}
            </div>
          </div>
        ))}
        {surveys.length === 0 && (
          <div className="text-center py-16 text-slate-400 bg-white rounded-xl border">
            <div className="text-4xl mb-3">📝</div>
            <p>暂无问卷，请选择上方模板快速创建</p>
          </div>
        )}
      </div>
    </div>
  );
}
