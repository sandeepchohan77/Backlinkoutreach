export type OutreachStatus =
  | 'Pending'
  | 'Analyzing'
  | 'Error'
  | 'Analyzed'
  | 'Approved'
  | 'Rejected'
  | 'Sent';

export interface Prospect {
  id: string; // Unique client-side generated key
  domain: string;
  websiteName: string;
  domainAuthority: number;
  traffic: number | string;
  niche: string;
  relevanceScore: number; // 1-10
  relevanceExplanation: string;
  categories: string[]; // Possible opportunity styles
  selectedCategory: string; // Main chosen outreach option
  priorityScore: number; // 1-100
  contactName: string;
  contactEmail: string;
  contactPageUrl: string;
  notes: string;
  outreachStatus: OutreachStatus;
  emailSubjectOptions: string[];
  selectedSubject: string;
  emailBody: string;
  createdAt: string;
}

export interface AnalysisProgress {
  total: number;
  current: number;
  processingDomain: string;
  isProcessing: boolean;
}
