import initSqlJs, { Database } from 'sql.js';

// SQL.js 数据库封装（本地优先存储）
let db: Database | null = null;

// 初始化数据库
export async function initDatabase(): Promise<Database> {
  if (db) return db;

  const SQL = await initSqlJs({
    // 可选：指定 wasm 文件路径，默认从 cdn 加载
    // locateFile: (file) => `https://sql.js.org/dist/${file}`
  });

  // 尝试从 localStorage 加载已保存的数据库
  const savedData = localStorage.getItem('es_db');
  if (savedData) {
    try {
      const data = Uint8Array.from(atob(savedData), c => c.charCodeAt(0));
      db = new SQL.Database(data);
    } catch (e) {
      console.error('加载数据库失败，创建新的:', e);
      db = new SQL.Database();
    }
  } else {
    db = new SQL.Database();
  }

  // 创建表
  db.run(`
    CREATE TABLE IF NOT EXISTS surveys (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      questions TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS campaigns (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      survey_id TEXT,
      created_at INTEGER NOT NULL,
      active INTEGER DEFAULT 1,
      qr_data_url TEXT
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY,
      campaign_id TEXT,
      survey_id TEXT,
      answers TEXT NOT NULL,
      contact TEXT NOT NULL,
      company_name TEXT,
      status TEXT DEFAULT 'new',
      submitted_at INTEGER NOT NULL
    );
  `);

  // 初始化默认问卷
  initDefaultSurvey();

  return db;
}

// 保存数据库到 localStorage
function saveDatabase() {
  if (!db) return;
  try {
    const data = db.export();
    const base64 = btoa(String.fromCharCode.apply(null, Array.from(data)));
    localStorage.setItem('es_db', base64);
  } catch (e) {
    console.error('保存数据库失败:', e);
  }
}

// 初始化默认问卷
function initDefaultSurvey() {
  if (!db) return;
  
  const result = db.exec('SELECT COUNT(*) as cnt FROM surveys');
  const count = result[0]?.values[0]?.[0] || 0;
  
  if (count === 0) {
    // 添加默认问卷
    const defaultQuestions = [
      { id: 'q0', text: '企业名称', type: 'text', required: true, order: 1 },
      { id: 'q1', text: '企业所在行业', type: 'single', required: true, options: ['制造业', '化工/石化', '电子/半导体', '纺织/服装', '食品/制药', '造纸/包装', '建材', '物流仓储', '其他'], order: 2 },
      { id: 'q2', text: '企业年营收规模', type: 'single', required: true, options: ['5000万以下', '5000万~2亿', '2亿~10亿', '10亿~50亿', '50亿以上'], order: 3 },
      { id: 'q3', text: '去年年度总用电量', type: 'single', required: true, options: ['100万kWh以下', '100万~500万kWh', '500万~2000万kWh', '2000万~1亿kWh', '1亿kWh以上', '不清楚'], order: 4 },
      { id: 'q4', text: '光伏装机情况', type: 'single', required: true, options: ['已安装（年发电量约：___）', '正在建设', '有计划', '暂无计划'], order: 5 },
      { id: 'q5', text: '储能设备情况', type: 'single', required: true, options: ['已安装（容量约：___）', '正在建设', '有计划', '暂无计划'], order: 6 },
      { id: 'q6', text: '是否购买过绿电或绿证？', type: 'single', required: true, options: ['已购买', '有意愿，正在了解', '了解中', '暂无需求'], order: 7 },
      { id: 'q7', text: '是否有碳排放统计或核算需求？', type: 'single', required: true, options: ['已统计碳排放', '有核算需求', '了解中', '暂无需求'], order: 8 },
      { id: 'q8', text: '是否已有能源管理平台？', type: 'single', required: true, options: ['已接入系统', '正在建设', '有计划', '暂无'], order: 9 },
      { id: 'q9', text: '最感兴趣的能源服务方向', type: 'multiple', required: true, options: ['碳管理（核算/报告）', '绿电/绿证采购', '储能投资建设', '分布式光伏', '节能改造', '能源托管', '需求响应'], order: 10 },
      { id: 'q10', text: '是否有年度能源预算？', type: 'single', required: true, options: ['有（金额约：___万元）', '暂无明确预算', '不方便透露'], order: 11 },
      { id: 'q11', text: '计划什么时候启动相关项目？', type: 'single', required: true, options: ['半年内', '1年内', '2年内', '观望中'], order: 12 },
    ];
    
    const surveyId = 's' + Date.now();
    db.run(
      'INSERT INTO surveys (id, name, questions, created_at) VALUES (?, ?, ?, ?)',
      [surveyId, '工业企业能源现状调研', JSON.stringify(defaultQuestions), Date.now()]
    );
    saveDatabase();
    console.log('已初始化默认问卷');
  }
}

