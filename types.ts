export interface FormData {
  url: string;
  businessType: string;
  analysisFocus: string;
  context: string;
  imageData?: string;
  imageMimeType?: string;
}

export interface AnalysisResult {
  singleLineSummary: string;
  websiteOverview: {
    businessType: string;
    analysisFocus: string;
    score: number; // 0-100
  };
  uxUi: {
    score: number; // 0-100
    analysis: string;
    recommendations: string[];
  };
  seo: {
    score: number; // 0-100
    analysis: string;
    checklist: string[];
  };
  performance: {
    score: number; // 0-100
    analysis: string;
    tips: string[];
  };
  content: {
    score: number; // 0-100
    analysis: string;
    rewriteSuggestions: string[];
  };
  cro: {
    score: number; // 0-100
    analysis: string;
    suggestions: string[];
  };
  actionPlan: {
    criticalIssues: string[];
    quickWins: string[];
    longTerm: string[];
    expectedImpact: string;
  };
  aiRecommendations: {
    abTests: string[];
    ctaExamples: string[];
    headlineRewrite: string;
    growthHacks: string[];
  };
}

export interface HistoryEntry {
  id: string;
  timestamp: number;
  formData: FormData;
  result: AnalysisResult;
}

export type AnalysisStatus = 'idle' | 'analyzing' | 'complete' | 'error';