import { createClient } from '@supabase/supabase-js';

// Supabase 配置 - 请替换为你的实际配置
// 1. 创建项目: https://supabase.com
// 2. 获取 URL 和 anon key: Settings -> API
const supabaseUrl = 'https://your-project.supabase.co';
const supabaseAnonKey = 'your-anon-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// 数据库表结构说明：
// 1. surveys: 问卷表
// 2. campaigns: 活动表  
// 3. submissions: 提交记录表

// 表结构 SQL（在 Supabase SQL Editor 中执行）：
/*
-- 问卷表
create table surveys (
  id text primary key,
  name text not null,
  questions jsonb not null,
  created_at bigint not null
);

-- 活动表
create table campaigns (
  id text primary key,
  name text not null,
  description text,
  survey_id text references surveys(id),
  created_at bigint not null,
  active boolean default true,
  qr_data_url text
);

-- 提交记录表
create table submissions (
  id text primary key,
  campaign_id text references campaigns(id),
  survey_id text references surveys(id),
  answers jsonb not null,
  contact jsonb not null,
  company_name text,
  status text default 'new',
  submitted_at bigint not null
);

-- 启用 RLS（可选）
alter table surveys enable row level security;
alter table campaigns enable row level security;
alter table submissions enable row level security;
*/

// ==================== API 函数 ====================

// 问卷操作
export async function getSurveysFromDb() {
  const { data, error } = await supabase.from('surveys').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function getSurveyFromDb(id: string) {
  const { data, error } = await supabase.from('surveys').select('*').eq('id', id).single();
  if (error) throw error;
  return data;
}

export async function saveSurveyToDb(survey: any) {
  const { data, error } = await supabase.from('surveys').upsert({
    id: survey.id,
    name: survey.name,
    questions: survey.questions,
    created_at: survey.createdAt
  }, { onConflict: 'id' });
  if (error) throw error;
  return data;
}

export async function deleteSurveyFromDb(id: string) {
  const { error } = await supabase.from('surveys').delete().eq('id', id);
  if (error) throw error;
}

// 活动操作
export async function getCampaignsFromDb() {
  const { data, error } = await supabase.from('campaigns').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function getCampaignFromDb(id: string) {
  const { data, error } = await supabase.from('campaigns').select('*').eq('id', id).single();
  if (error) throw error;
  return data;
}

export async function saveCampaignToDb(campaign: any) {
  const { data, error } = await supabase.from('campaigns').upsert({
    id: campaign.id,
    name: campaign.name,
    description: campaign.description,
    survey_id: campaign.surveyId,
    created_at: campaign.createdAt,
    active: campaign.active,
    qr_data_url: campaign.qrDataUrl
  }, { onConflict: 'id' });
  if (error) throw error;
  return data;
}

export async function deleteCampaignFromDb(id: string) {
  const { error } = await supabase.from('campaigns').delete().eq('id', id);
  if (error) throw error;
}

// 提交记录操作
export async function getSubmissionsFromDb() {
  const { data, error } = await supabase.from('submissions').select('*').order('submitted_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function getSubmissionsByCampaignFromDb(campaignId: string) {
  const { data, error } = await supabase.from('submissions').select('*').eq('campaign_id', campaignId).order('submitted_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function addSubmissionToDb(submission: any) {
  const { data, error } = await supabase.from('submissions').insert({
    id: submission.id,
    campaign_id: submission.campaignId,
    survey_id: submission.surveyId,
    answers: submission.answers,
    contact: submission.contact,
    company_name: submission.companyName,
    status: submission.status,
    submitted_at: submission.submittedAt
  });
  if (error) throw error;
  return data;
}

export async function updateSubmissionStatusDb(id: string, status: string) {
  const { error } = await supabase.from('submissions').update({ status }).eq('id', id);
  if (error) throw error;
}