// 问卷操作
export function getSurveys() {
  if (!db) return [];
  try {
    const results = db.exec('SELECT id, name, questions, created_at FROM surveys ORDER BY created_at DESC');
    if (results.length === 0) return [];
    return results[0].values.map((row: any) => ({
      id: row[0],
      name: row[1],
      questions: JSON.parse(row[2]),
      createdAt: row[3]
    }));
  } catch (e) {
    console.error('获取问卷失败:', e);
    return [];
  }
}

export function getSurvey(id: string) {
  if (!db) return null;
  try {
    const stmt = db.prepare('SELECT id, name, questions, created_at FROM surveys WHERE id = ?');
    stmt.bind([id]);
    if (stmt.step()) {
      const row = stmt.get();
      stmt.free();
      return { id: row[0], name: row[1], questions: JSON.parse(row[2]), createdAt: row[3] };
    }
    stmt.free();
  } catch (e) {
    console.error('获取问卷详情失败:', e);
  }
  return null;
}

export function saveSurvey(survey: any) {
  if (!db) return;
  try {
    db.run(
      'INSERT OR REPLACE INTO surveys (id, name, questions, created_at) VALUES (?, ?, ?, ?)',
      [survey.id, survey.name, JSON.stringify(survey.questions), survey.createdAt]
    );
    saveDatabase();
  } catch (e) {
    console.error('保存问卷失败:', e);
  }
}

export function deleteSurvey(id: string) {
  if (!db) return;
  try {
    db.run('DELETE FROM surveys WHERE id = ?', [id]);
    saveDatabase();
  } catch (e) {
    console.error('删除问卷失败:', e);
  }
}

// 活动操作
export function getCampaigns() {
  if (!db) return [];
  try {
    const results = db.exec('SELECT id, name, description, survey_id, created_at, active, qr_data_url FROM campaigns ORDER BY created_at DESC');
    if (results.length === 0) return [];
    return results[0].values.map((row: any) => ({
      id: row[0],
      name: row[1],
      description: row[2],
      surveyId: row[3],
      createdAt: row[4],
      active: row[5] === 1,
      qrDataUrl: row[6]
    }));
  } catch (e) {
    console.error('获取活动失败:', e);
    return [];
  }
}

export function getCampaign(id: string) {
  if (!db) return null;
  try {
    const stmt = db.prepare('SELECT id, name, description, survey_id, created_at, active, qr_data_url FROM campaigns WHERE id = ?');
    stmt.bind([id]);
    if (stmt.step()) {
      const row = stmt.get();
      stmt.free();
      return {
        id: row[0],
        name: row[1],
        description: row[2],
        surveyId: row[3],
        createdAt: row[4],
        active: row[5] === 1,
        qrDataUrl: row[6]
      };
    }
    stmt.free();
  } catch (e) {
    console.error('获取活动详情失败:', e);
  }
  return null;
}

