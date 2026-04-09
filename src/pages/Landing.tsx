import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { getCampaign, getSurvey, getCampaigns } from '../store';

export default function Landing() {
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 检查URL中的活动ID
  const campaignId = searchParams.get('c');

  useEffect(() => {
    if (campaignId) {
      setLoading(true);
      const campaign = getCampaign(campaignId);
      if (!campaign) {
        setError('活动不存在或已失效');
        setLoading(false);
        return;
      }
      // 跳转到问卷填写页
      window.location.hash = `/fill/${campaignId}`;
      window.location.reload();
    }
  }, [campaignId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex flex-col items-center justify-center">
        <div className="text-white text-center">
          <div className="text-5xl mb-4">🕊️</div>
          <p className="text-blue-200">正在加载问卷...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex flex-col items-center justify-center px-6">
        <div className="text-center text-white">
          <div className="text-5xl mb-4">❌</div>
          <p className="text-xl font-bold mb-2">{error}</p>
          <a href="/" className="mt-6 inline-block text-blue-400 underline">返回首页</a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col">
      <header className="bg-white/5 backdrop-blur border-b border-white/10">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-white font-bold text-lg">🕊️ 飞鸽调研管理系统</h1>
            <p className="text-blue-300 text-xs">免费共享 · 通用调研工具</p>
          </div>
          <Link to="/login" className="text-blue-300 hover:text-white text-sm border border-blue-400/30 hover:border-blue-400 px-4 py-2 rounded-xl transition-all">管理后台 →</Link>
        </div>
      </header>
      <section className="bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900">
        <div className="max-w-3xl mx-auto px-6 pt-16 pb-20 text-center">
          <div className="text-6xl mb-6">🕊️</div>
          <h2 className="text-4xl font-bold text-white mb-4">飞鸽调研管理系统</h2>
          <p className="text-blue-300 text-base mb-3">通用型免费调研工具 · 快速创建问卷 · 一键生成二维码 · 自动数据分析</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-10 max-w-2xl mx-auto">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center"><div className="text-2xl font-black text-blue-400 mb-1">{getCampaigns().length}</div><div className="text-xs text-blue-300/70">调研活动</div></div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center"><div className="text-2xl font-black text-blue-400 mb-1">1键</div><div className="text-xs text-blue-300/70">收集答卷</div></div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center"><div className="text-2xl font-black text-blue-400 mb-1">实时</div><div className="text-xs text-blue-300/70">数据汇总</div></div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center"><div className="text-2xl font-black text-blue-400 mb-1">0成本</div><div className="text-xs text-blue-300/70">免费使用</div></div>
          </div>
        </div>
      </section>
      <footer className="border-t border-white/5 text-center py-6 text-blue-400/40 text-xs">🕊️ 飞鸽调研管理系统 · 免费共享 · 您的信息将被严格保密</footer>
    </div>
  );
}