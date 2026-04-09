/**
 * 飞书Bitable API 封装
 * 用于存储 surveyPlat 的问卷、活动、提交数据
 */

// ==================== 配置 ====================
const FEISHU_APP_ID = 'cli_a95d9e0521b91bd7';
const FEISHU_APP_SECRET = 'kUZJRgjaiR4BMVXFL5ayCduqWSLBYcJJ';

const APP_TOKEN = 'HdmowxCXxidQU3kNOWXcrqoGnAg';

const TABLE_IDS = {
  surveys: 'tblOKWlADqYEuy0h',
  campaigns: 'tblMHUfg7Ebjvk54',
  submissions: 'tblmcK5pOBIXrXdN'
};

// ==================== API ====================

/**
 * 获取 tenant_access_token
 */
async function getTenantAccessToken(): Promise<string> {
  const response = await fetch('https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      app_id: FEISHU_APP_ID,
      app_secret: FEISHU_APP_SECRET
    })
  });
  
  const data = await response.json();
  if (data.code !== 0) {
    throw new Error(`获取token失败: ${data.msg}`);
  }
  return data.tenant_access_token;
}

/**
 * 调用飞书API的通用方法
 */
async function feishuRequest(method: string, path: string, body?: any): Promise<any> {
  const token = await getTenantAccessToken();
  
  const response = await fetch(`https://open.feishu.cn/open-apis${path}`, {
    method,
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: body ? JSON.stringify(body) : undefined
  });
  
  const data = await response.json();
  if (data.code !== 0) {
    console.error('飞书API错误:', data);
    throw new Error(`飞书API错误: ${data.msg}`);
  }
  return data.data;
}

// ==================== 问卷操作 ====================

export async function getSurveysFromFeishu(): Promise<any[]> {
  if (!APP_TOKEN || !TABLE_IDS.surveys) return [];
  try {
    const data = await feishuRequest('GET', `/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_IDS.surveys}/records`);
    return data.items || [];
  } catch (e) {
    console.error('获取问卷失败:', e);
    return [];
  }
}

export async function getSurveyFromFeishu(id: string): Promise<any> {
  const surveys = await getSurveysFromFeishu();
  return surveys.find(s => s.fields?.id === id);
}

export async function saveSurveyToFeishu(survey: any): Promise<any> {
  const fields = {
    id: survey.id,
    name: survey.name,
    questions: JSON.stringify(survey.questions),
    created_at: survey.createdAt
  };
  
  // 检查是否存在
  const existing = await feishuRequest('GET', `/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_IDS.surveys}/records?filter=id="${survey.id}"`);
  
  if (existing.items && existing.items.length > 0) {
    const recordId = existing.items[0].record_id;
    return await feishuRequest('PATCH', `/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_IDS.surveys}/records/${recordId}`, { fields });
  } else {
    return await feishuRequest('POST', `/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_IDS.surveys}/records`, { fields });
  }
}

export async function deleteSurveyFromFeishu(id: string): Promise<void> {
  const existing = await feishuRequest('GET', `/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_IDS.surveys}/records?filter=id="${id}"`);
  if (existing.items && existing.items.length > 0) {
    const recordId = existing.items[0].record_id;
    await feishuRequest('DELETE', `/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_IDS.surveys}/records/${recordId}`);
  }
}

// ==================== 活动操作 ====================

export async function getCampaignsFromFeishu(): Promise<any[]> {
  if (!APP_TOKEN || !TABLE_IDS.campaigns) return [];
  try {
    const data = await feishuRequest('GET', `/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_IDS.campaigns}/records`);
    return data.items || [];
  } catch (e) {
    console.error('获取活动失败:', e);
    return [];
  }
}

export async function getCampaignFromFeishu(id: string): Promise<any> {
  const campaigns = await getCampaignsFromFeishu();
  return campaigns.find(c => c.fields?.id === id);
}

export async function saveCampaignToFeishu(campaign: any): Promise<any> {
  const fields = {
    id: campaign.id,
    name: campaign.name,
    description: campaign.description || '',
    survey_id: campaign.surveyId,
    created_at: campaign.createdAt,
    active: campaign.active ? 'true' : 'false',
    qr_data_url: campaign.qrDataUrl || ''
  };
  
  const existing = await feishuRequest('GET', `/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_IDS.campaigns}/records?filter=id="${campaign.id}"`);
  
  if (existing.items && existing.items.length > 0) {
    const recordId = existing.items[0].record_id;
    return await feishuRequest('PATCH', `/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_IDS.campaigns}/records/${recordId}`, { fields });
  } else {
    return await feishuRequest('POST', `/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_IDS.campaigns}/records`, { fields });
  }
}

export async function deleteCampaignFromFeishu(id: string): Promise<void> {
  const existing = await feishuRequest('GET', `/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_IDS.campaigns}/records?filter=id="${id}"`);
  if (existing.items && existing.items.length > 0) {
    const recordId = existing.items[0].record_id;
    await feishuRequest('DELETE', `/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_IDS.campaigns}/records/${recordId}`);
  }
}

// ==================== 提交记录操作 ====================

export async function getSubmissionsFromFeishu(): Promise<any[]> {
  if (!APP_TOKEN || !TABLE_IDS.submissions) return [];
  try {
    const data = await feishuRequest('GET', `/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_IDS.submissions}/records`);
    return data.items || [];
  } catch (e) {
    console.error('获取提交记录失败:', e);
    return [];
  }
}

export async function getSubmissionsByCampaignFromFeishu(campaignId: string): Promise<any[]> {
  if (!APP_TOKEN || !TABLE_IDS.submissions) return [];
  try {
    const data = await feishuRequest('GET', `/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_IDS.submissions}/records?filter=campaign_id="${campaignId}"`);
    return data.items || [];
  } catch (e) {
    return [];
  }
}

export async function addSubmissionToFeishu(submission: any): Promise<any> {
  const fields = {
    id: submission.id,
    campaign_id: submission.campaignId,
    survey_id: submission.surveyId,
    answers: JSON.stringify(submission.answers),
    contact: JSON.stringify(submission.contact),
    company_name: submission.companyName,
    status: submission.status,
    submitted_at: submission.submittedAt
  };
  
  return await feishuRequest('POST', `/bitable/v1/apps/${APP_TOKEN}/tables/${TABLE_IDS.submissions}/records`, { fields });
}

// ==================== 导出 ====================

export async function exportDataFromFeishu(): Promise<any> {
  const surveys = await getSurveysFromFeishu();
  const campaigns = await getCampaignsFromFeishu();
  const submissions = await getSubmissionsFromFeishu();
  
  return {
    version: '1.0',
    exportedAt: Date.now(),
    surveys,
    campaigns,
    submissions
  };
}

export function isFeishuConfigured(): boolean {
  return !!(FEISHU_APP_ID && FEISHU_APP_SECRET && APP_TOKEN && TABLE_IDS.surveys);
}