export function saveCampaign(campaign: any) {
  if (!db) return;
  try {
    db.run(
      'INSERT OR REPLACE INTO campaigns (id, name, description, survey_id, created_at, active, qr_data_url) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [campaign.id, campaign.name, campaign.description || '', campaign.surveyId, campaign.createdAt, campaign.active ? 1 : 0, campaign.qrDataUrl || '']
    );
    saveDatabase();
  } catch (e) {
    console.error('保存活动失败:', e);
  }
}

export function deleteCampaign(id: string) {
  if (!db) return;
  try {
    db.run('DELETE FROM campaigns WHERE id = ?', [id]);
    saveDatabase();
  } catch (e) {
    console.error('删除活动失败:', e);
  }
}

// 提交记录操作
export function getSubmissions() {
  if (!db) return [];
  try {
    const results = db.exec('SELECT id, campaign_id, survey_id, answers, contact, company_name, status, submitted_at FROM submissions ORDER BY submitted_at DESC');
    if (results.length === 0) return [];
    return results[0].values.map((row: any) => ({
      id: row[0],
      campaignId: row[1],
      surveyId: row[2],
      answers: JSON.parse(row[3]),
      contact: JSON.parse(row[4]),
      companyName: row[5],
      status: row[6],
      submittedAt: row[7]
    }));
  } catch (e) {
    console.error('获取提交记录失败:', e);
    return [];
  }
}

export function getSubmissionsByCampaign(campaignId: string) {
  if (!db) return [];
  try {
    const results = db.exec(`SELECT id, campaign_id, survey_id, answers, contact, company_name, status, submitted_at FROM submissions WHERE campaign_id = '${campaignId}' ORDER BY submitted_at DESC`);
    if (results.length === 0) return [];
    return results[0].values.map((row: any) => ({
      id: row[0],
      campaignId: row[1],
      surveyId: row[2],
      answers: JSON.parse(row[3]),
      contact: JSON.parse(row[4]),
      companyName: row[5],
      status: row[6],
      submittedAt: row[7]
    }));
  } catch (e) {
    return [];
  }
}

export function addSubmission(submission: any) {
  if (!db) return;
  try {
    db.run(
      'INSERT INTO submissions (id, campaign_id, survey_id, answers, contact, company_name, status, submitted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [submission.id, submission.campaignId, submission.surveyId, JSON.stringify(submission.answers), JSON.stringify(submission.contact), submission.companyName, submission.status, submission.submittedAt]
    );
    saveDatabase();
  } catch (e) {
    console.error('添加提交记录失败:', e);
  }
}

export function updateSubmissionStatus(id: string, status: string) {
  if (!db) return;
  try {
    db.run('UPDATE submissions SET status = ? WHERE id = ?', [status, id]);
    saveDatabase();
  } catch (e) {
    console.error('更新状态失败:', e);
  }
}

// 导出数据
export function exportData() {
  const surveys = getSurveys();
  const campaigns = getCampaigns();
  const submissions = getSubmissions();
  
  const data = {
    version: '1.0',
    exportedAt: Date.now(),
    surveys,
    campaigns,
    submissions
  };
  
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `飞鸽调研_${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// 导入数据
export async function importData(file: File): Promise<{ success: boolean; message: string }> {
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    
    if (!data.surveys || !data.campaigns) {
      return { success: false, message: '数据格式不正确' };
    }

    // 初始化数据库
    await initDatabase();

    // 导入问卷
    for (const survey of data.surveys) {
      saveSurvey(survey);
    }
    
    // 导入活动
    for (const campaign of data.campaigns) {
      saveCampaign(campaign);
    }
    
    // 导入提交记录
    if (data.submissions) {
      for (const submission of data.submissions) {
        addSubmission(submission);
      }
    }

    return { success: true, message: `成功导入 ${data.surveys.length} 个问卷、${data.campaigns.length} 个活动` };
  } catch (e) {
    return { success: false, message: '导入失败: ' + (e as Error).message };
  }
}

export { db };