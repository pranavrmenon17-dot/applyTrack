import { ApplicationStage, Priority, WorkMode } from './types';

export interface StageConfig {
  id: ApplicationStage;
  label: string;
  shortLabel: string;
  description: string;
  accentColor: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  dotColor: string;
}

export const STAGES: StageConfig[] = [
  {
    id: 'saved',
    label: 'Saved / Wishlist',
    shortLabel: 'Saved',
    description: 'Roles bookmarked to tailor and apply soon',
    accentColor: '#64748b',
    bgClass: 'badge-saved',
    textClass: 'text-saved',
    borderClass: 'border-saved',
    dotColor: '#64748b',
  },
  {
    id: 'applied',
    label: 'Applied',
    shortLabel: 'Applied',
    description: 'Application submitted, awaiting response',
    accentColor: '#2563eb',
    bgClass: 'badge-applied',
    textClass: 'text-applied',
    borderClass: 'border-applied',
    dotColor: '#2563eb',
  },
  {
    id: 'assessment',
    label: 'Online Assessment',
    shortLabel: 'Assessment',
    description: 'Coding challenge, take-home, or OA pending',
    accentColor: '#d97706',
    bgClass: 'badge-assessment',
    textClass: 'text-assessment',
    borderClass: 'border-assessment',
    dotColor: '#d97706',
  },
  {
    id: 'interview',
    label: 'Interviewing',
    shortLabel: 'Interview',
    description: 'Phone screen, technical, or final loop',
    accentColor: '#7c3aed',
    bgClass: 'badge-interview',
    textClass: 'text-interview',
    borderClass: 'border-interview',
    dotColor: '#7c3aed',
  },
  {
    id: 'offer',
    label: 'Offer',
    shortLabel: 'Offer',
    description: 'Offer extended — review & negotiate',
    accentColor: '#059669',
    bgClass: 'badge-offer',
    textClass: 'text-offer',
    borderClass: 'border-offer',
    dotColor: '#059669',
  },
  {
    id: 'rejected',
    label: 'Archived / Declined',
    shortLabel: 'Archived',
    description: 'Closed, rejected, or withdrawn',
    accentColor: '#dc2626',
    bgClass: 'badge-rejected',
    textClass: 'text-rejected',
    borderClass: 'border-rejected',
    dotColor: '#dc2626',
  },
];

export const STAGE_MAP: Record<ApplicationStage, StageConfig> = STAGES.reduce(
  (acc, stage) => {
    acc[stage.id] = stage;
    return acc;
  },
  {} as Record<ApplicationStage, StageConfig>
);

export const WORK_MODES: WorkMode[] = ['Remote', 'Hybrid', 'On-site'];
export const PRIORITIES: Priority[] = ['High', 'Medium', 'Low'];
export const SEASONS = ['Summer 2027', 'Spring 2027', 'Fall 2027', 'Winter 2027'];
export const SOURCES = [
  'Company Site',
  'Referral',
  'LinkedIn',
  'University Portal',
  'Career Fair',
  'Cold Email',
  'Simplify / Job Board',
];

export const COMPANY_COLORS = [
  '#2563eb',
  '#7c3aed',
  '#059669',
  '#d97706',
  '#dc2626',
  '#0891b2',
  '#4f46e5',
  '#be185d',
  '#0f766e',
  '#ea580c',
];

export const DEFAULT_CHECKLIST = [
  'Tailor resume bullets to job description',
  'Verify referral or alumni connection',
  'Submit application & save confirmation',
  'Research product, stack, and recent engineering blog posts',
  'Prepare 3 STAR behavioral stories',
];
