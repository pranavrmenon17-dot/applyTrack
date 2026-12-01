import {
  ActivityEvent,
  AppState,
  ApplicationStage,
  AuthUser,
  InternshipApplication,
  NotificationItem,
  OutreachTemplate,
  ResumeVersion,
} from '../types';

export interface BackendState {
  applications: InternshipApplication[];
  resumes: ResumeVersion[];
  templates: OutreachTemplate[];
  activities: ActivityEvent[];
}

const TOKEN_KEY = 'applytrack_token_v1';

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage error
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options?.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // Ignore JSON parse failure
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  auth: {
    register: (payload: { name: string; email: string; password: string }) =>
      request<{ token: string; user: AuthUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    login: (payload: { email: string; password: string }) =>
      request<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    me: () => request<{ user: AuthUser }>('/api/auth/me'),
  },

  notifications: {
    list: () =>
      request<{ notifications: NotificationItem[]; unreadCount: number }>(
        '/api/notifications'
      ),
    syncDeadlines: () =>
      request<{
        createdCount: number;
        notifications: NotificationItem[];
        unreadCount: number;
      }>('/api/notifications/sync-deadlines', { method: 'POST' }),
    markRead: (id: string) =>
      request<{ ok: boolean }>(`/api/notifications/${encodeURIComponent(id)}/read`, {
        method: 'PATCH',
      }),
    markAllRead: () =>
      request<{ ok: boolean }>('/api/notifications/read-all', {
        method: 'POST',
      }),
    remove: (id: string) =>
      request<{ ok: boolean }>(`/api/notifications/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),
  },

  fetchState: () => request<BackendState>('/api/state'),

  createApplication: (app: InternshipApplication) =>
    request<{ application: InternshipApplication; activity: ActivityEvent }>(
      '/api/applications',
      {
        method: 'POST',
        body: JSON.stringify(app),
      }
    ),

  updateApplication: (app: InternshipApplication, activityNote?: string) =>
    request<{ application: InternshipApplication; activity: ActivityEvent | null }>(
      `/api/applications/${encodeURIComponent(app.id)}`,
      {
        method: 'PUT',
        body: JSON.stringify({ ...app, activityNote }),
      }
    ),

  moveStage: (id: string, stage: ApplicationStage) =>
    request<{ application: InternshipApplication; activity: ActivityEvent }>(
      `/api/applications/${encodeURIComponent(id)}/stage`,
      {
        method: 'PATCH',
        body: JSON.stringify({ stage }),
      }
    ),

  deleteApplication: (id: string) =>
    request<{ ok: boolean }>(`/api/applications/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  bulkDeleteApplications: (ids: string[]) =>
    request<{ ok: boolean }>('/api/applications/bulk-delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    }),

  createResume: (resume: ResumeVersion) =>
    request<ResumeVersion>('/api/resumes', {
      method: 'POST',
      body: JSON.stringify(resume),
    }),

  deleteResume: (id: string) =>
    request<{ ok: boolean }>(`/api/resumes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  createTemplate: (template: OutreachTemplate) =>
    request<OutreachTemplate>('/api/templates', {
      method: 'POST',
      body: JSON.stringify(template),
    }),

  resetDemo: () =>
    request<BackendState>('/api/workspace/reset-demo', {
      method: 'POST',
    }),

  clearWorkspace: () =>
    request<BackendState>('/api/workspace/clear', {
      method: 'POST',
    }),

  importWorkspace: (data: AppState) =>
    request<BackendState>('/api/workspace/import', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
