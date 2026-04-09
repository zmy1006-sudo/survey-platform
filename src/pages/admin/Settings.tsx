import { useState } from 'react';
import { exportData, importData } from '../../lib/database';

export default function Settings() {
  const [importStatus, setImportStatus] = useState('');

  const handleExport = () => {
    exportData();
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportStatus('导入中...');
    const result = await importData(file);
    setImportStatus(result.message);

    if (result.success) {
      // 刷新页面以加载新数据
      setTimeout(() => window.location.reload(), 1500);
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-800">⚙️ 系统设置</h1>
          <p className="text-sm text-slate-500 mt-1">数据备份与恢复</p>
        </div>
      </div>

      <div className="space-y-6">
        {/* 数据导出 */}
        <div className="bg-white rounded-xl p-5 shadow-sm border">
          <h3 className="font-semibold text-slate-800 mb-3">📤 导出数据</h3>
          <p className="text-sm text-slate-500 mb-4">将所有问卷、活动、提交记录导出为 JSON 文件，可在其他设备导入</p>
          <button
            onClick={handleExport}
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-medium transition-colors">
            ⬇ 下载数据文件
          </button>
        </div>

        {/* 数据导入 */}
        <div className="bg-white rounded-xl p-5 shadow-sm border">
          <h3 className="font-semibold text-slate-800 mb-3">📥 导入数据</h3>
          <p className="text-sm text-slate-500 mb-4">从之前导出的 JSON 文件恢复数据（将合并到现有数据）</p>
          <label className="bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer inline-block">
            📂 选择文件导入
            <input
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
            />
          </label>
          {importStatus && (
            <span className={`ml-4 text-sm ${importStatus.includes('成功') ? 'text-green-600' : 'text-red-600'}`}>
              {importStatus}
            </span>
          )}
        </div>

        {/* 数据说明 */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <h4 className="font-medium text-amber-800 mb-2">💡 使用说明</h4>
          <ul className="text-sm text-amber-700 space-y-1">
            <li>• 在电脑A创建活动 → 导出数据 → 复制JSON文件</li>
            <li>• 电脑B打开系统 → 导入数据 → 继续管理</li>
            <li>• 建议每次重要操作后导出备份</li>
            <li>• 数据存储在浏览器本地，清除浏览器数据会导致丢失</li>
          </ul>
        </div>
      </div>
    </div>
  );
}