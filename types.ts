
export enum InterviewType {
  TECHNICAL = 'Technical',
  HR = 'HR'
}

export enum InterviewPreference {
  TRIVIA = 'Base',
  PROJECT = 'Project-based',
  BALANCED = 'Balanced'
}

export type Language = 'en' | 'zh';
export type Theme = 'light' | 'dark' | 'system';

export interface InterviewConfig {
  type: InterviewType;
  preference: InterviewPreference;
  isStressMode: boolean;
  jobDescription: string;
  // Resume data - use resume_id for API calls instead of full text
  resumeId?: string; // Resume ID from jobflux-service, used for interview creation
  resumeText: string; // Formatted resume text for display purposes only
  resumeFileName?: string;
  resumeFileType?: string;
  resumeFileData?: string; // Base64 data for visual preview or download
  resumeFileId?: string; // File ID from jobflux-service for resume parsing
  resumePdfData?: string; // Legacy field, kept for compatibility if needed, but preferred to use resumeFileData
}

export interface EvaluationMetrics {
  technicalDepth: number;
  logicalReasoning: number;
  communication: number;
  practicalExperience: number;
  professionalism: number;
  // Detail scores for sub-dimensions
  details: Record<string, number>;
}

export interface InterviewResult {
  id: string;
  date: string;
  config: InterviewConfig;
  metrics: EvaluationMetrics;
  overallFeedback: string;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  history: ChatMessage[];
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface User {
  username: string;
  email: string;
  avatar?: string;
  is_admin?: boolean;
}
