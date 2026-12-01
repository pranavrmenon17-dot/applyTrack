import { AppState } from '../types';
import { SEED_STATE } from '../data/seedData';

const STORAGE_KEY = 'applytrack_state_v1';

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return SEED_STATE;
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      applications: Array.isArray(parsed.applications)
        ? parsed.applications
        : SEED_STATE.applications,
      resumes: Array.isArray(parsed.resumes) ? parsed.resumes : SEED_STATE.resumes,
      templates: Array.isArray(parsed.templates)
        ? parsed.templates
        : SEED_STATE.templates,
      activities: Array.isArray(parsed.activities)
        ? parsed.activities
        : SEED_STATE.activities,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return SEED_STATE;
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetAppState(): AppState {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return SEED_STATE;
}
