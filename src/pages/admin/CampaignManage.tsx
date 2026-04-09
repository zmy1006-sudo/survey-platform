import { useEffect, useState } from 'react';
import { getCampaigns, getSurveys, saveCampaign, deleteCampaign } from '../../store';
import type { Campaign } from '../../types';
import QRCode from 'qrcode';
import { buildQRUrl } from '../../App';

function generateQRDataUrl(text: string, size: number): Promise<string> {
  return QRCode.toDataURL(text, {
    width: size,
    margin: 2,
    color: { dark: '#1e40af', light: '#ffffff' },
    errorCorrectionLevel: 'H',
  });
}

type QRStage = 'link' | 'testing' | 'qr-ready';

export default function CampaignManage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [surveys, setSurveys] = useState<ReturnType<typeof getSurveys>>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', surveyId: '' });
  // 每个活动的qrStage：组件级局部状态，按campaignId索引
  const [qrStageMap, setQrStageMap] = useState<Record<string, QRStage>>({});
  // 二维码图片缓存
  const [qrMap, setQrMap] = useState<Record<string, { status: 'idle' | 'generating' | 'ready'; url?: string }>>({});

  function load() {
    setCampaigns(getCampaigns());
    setSurveys(getSurveys());
    // 初始化 qrStageMap（只在首次或新增活动时补充）
    // 如果campaign已有qrDataUrl，则自动进入qr-ready阶段
    setQrStageMap(prev => {
      const next: Record<string, QRStage> = {};
      getCampaigns().forEach(c => {
        if (c.qrDataUrl) {
          next[c.id] = 'qr-ready';
        } else {
          next[c.id] = prev[c.id] || 'link';
        }
      });
      return next;
    });
    // 初始化 qrMap，从campaign中读取已保存的qrDataUrl
    setQrMap(prev => {
      const next: typeof prev = {};
      getCampaigns().forEach(c => {
        if (c.qrDataUrl) {
          next[c.id] = { status: 'ready', url: c.qrDataUrl };
        }
      });
      return next;
    });
  }
  useEffect(() => { load(); }, []);

  function handleCreate() {
    if (!form.name.trim()) return alert('请填写活动名称');
    if (!form.surveyId) return alert('请先在「问卷管理」创建问卷');
    const c: Campaign = {
      id: 'c' + Date.now(),
      name: form.name,
      description: form.description,
      surveyId: form.surveyId,
      createdAt: Date.now(),
      active: true,
    };
    saveCampaign(c);
    setForm({ name: '', description: '', surveyId: '' });
    setShowForm(false);
    load();
  }

  function toggleActive(c: Campaign) {
    saveCampaign({ ...c, active: !c.active });
    load();
  }

  // 点击「确认测试OK」→「testing」阶段
  function startTesting(campaignId: string) {
    setQrStageMap(prev => ({ ...prev, [campaignId]: 'testing' }));
  }

  // 点击「我已确认测试OK」→ 生成QR → 保存到campaign → 「qr-ready」
  async function confirmTesting(c: Campaign) {
    const id = c.id;
    const survey = surveys.find(s => s.id === c.surveyId);
    if (!survey) return alert('问卷不存在');
    
    setQrMap(prev => ({ ...prev, [id]: { status: 'generating' } }));
    try {
      const url = buildQRUrl(id, c, survey);
      const dataUrl = await generateQRDataUrl(url, 320);
      // 保存QR数据到campaign中，便于后续持久化展示
      const updatedCampaign = { ...c, qrDataUrl: dataUrl };
      saveCampaign(updatedCampaign);
      setQrMap(prev => ({ ...prev, [id]: { status: 'ready', url: dataUrl } }));
      setQrStageMap(prev => ({ ...prev, [id]: 'qr-ready' }));
      // 刷新campaign列表
      load();
    } catch {
      setQrMap(prev => ({ ...prev, [id]: { status: 'idle' } }));
      alert('二维码生成失败，请重试');
    }
  }

  // 点击「重新测试」→ 回到 link
  function resetTesting(campaignId: string) {
    setQrStageMap(prev => ({ ...prev, [campaignId]: 'link' }));
  }

  function downloadQR(c: Campaign) {
    const entry = qrMap[c.id];
    if (!entry?.url) return;
    const a = document.createElement('a');
    a.href = entry.url;
    a.download = '飞鸽调研_' + c.name.replace(/\s+/g, '_') + '_' + new Date().toLocaleDateString('zh-CN').replace(/\//g, '-') + '.png';
    a.click();
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">📋 活动管理</h1>
          <p className="text-sm text-slate-500 mt-1">创建调研活动 → 测试链接 → 生成二维码 → 发放给受访者</p>
        </div>
        <button onClick={() => setShowForm(s => !s)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-medium shadow-sm">
          {showForm ? '取消新建' : '+ 新建活动'}
        </button>
      </div>

      {/* 新建活动表单 */}
      {showForm && (
        <div className="bg-white rounded-xl p-5 shadow-sm border mb-6">
          <h3 className="font-semibold text-slate-800 mb-4">🔧 创建调研活动</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">活动名称 <span className="text-red-500">*</span></label>
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="如：2026年工业企业能源调研（第一期）"
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">活动说明（可选）</label>
              <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                placeholder="简要说明"
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1">关联问卷 <span className="text-red-500">*</span></label>
              <select value={form.surveyId} onChange={e => setForm(f => ({ ...f, surveyId: e.target.value }))}
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 focus:outline-none focus:border-blue-500 bg-white">
                <option value="">请选择问卷...</option>
                {surveys.map(s => <option key={s.id} value={s.id}>{s.name}（{s.questions.length}题）</option>)}
              </select>
              {surveys.length === 0 && <p className="text-xs text-orange-500 mt-1">⚠️ 请先在「问卷管理」创建问卷</p>}
            </div>
            <button onClick={handleCreate} disabled={!form.name.trim() || !form.surveyId}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white py-2.5 rounded-xl font-medium text-sm">
              创建活动
            </button>
          </div>
        </div>
      )}

      {/* 活动列表 */}
      <div className="space-y-4">
        {campaigns.length === 0 ? (
          <div className="text-center py-16 text-slate-400 bg-white rounded-xl border">
            <div className="text-4xl mb-3">📋</div>
            <p>暂无活动，请点击上方「+ 新建活动」</p>
          </div>
        ) : campaigns.map(c => {
          const survey = surveys.find(s => s.id === c.surveyId);
          const formUrl = survey ? buildQRUrl(c.id, c, survey) : '';
          const stage: QRStage = qrStageMap[c.id] || 'link';
          const qrEntry = qrMap[c.id] || { status: 'idle' as const };

          return (
            <div key={c.id} className="bg-white rounded-xl p-5 shadow-sm border">
              {/* 活动信息头部 */}
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-slate-800 text-base">{c.name}</h3>
                    <span className={'text-xs px-2 py-0.5 rounded-full ' + (c.active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500')}>
                      {c.active ? '● 进行中' : '○ 已结束'}
                    </span>
                  </div>
                  {c.description && <p className="text-sm text-slate-400 mb-2">{c.description}</p>}
                  <p className="text-xs text-slate-400">
                    {survey ? `问卷：${survey.name}（${survey.questions.length}题 + Q13接口人）· ` : '无关联问卷 · '}
                    {new Date(c.createdAt).toLocaleDateString('zh-CN')} 创建
                  </p>
                </div>
                <div className="flex gap-2 ml-4">
                  <button onClick={() => toggleActive(c)}
                    className={'text-xs px-3 py-1.5 rounded-lg border ' + (c.active ? 'border-orange-200 text-orange-600 hover:bg-orange-50' : 'border-green-200 text-green-600 hover:bg-green-50')}>
                    {c.active ? '结束活动' : '重新开启'}
                  </button>
                  <button onClick={() => { if (confirm('确认删除？')) { deleteCampaign(c.id); load(); }}}
                    className="text-red-400 hover:text-red-600 text-xs border border-red-200 px-3 py-1.5 rounded-lg">删除</button>
                </div>
              </div>

              {/* ========== QR区域：3阶段流程 ========== */}
              <div className="mt-4 p-4 bg-slate-50 rounded-xl">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs font-bold text-slate-600">📱 二维码</span>
                  {/* stage indicator pills */}
                  <span className={'text-xs px-2 py-0.5 rounded-full font-medium ' + (stage === 'link' ? 'bg-blue-100 text-blue-600' : stage === 'testing' ? 'bg-amber-100 text-amber-600' : 'bg-green-100 text-green-600')}>
                    {stage === 'link' ? '① 链接就绪' : stage === 'testing' ? '② 浏览器测试中' : '③ 已生成'}
                  </span>
                </div>

                {/* 阶段1：link — 显示问卷链接 + 两个按钮 */}
                {stage === 'link' && (
                  <div>
                    <div className="bg-white border border-blue-100 rounded-xl px-4 py-3 mb-3">
                      <div className="text-xs text-blue-700 font-mono break-all leading-relaxed select-all">{formUrl}</div>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(formUrl);
                        }}
                        className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 px-3 py-1.5 rounded-lg">
                        📋 复制链接
                      </button>
                      <a href={formUrl} target="_blank" rel="noopener noreferrer"
                        className="text-xs bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 px-3 py-1.5 rounded-lg flex items-center gap-1">
                        🔍 浏览器测试
                      </a>
                      <button
                        onClick={() => startTesting(c.id)}
                        className="text-xs bg-blue-600 hover:bg-blue-700 text-white border border-blue-700 px-3 py-1.5 rounded-lg flex items-center gap-1 font-medium">
                        ✅ 确认测试OK
                      </button>
                    </div>
                  </div>
                )}

                {/* 阶段2：testing — 提示文字 + 「我已确认测试OK」按钮 + 右侧占位QR */}
                {stage === 'testing' && (
                  <div className="flex items-start gap-6 flex-wrap">
                    {/* 左侧说明 */}
                    <div className="flex-1 min-w-0">
                      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 mb-3">
                        <p className="text-xs text-amber-700 font-medium mb-1">🔍 请在浏览器完成测试</p>
                        <p className="text-xs text-amber-600 leading-relaxed">
                          点击上方「🔍 浏览器测试」在新窗口打开问卷，确认所有题目显示正常、提交后数据入库后，再点击下方按钮生成二维码。
                        </p>
                      </div>
                      <div className="space-y-2 mb-3">
                        {['确认问卷题目显示无误', '确认手机端显示正常', '确认提交后数据入库'].map(step => (
                          <div key={step} className="flex items-center gap-2 text-xs text-slate-500">
                            <div className="w-4 h-4 rounded-full border border-slate-300 flex-shrink-0" />
                            <span>{step}</span>
                          </div>
                        ))}
                      </div>
                      <button
                        onClick={() => confirmTesting(c)}
                        disabled={qrEntry.status === 'generating'}
                        className="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white px-5 py-2.5 rounded-xl text-sm font-medium transition-colors">
                        ✅ 我已确认测试OK，生成二维码
                      </button>
                    </div>
                    {/* 右侧占位QR图（260×260） */}
                    <div className="flex flex-col items-center gap-2">
                      {qrEntry.status === 'generating' ? (
                        <div className="w-[260px] h-[260px] rounded-xl border-2 border-slate-200 bg-slate-50 flex flex-col items-center justify-center gap-2">
                          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
                          <span className="text-slate-400 text-sm">生成中...</span>
                        </div>
                      ) : (
                        <div className="w-[260px] h-[260px] rounded-xl border-2 border-dashed border-slate-200 bg-slate-100 flex flex-col items-center justify-center gap-2 text-center px-4">
                          <div className="text-4xl">📱</div>
                          <div>
                            <p className="text-slate-500 text-sm font-medium">生成中...</p>
                            <p className="text-slate-400 text-xs mt-1">点击确认后自动生成</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 阶段3：qr-ready — 显示QR大图（300×300）+ 下载 + 重新测试 */}
                {stage === 'qr-ready' && (
                  <div className="flex items-start gap-6 flex-wrap">
                    {/* 白色卡片突出QR */}
                    <div className="flex flex-col items-center gap-3">
                      <div className="bg-white rounded-2xl p-3 shadow-sm border-2 border-slate-100">
                        {qrEntry.status === 'ready' && qrEntry.url ? (
                          <img src={qrEntry.url} alt="问卷二维码" width={300} height={300}
                            className="rounded-xl" />
                        ) : (
                          <div className="w-[300px] h-[300px] rounded-xl bg-slate-100 flex flex-col items-center justify-center gap-2">
                            <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
                            <span className="text-slate-400 text-sm">生成中...</span>
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => downloadQR(c)}
                        disabled={qrEntry.status !== 'ready'}
                        className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-1.5 transition-colors">
                        ⬇ 下载二维码
                      </button>
                    </div>
                    {/* 右侧说明 */}
                    <div className="flex-1 min-w-0 space-y-3">
                      <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3">
                        <p className="text-xs text-green-700 font-medium mb-1">✅ 二维码已生成</p>
                        <p className="text-xs text-green-600 leading-relaxed">
                          可直接下载打印。建议打印后用微信扫码测试1-2份，确认无误后批量发放。
                        </p>
                      </div>
                      <div className="space-y-2">
                        {['✅ 扫码后直连问卷填写页', '✅ 无需登录，扫码即填', '✅ 微信/浏览器均可用'].map(tip => (
                          <div key={tip} className="flex items-center gap-2 text-xs text-slate-600">
                            <span className="text-green-500 flex-shrink-0">✓</span>
                            <span>{tip.replace('✅ ', '')}</span>
                          </div>
                        ))}
                      </div>
                      <button
                        onClick={() => resetTesting(c.id)}
                        className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 px-3 py-1.5 rounded-lg flex items-center gap-1 mt-2">
                        🔄 重新测试
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
