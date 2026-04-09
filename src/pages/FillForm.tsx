import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { addSubmission, getCampaign, getSurvey } from '../store';

function hasPlaceholder(opt: string) { return opt.includes('___'); }
function buildFullAnswer(opt: string, text: string) { if (!hasPlaceholder(opt)) return opt; return opt.replace('___', text || '未填写'); }

export default function FillForm() {
  const { campaignId } = useParams<{ campaignId: string }>();
  const [campaign, setCampaign] = useState<any>(null);
  const [survey, setSurvey] = useState<any>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<any>({});
  const [dynamicInputs, setDynamicInputs] = useState<any>({});
  const [contact, setContact] = useState({ name: '', position: '', phone: '' });
  const [errors, setErrors] = useState<any>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (campaignId) {
      const camp = getCampaign(campaignId);
      if (camp) {
        setCampaign(camp);
        const surv = getSurvey(camp.surveyId);
        if (surv) setSurvey(surv);
      }
    }
  }, [campaignId]);

  if (!campaign || !survey) {
    return <div className="min-h-screen bg-slate-100 flex items-center justify-center"><p>活动或问卷不存在</p></div>;
  }

  const questions = survey.questions || [];
  const totalSteps = questions.length + 1;

  function validateCurrentStep() {
    const newErrors: any = {};
    if (currentStep < questions.length) {
      const q = questions[currentStep];
      if (q.required) {
        const ans = answers[q.id];
        if (!ans || (Array.isArray(ans) && ans.length === 0)) newErrors[q.id] = '请完成此题';
      }
      if ((q.type === 'single' || q.type === 'multiple') && q.options) {
        q.options.forEach((opt: string) => {
          if (hasPlaceholder(opt) && answers[q.id] === opt) {
            const val = dynamicInputs[q.id]?.[opt];
            if (!val || !val.trim()) newErrors[q.id] = '请填写具体数值';
          }
        });
      }
    } else {
      if (!contact.name.trim()) newErrors['name'] = '请填写姓名';
      if (!contact.position.trim()) newErrors['position'] = '请填写职位';
      if (!contact.phone.trim()) newErrors['phone'] = '请填写电话';
      else if (!/^1\d{10}$/.test(contact.phone.trim())) newErrors['phone'] = '请输入正确的11位手机号';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleNext() {
    if (!validateCurrentStep()) return;
    setCurrentStep(s => s + 1);
  }
  function handlePrev() { if (currentStep > 0) setCurrentStep(s => s - 1); }
  
  function handleSubmit() {
    if (!validateCurrentStep()) return;
    const companyName = answers[questions[0]?.id] || '';
    const finalAnswers: any = { ...answers };
    Object.entries(dynamicInputs).forEach(([qId, inputMap]: [string, any]) => {
      const cur = finalAnswers[qId];
      if (Array.isArray(cur)) {
        finalAnswers[qId] = cur.map((v: string) => hasPlaceholder(v) && inputMap[v] ? buildFullAnswer(v, inputMap[v]) : v);
      } else if (cur && hasPlaceholder(String(cur)) && inputMap[String(cur)]) {
        finalAnswers[qId] = buildFullAnswer(String(cur), inputMap[String(cur)]);
      }
    });

    addSubmission({
      campaignId: campaign.id,
      surveyId: survey.id,
      answers: finalAnswers,
      contact,
      companyName: companyName || contact.name,
      status: 'new'
    });
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-green-900 via-green-800 to-slate-900 flex flex-col items-center justify-center px-6">
        <div className="text-7xl mb-6">✅</div>
        <h2 className="text-2xl font-bold text-white mb-2">提交成功！</h2>
        <p className="text-green-200 text-center mb-8">感谢您的参与<br />我们的工作人员将尽快与您联系</p>
        <a href="/" className="bg-white/10 border border-white/20 text-white px-6 py-3 rounded-xl text-sm">返回首页</a>
      </div>
    );
  }

  const currentQ = currentStep < questions.length ? questions[currentStep] : null;
  const isContactStep = currentStep === questions.length;
  const progress = (currentStep / totalSteps) * 100;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <div className="bg-gradient-to-r from-blue-800 to-blue-600 text-white px-4 py-4 sticky top-0 z-10 shadow-md">
        <div className="max-w-md mx-auto">
          <div className="flex items-center justify-between mb-2">
            <button onClick={handlePrev} disabled={currentStep === 0} className={`text-sm ${currentStep === 0 ? 'opacity-30' : 'text-white/80'}`}>← 返回</button>
            <span className="text-xs text-blue-200">{isContactStep ? 'Q' + (currentStep + 1) + ' 接口人信息' : `第 ${currentStep + 1} / ${totalSteps} 题`}</span>
          </div>
          <div className="w-full bg-blue-400/30 rounded-full h-1.5"><div className="bg-white h-1.5 rounded-full" style={{ width: `${progress}%` }} /></div>
          <h1 className="text-sm font-medium text-white/90 mt-2">{campaign.name}</h1>
        </div>
      </div>

      <div className="flex-1 px-4 py-6 max-w-md mx-auto w-full">
        {currentQ ? (
          <div className="bg-white rounded-2xl p-6 shadow-sm border">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-600">Q{currentStep + 1}</span>
              {currentQ.required && <span className="text-red-500 text-xs">* 必填</span>}
            </div>
            <h3 className="text-base font-medium text-slate-800 mb-4">{currentQ.text}</h3>
            
            {(currentQ.type === 'single' || currentQ.type === 'multiple') && (
              <div className="space-y-2">
                {(currentQ.options || []).map((opt: string, idx: number) => {
                  const isSelected = currentQ.type === 'single' ? answers[currentQ.id] === opt : (answers[currentQ.id] || []).includes(opt);
                  return (
                    <div key={idx}>
                      <label className={`flex items-center gap-3 p-3 rounded-xl border ${isSelected ? 'border-blue-500 bg-blue-50' : 'border-slate-200'}`}>
                        <input type={currentQ.type === 'single' ? 'radio' : 'checkbox'} name={currentQ.id} checked={isSelected}
                          onChange={() => {
                            if (currentQ.type === 'single') setAnswers({ ...answers, [currentQ.id]: opt });
                            else { const curr = answers[currentQ.id] || []; setAnswers({ ...answers, [currentQ.id]: curr.includes(opt) ? curr.filter((v: string) => v !== opt) : [...curr, opt] }); }
                          }}
                          className="w-5 h-5 text-blue-600" />
                        <span className="text-sm text-slate-700">{opt.replace('___', '')}</span>
                      </label>
                      {hasPlaceholder(opt) && isSelected && (
                        <input type="text" placeholder="请填写具体数值" value={dynamicInputs[currentQ.id]?.[opt] || ''}
                          onChange={(e) => setDynamicInputs((prev: any) => ({ ...prev, [currentQ.id]: { ...(prev[currentQ.id] || {}), [opt]: e.target.value } }))}
                          className="mt-2 w-full border rounded-lg px-3 py-2 text-sm" />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            {currentQ.type === 'text' && <input type="text" value={answers[currentQ.id] || ''} onChange={(e) => setAnswers({ ...answers, [currentQ.id]: e.target.value })} className="w-full border rounded-xl px-4 py-3 text-base" placeholder="请输入答案" />}
            {errors[currentQ.id] && <p className="text-red-500 text-xs mt-2">{errors[currentQ.id]}</p>}
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-6 shadow-sm border">
            <div className="flex items-center gap-2 mb-4"><span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-green-600 text-white">Q{currentStep + 1}</span><span className="text-slate-500 text-xs">接口人信息</span></div>
            <div className="space-y-4">
              <div><label className="block text-sm text-slate-600 mb-1">姓名 *</label><input type="text" value={contact.name} onChange={e => setContact({ ...contact, name: e.target.value })} className="w-full border rounded-xl px-4 py-3" placeholder="请输入姓名" />{errors['name'] && <p className="text-red-500 text-xs mt-1">{errors['name']}</p>}</div>
              <div><label className="block text-sm text-slate-600 mb-1">职位 *</label><input type="text" value={contact.position} onChange={e => setContact({ ...contact, position: e.target.value })} className="w-full border rounded-xl px-4 py-3" placeholder="请输入职位" />{errors['position'] && <p className="text-red-500 text-xs mt-1">{errors['position']}</p>}</div>
              <div><label className="block text-sm text-slate-600 mb-1">手机号 *</label><input type="tel" value={contact.phone} onChange={e => setContact({ ...contact, phone: e.target.value })} className="w-full border rounded-xl px-4 py-3" placeholder="请输入手机号" />{errors['phone'] && <p className="text-red-500 text-xs mt-1">{errors['phone']}</p>}</div>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white border-t px-4 py-4">
        <div className="max-w-md mx-auto flex gap-3">
          {currentStep > 0 && <button onClick={handlePrev} className="px-6 py-3 rounded-xl border border-slate-200 text-slate-600 font-medium">上一步</button>}
          <button onClick={isContactStep ? handleSubmit : handleNext} className="flex-1 py-3 rounded-xl bg-blue-600 text-white font-semibold">{isContactStep ? '提交' : '下一题'}</button>
        </div>
      </div>
    </div>
  );
}