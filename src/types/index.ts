export interface Question {
  id: string;
  text: string;
  type: 'text' | 'single' | 'multiple';
  options?: string[];
  required: boolean;
  order?: number; // 用户自定义序号，用于排序展示
}

export interface Survey {
  id: string;
  name: string;
  questions: Question[];
  createdAt: number;
}

export interface Campaign {
  id: string;
  name: string;
  description?: string;
  surveyId: string;
  createdAt: number;
  active: boolean;
  qrDataUrl?: string; // 生成的二维码图片数据（base64）
}

export interface Submission {
  id: string;
  campaignId: string;
  surveyId: string;
  answers: Record<string, string | string[]>;
  contact: {
    name: string;
    position: string;
    phone: string;
  };
  submittedAt: number;
  status: 'new' | 'contacted' | 'interested' | 'signed';
  companyName: string;
}
