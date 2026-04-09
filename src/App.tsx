import { useEffect, useState } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Landing from './pages/Landing';
import FillForm from './pages/FillForm';
import AdminLayout from './pages/admin/Layout';
import Dashboard from './pages/admin/Dashboard';
import SurveyManage from './pages/admin/SurveyManage';
import SurveyEdit from './pages/admin/SurveyEdit';
import CampaignManage from './pages/admin/CampaignManage';
import Analysis from './pages/admin/Analysis';
import Contacts from './pages/admin/Contacts';
import Users from './pages/admin/Users';
import Settings from './pages/admin/Settings';
import RequireAuth from './components/RequireAuth';
import { initDatabase } from './store';
import pako from 'pako';

function 兼容旧路由(): boolean {
  const { pathname, hash, origin } = window.location;
  if (pathname.startsWith('/fill/') && !hash.startsWith('#/fill/')) {
    window.location.replace(origin + '/#' + pathname + '?from=qr');
    return true;
  }
  if (!hash && (pathname.startsWith('/login') || pathname.startsWith('/admin'))) {
    window.location.replace(origin + '/#' + pathname + window.location.search);
    return true;
  }
  return false;
}

function compressSurveyData(data: any): string {
  const jsonStr = JSON.stringify(data);
  const compressed = pako.deflate(jsonStr, { to: 'string' });
  return btoa(compressed);
}

export function buildQRUrl(campaignId: string, campaign: any, survey: any): string {
  // 简洁版：只包含活动ID，扫码后从飞书读取数据
  const baseUrl = window.location.origin;
  return `${baseUrl}/#/?c=${campaignId}`;
}

export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (兼容旧路由()) {
      // 
    } else {
      initDatabase().then(() => {
        console.log('系统就绪');
        setReady(true);
      }).catch(err => {
        console.error('初始化失败:', err);
        setReady(true);
      });
    }
  }, []);

  if (!ready) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center text-white">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-slate-400">正在初始化...</p>
        </div>
      </div>
    );
  }

  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/fill/:campaignId" element={<FillForm />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin" element={<RequireAuth><AdminLayout /></RequireAuth>}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="surveys" element={<SurveyManage />} />
          <Route path="surveys/:id" element={<SurveyEdit />} />
          <Route path="campaigns" element={<CampaignManage />} />
          <Route path="analysis" element={<Analysis />} />
          <Route path="contacts" element={<Contacts />} />
          <Route path="users" element={<Users />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
