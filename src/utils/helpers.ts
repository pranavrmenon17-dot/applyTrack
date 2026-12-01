import { InternshipApplication } from '../types';
import { COMPANY_COLORS } from '../constants';

export function uid(prefix = 'id'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36)}`;
}

export function getCompanyInitials(company: string): string {
  const words = company.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export function pickCompanyColor(company: string): string {
  let hash = 0;
  for (let i = 0; i < company.length; i++) {
    hash = company.charCodeAt(i) + ((hash << 5) - hash);
  }
  return COMPANY_COLORS[Math.abs(hash) % COMPANY_COLORS.length];
}

export function formatShortDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const clean = dateStr.split('T')[0];
  const [y, m, d] = clean.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatDateTime(dateStr?: string): string {
  if (!dateStr) return '—';
  if (!dateStr.includes('T')) return formatShortDate(dateStr);
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function daysUntil(dateStr?: string): number | null {
  if (!dateStr) return null;
  const clean = dateStr.split('T')[0];
  const [y, m, d] = clean.split('-').map(Number);
  if (!y || !m || !d) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(y, m - 1, d);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatRelativeDay(days: number | null): string {
  if (days === null) return '';
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days}d`;
}

export function exportApplicationsToCSV(apps: InternshipApplication[]): string {
  const headers = [
    'Company',
    'Role',
    'Stage',
    'Season',
    'Location',
    'Work Mode',
    'Compensation',
    'Priority',
    'Source',
    'Applied Date',
    'Deadline',
    'Next Action',
    'Next Action Date',
    'Job URL',
    'Tags',
  ];

  const escape = (val: string | undefined) => {
    const s = (val ?? '').replace(/"/g, '""');
    return `"${s}"`;
  };

  const rows = apps.map((a) => [
    escape(a.company),
    escape(a.role),
    escape(a.stage),
    escape(a.season),
    escape(a.location),
    escape(a.workMode),
    escape(a.compensation),
    escape(a.priority),
    escape(a.source),
    escape(a.appliedDate),
    escape(a.deadline),
    escape(a.nextAction),
    escape(a.nextActionDate),
    escape(a.jobUrl),
    escape(a.tags.join('; ')),
  ]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
