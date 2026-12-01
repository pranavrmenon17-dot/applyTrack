export type ApplicationStage =
  | 'saved'
  | 'applied'
  | 'assessment'
  | 'interview'
  | 'offer'
  | 'rejected';

export type WorkMode = 'Remote' | 'Hybrid' | 'On-site';

export type Priority = 'High' | 'Medium' | 'Low';

export interface InterviewRound {
  id: string;
  title: string;
  date: string; // ISO YYYY-MM-DD or YYYY-MM-DDTHH:mm
  status: 'scheduled' | 'completed' | 'pending' | 'cancelled';
  interviewer?: string;
  notes?: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface ContactPerson {
  id: string;
  name: string;
  role: string;
  email?: string;
  linkedin?: string;
  lastContacted?: string;
}

export interface InternshipApplication {
  id: string;
  company: string;
  companyColor: string;
  role: string;
  stage: ApplicationStage;
  season: string; // e.g. "Summer 2027"
  location: string;
  workMode: WorkMode;
  compensation: string; // e.g. "$58/hr" or "$9,500/mo"
  priority: Priority;
  jobUrl?: string;
  source: string; // e.g. "Referral", "LinkedIn", "Company Site", "Career Fair"
  resumeVersionId?: string;
  appliedDate?: string; // YYYY-MM-DD
  deadline?: string; // YYYY-MM-DD
  nextAction?: string;
  nextActionDate?: string; // YYYY-MM-DD
  tags: string[];
  notes: string;
  rounds: InterviewRound[];
  checklist: ChecklistItem[];
  contacts: ContactPerson[];
  createdAt: string;
  updatedAt: string;
}

export interface ResumeVersion {
  id: string;
  name: string;
  targetFocus: string;
  updatedAt: string;
  highlights: string;
  fileName: string;
}

export interface OutreachTemplate {
  id: string;
  title: string;
  category: 'Cold Outreach' | 'Referral Ask' | 'Thank You' | 'Follow-up';
  subject: string;
  body: string;
}

export interface ActivityEvent {
  id: string;
  applicationId: string;
  company: string;
  message: string;
  timestamp: string;
}

export interface AppState {
  applications: InternshipApplication[];
  resumes: ResumeVersion[];
  templates: OutreachTemplate[];
  activities: ActivityEvent[];
  theme: 'light' | 'dark';
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'info' | 'deadline' | 'interview' | 'stage' | string;
  appId?: string | null;
  read: boolean;
  createdAt: string;
}

export type NavView = 'dashboard' | 'pipeline' | 'applications' | 'calendar' | 'materials' | 'settings';
