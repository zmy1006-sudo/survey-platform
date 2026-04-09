import type { Survey, Campaign, Submission, Question } from '../types';

// ==================== 用户相关 ====================
export type UserRole = 'admin' | 'user';
export interface User { username: string; password: string; displayName: string; role: UserRole; campaignIds?: string[]; }

export { Survey, Campaign, Submission, Question };

export const DEFAULT_USERS: User[] = [
  { username: 'admin', password: 'energy2026', displayName: '总管理员', role: 'admin', campaignIds: [] },
  { username: 'oper01', password: 'Wx7kQ2nZ', displayName: '管理员A', role: 'user', campaignIds: [] },
  { username: 'oper02', password: 'Rm9pTv4j', displayName: '管理员B', role: 'user', campaignIds: [] },
];

const USERS_KEY = 'es_users';

export function getUsers(): User[] {
  const raw = localStorage.getItem(USERS_KEY);
  if (!raw) { localStorage.setItem(USERS_KEY, JSON.stringify(DEFAULT_USERS)); return DEFAULT_USERS; }
  return JSON.parse(raw);
}
export function validateLogin(username: string, password: string): User | null {
  return getUsers().find(u => u.username === username && u.password === password) || null;
}
export function updateUser(updated: User): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(getUsers().map(u => u.username === updated.username ? updated : u)));
}

// ==================== 本地数据库 ====================
const DB_KEY = 'es_db';
let _surveys: Survey[] = [];
let _campaigns: Campaign[] = [];
let _submissions: Submission[] = [];
let _inited = false;

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      _surveys = data.surveys || [];
      _campaigns = data.campaigns || [];
      _submissions = data.submissions || [];
    }
  } catch (e) { console.log('加载数据失败', e); }
}

function saveToStorage() {
  const data = { surveys: _surveys, campaigns: _campaigns, submissions: _submissions };
  localStorage.setItem(DB_KEY, JSON.stringify(data));
}

function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

// ==================== API ====================
export function getSurveys() { return _surveys; }
export function getSurvey(id: string) { return _surveys.find(s => s.id === id); }

export function getCampaigns() { return _campaigns; }
export function getCampaign(id: string) { return _campaigns.find(c => c.id === id); }

export function getSubmissions() { return _submissions; }
export function getSubmissionsByCampaign(campaignId: string) { return _submissions.filter(s => s.campaignId === campaignId); }
export function getAllContacts() { return _submissions; }

export function saveSurvey(survey: Survey) {
  _surveys = _surveys.filter(s => s.id !== survey.id);
  _surveys.push(survey);
  saveToStorage();
}
export function deleteSurvey(id: string) { _surveys = _surveys.filter(s => s.id !== id); saveToStorage(); }

export function saveCampaign(campaign: Campaign) {
  _campaigns = _campaigns.filter(c => c.id !== campaign.id);
  _campaigns.push(campaign);
  saveToStorage();
}
export function deleteCampaign(id: string) { _campaigns = _campaigns.filter(c => c.id !== id); saveToStorage(); }

export function addSubmission(submission: Omit<Submission, 'id' | 'submittedAt'>) {
  const full: Submission = { ...submission, id: genId(), submittedAt: Date.now() };
  _submissions.unshift(full);
  saveToStorage();
  return full;
}
export function updateSubmissionStatus(id: string, status: Submission['status']) {
  const sub = _submissions.find(s => s.id === id);
  if (sub) { sub.status = status; saveToStorage(); }
}
export function deleteSubmission(id: string) { _submissions = _submissions.filter(s => s.id !== id); saveToStorage(); }

export const STATUS_LABELS: Record<Submission['status'], string> = { new: '新待联系', contacted: '已联系', interested: '有意向', signed: '已签约' };

export function getAccessibleCampaigns(user: User) {
  if (user.role === 'admin') return _campaigns;
  return _campaigns.filter(c => !user.campaignIds || user.campaignIds.length === 0 || user.campaignIds.includes(c.id));
}
export function getAccessibleSubmissions(user: User) {
  if (user.role === 'admin') return _submissions;
  const ids = getAccessibleCampaigns(user).map(c => c.id);
  return _submissions.filter(s => ids.includes(s.campaignId));
}

// ==================== 模板 ====================
export interface SurveyTemplate { id: string; name: string; industry: string; description: string; questions: Question[]; }

export const BUILTIN_TEMPLATES: SurveyTemplate[] = [
  { id: 'tpl_energy', name: '工业企业能源现状调研', industry: '🏭 能源行业', description: '适用于工业园区、工业企业能源使用情况调查',
    questions: [
      { id: 'q1', type: 'text', required: true, text: '企业名称', order: 1 },
      { id: 'q2', type: 'single', required: true, text: '贵企业所属行业类型？', options: ['制造业', '化工业', '电子信息', '纺织印染', '金属加工', '其他'], order: 2 },
      { id: 'q3', type: 'single', required: true, text: '贵企业年用电量规模？', options: ['100万kWh以下', '100-500万kWh', '500-2000万kWh', '2000万kWh以上'], order: 3 },
      { id: 'q4', type: 'multiple', required: true, text: '目前使用的能源类型？（可多选）', options: ['市电/电网电力', '天然气', '煤炭', '柴油', '光伏发电', '其他'], order: 4 },
      { id: 'q5', type: 'single', required: true, text: '是否有节能改造计划？', options: ['已有明确计划', '正在评估中', '暂无计划'], order: 5 },
      { id: 'q6', type: 'single', required: true, text: '光伏发电安装情况？', options: ['已安装（年发电量约：___）', '正在建设', '有计划', '无计划'], order: 6 },
      { id: 'q7', type: 'single', required: true, text: '储能系统安装情况？', options: ['已安装（容量约：___）', '正在建设', '有计划', '无计划'], order: 7 },
      { id: 'q8', type: 'single', required: true, text: '是否有碳排放核算需求？', options: ['已开展碳核算', '有核算需求', '了解中', '暂不需要'], order: 8 },
      { id: 'q9', type: 'single', required: true, text: '是否有绿电采购（购买绿证）意愿？', options: ['已有采购', '正在评估', '有意向', '暂不需要'], order: 9 },
      { id: 'q10', type: 'multiple', required: true, text: '最关注的能源服务类型？（可多选）', options: ['光伏建设投资', '储能系统', '节能改造', '碳管理咨询', '电力交易', '智慧能源管理系统'], order: 10 },
      { id: 'q11', type: 'single', required: true, text: '预计调研实施时间？', options: ['近1个月内', '1-3个月', '3-6个月', '暂无计划'], order: 11 },
    ]
  },
];

// 初始化
export async function initDatabase(): Promise<void> {
  if (_inited) return;
  loadFromStorage();
  if (_surveys.length === 0) {
    const tpl = BUILTIN_TEMPLATES[0];
    const s: Survey = { id: genId(), name: tpl.name, questions: tpl.questions, createdAt: Date.now() };
    _surveys.push(s);
    saveToStorage();
  }
  _inited = true;
  console.log('系统就绪，数据存储在本地');
}

export async function exportData() {
  const data = { version: '1.0', exportedAt: Date.now(), surveys: _surveys, campaigns: _campaigns, submissions: _submissions };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `飞鸽调研.json`; a.click();
}

export async function importData(file: File): Promise<{ success: boolean; message: string }> {
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    for (const s of data.surveys || []) saveSurvey(s);
    for (const c of data.campaigns || []) saveCampaign(c);
    return { success: true, message: '导入成功' };
  } catch (e) { return { success: false, message: '导入失败' }; }
}