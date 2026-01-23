export type ModalityType = 'TITLES' | 'QUICK_ANALYSIS';

export enum GenerationStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED'
}

export interface YoutubeTrend {
  title: string;
  url: string;
  channelTitle?: string;
  viewCount?: number;
  publishedAt?: string;
}

export interface ViralTitle {
  text: string;
  type: 'VARIATION' | 'RECONSTRUCTION';
  score: number;
  explanation: string;
  keywords: string[];
  highSearchTerms: string[];
}

export interface TitleAnalysis {
  niche: string;
  subniche: string;
  category: string;
  viralPotential: number;
  keyReasons: string[];
  highSearchTermsDetected: string[];
  titles: ViralTitle[];
  similarTrends: YoutubeTrend[];
}

export interface ImagePrompt {
  id: string;
  text: string;
  status: GenerationStatus;
  createdAt: number;
  type: ModalityType;
  analysis?: TitleAnalysis;
  error?: string;
}
