import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AppState,
  ApplicationStage,
  AuthUser,
  InternshipApplication,
  NavView,
  NotificationItem,
  OutreachTemplate,
  ResumeVersion,
} from './types';
import { api, getAuthToken, setAuthToken } from './utils/api';
import { DashboardView } from './components/DashboardView';
import { PipelineBoard } from './components/PipelineBoard';
import { ApplicationsTable } from './components/ApplicationsTable';
import { CalendarView } from './components/CalendarView';
import { MaterialsView } from './components/MaterialsView';
import { SettingsView } from './components/SettingsView';
import { ApplicationDrawer } from './components/ApplicationDrawer';
import { AddApplicationModal } from './components/AddApplicationModal';
import { AuthModal } from './components/AuthModal';
import { NotificationBell } from './components/NotificationBell';
import {
  CalendarDays,
  Database,
  FileText,
  Kanban,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Table2,
  User as UserIcon,
} from 'lucide-react';

const THEME_KEY = 'applytrack_theme_v1';

function loadTheme(): 'light' | 'dark' {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export default function App() {
  const [state, setState] = useState<AppState>(() => ({
    applications: [],
    resumes: [],
    templates: [],
    activities: [],
    theme: loadTheme(),
  }));
  const [user, setUser] = useState<AuthUser | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [newModalStage, setNewModalStage] = useState<ApplicationStage | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme);
    try {
      localStorage.setItem(THEME_KEY, state.theme);
    } catch {
      // Ignore storage error
    }
  }, [state.theme]);

  const refreshNotifications = useCallback(async () => {
    if (!getAuthToken()) return;
    try {
      const res = await api.notifications.list();
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch {
      // Ignore notification fetch error
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const data = await api.fetchState();
        if (!active) return;
        setState((prev) => ({
          ...prev,
          applications: data.applications,
          resumes: data.resumes,
          templates: data.templates,
          activities: data.activities,
        }));
        setApiError(null);
      } catch (err) {
        if (!active) return;
        setApiError((err as Error).message || 'Unable to connect to ApplyTrack API');
      } finally {
        if (active) setLoading(false);
      }

      if (getAuthToken()) {
        try {
          const me = await api.auth.me();
          if (!active) return;
          setUser(me.user);
          const notifs = await api.notifications.list();
          if (!active) return;
          setNotifications(notifs.notifications);
          setUnreadCount(notifs.unreadCount);
        } catch {
          setAuthToken(null);
        }
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showAuthModal) setShowAuthModal(false);
        else if (newModalStage) setNewModalStage(null);
        else if (selectedAppId) setSelectedAppId(null);
        else setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAuthModal, newModalStage, selectedAppId]);

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return state.applications;
    return state.applications.filter(
      (app) =>
        app.company.toLowerCase().includes(q) ||
        app.role.toLowerCase().includes(q) ||
        app.location.toLowerCase().includes(q) ||
        app.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [state.applications, searchQuery]);

  const selectedApp = useMemo(
    () => state.applications.find((a) => a.id === selectedAppId) || null,
    [state.applications, selectedAppId]
  );

  const handleCreateApp = async (newApp: InternshipApplication) => {
    setApiError(null);
    try {
      const { application, activity } = await api.createApplication(newApp);
      setState((prev) => ({
        ...prev,
        applications: [application, ...prev.applications],
        activities: [activity, ...prev.activities].slice(0, 30),
      }));
      refreshNotifications();
    } catch (err) {
      setApiError((err as Error).message);
    }
  };

  const handleUpdateApp = async (
    updated: InternshipApplication,
    activityNote?: string
  ) => {
    setApiError(null);
    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === updated.id ? updated : a
      ),
    }));
    try {
      const { application, activity } = await api.updateApplication(
        updated,
        activityNote
      );
      setState((prev) => ({
        ...prev,
        applications: prev.applications.map((a) =>
          a.id === application.id ? application : a
        ),
        activities: activity
          ? [activity, ...prev.activities].slice(0, 30)
          : prev.activities,
      }));
      if (activityNote) refreshNotifications();
    } catch (err) {
      setApiError((err as Error).message);
    }
  };

  const handleMoveStage = async (id: string, nextStage: ApplicationStage) => {
    const existing = state.applications.find((a) => a.id === id);
    if (!existing || existing.stage === nextStage) return;

    setApiError(null);
    const today = new Date().toISOString().split('T')[0];
    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === id
          ? {
              ...a,
              stage: nextStage,
              appliedDate:
                nextStage !== 'saved' && !a.appliedDate ? today : a.appliedDate,
            }
          : a
      ),
    }));

    try {
      const { application, activity } = await api.moveStage(id, nextStage);
      setState((prev) => ({
        ...prev,
        applications: prev.applications.map((a) =>
          a.id === application.id ? application : a
        ),
        activities: [activity, ...prev.activities].slice(0, 30),
      }));
      refreshNotifications();
    } catch (err) {
      setApiError((err as Error).message);
    }
  };

  const handleDeleteApp = async (id: string) => {
    setApiError(null);
    setState((prev) => ({
      ...prev,
      applications: prev.applications.filter((a) => a.id !== id),
      activities: prev.activities.filter((act) => act.applicationId !== id),
    }));
    if (selectedAppId === id) setSelectedAppId(null);

    try {
      await api.deleteApplication(id);
    } catch (err) {
      setApiError((err as Error).message);
    }
  };

  const handleDeleteMany = async (ids: string[]) => {
    setApiError(null);
    const idSet = new Set(ids);
    setState((prev) => ({
      ...prev,
      applications: prev.applications.filter((a) => !idSet.has(a.id)),
      activities: prev.activities.filter(
        (act) => !act.applicationId || !idSet.has(act.applicationId)
      ),
    }));
    try {
      await api.bulkDeleteApplications(ids);
    } catch (err) {
      setApiError((err as Error).message);
    }
  };

  const handleAddResume = async (r: ResumeVersion) => {
    setApiError(null);
    try {
      const created = await api.createResume(r);
      setState((prev) => ({ ...prev, resumes: [created, ...prev.resumes] }));
    } catch (err) {
      setApiError((err as Error).message);
    }
  };

  const handleDeleteResume = async (id: string) => {
    setApiError(null);
    setState((prev) => ({
      ...prev,
      resumes: prev.resumes.filter((r) => r.id !== id),
    }));
    try {
      await api.deleteResume(id);
    } catch (err) {
      setApiError((err as Error).message);
    }
  };

  const handleAddTemplate = async (t: OutreachTemplate) => {
    setApiError(null);
    try {
      const created = await api.createTemplate(t);
      setState((prev) => ({
        ...prev,
        templates: [created, ...prev.templates],
      }));
    } catch (err) {
      setApiError((err as Error).message);
    }
  };

  const handleResetDemo = async () => {
    setApiError(null);
    try {
      const data = await api.resetDemo();
      setState((prev) => ({
        ...prev,
        applications: data.applications,
        resumes: data.resumes,
        templates: data.templates,
        activities: data.activities,
      }));
    } catch (err) {
      setApiError((err as Error).message);
    }
  };

  const handleClearAll = async () => {
    setApiError(null);
    try {
      const data = await api.clearWorkspace();
      setState((prev) => ({
        ...prev,
        applications: data.applications,
        resumes: data.resumes,
        templates: data.templates,
        activities: data.activities,
      }));
    } catch (err) {
      setApiError((err as Error).message);
    }
  };

  const handleImportState = async (next: AppState) => {
    setApiError(null);
    try {
      const data = await api.importWorkspace(next);
      setState((prev) => ({
        ...prev,
        applications: data.applications,
        resumes: data.resumes,
        templates: data.templates,
        activities: data.activities,
      }));
    } catch (err) {
      setApiError((err as Error).message);
    }
  };

  const handleAuthSuccess = async (loggedInUser: AuthUser) => {
    setUser(loggedInUser);
    await refreshNotifications();
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setNotifications([]);
    setUnreadCount(0);
  };

  const handleSyncDeadlines = async () => {
    try {
      const res = await api.notifications.syncDeadlines();
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch {
      // Ignore error
    }
  };

  const handleMarkNotifRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
    await api.notifications.markRead(id).catch(() => {});
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
    await api.notifications.markAllRead().catch(() => {});
  };

  const handleDeleteNotif = async (id: string) => {
    const target = notifications.find((n) => n.id === id);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    if (target && !target.read) {
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    await api.notifications.remove(id).catch(() => {});
  };

  const toggleTheme = () => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  };

  const activeCount = state.applications.filter(
    (a) => a.stage !== 'rejected' && a.stage !== 'saved'
  ).length;

  const navItems: {
    id: NavView;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
    {
      id: 'pipeline',
      label: 'Pipeline Board',
      icon: <Kanban size={16} />,
      count: activeCount,
    },
    {
      id: 'applications',
      label: 'Applications',
      icon: <Table2 size={16} />,
      count: state.applications.length,
    },
    { id: 'calendar', label: 'Calendar', icon: <CalendarDays size={16} /> },
    { id: 'materials', label: 'Resumes & Outreach', icon: <FileText size={16} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={16} /> },
  ];

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Primary navigation">
        <div className="brand">
          <div>
            <div className="brand-title">ApplyTrack</div>
            <div className="brand-sub">Internship Manager</div>
          </div>
        </div>

        <nav className="nav-list">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${activeView === item.id ? 'active' : ''}`}
              onClick={() => {
                setActiveView(item.id);
                setSidebarOpen(false);
              }}
            >
              <span className="nav-item-left">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {typeof item.count === 'number' && (
                <span className="nav-count">{item.count}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          {user ? (
            <div className="user-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <UserIcon size={14} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600 }}>{user.name}</div>
                  <div
                    className="muted-text"
                    style={{
                      fontSize: 11,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {user.email}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-sm btn-icon"
                aria-label="Sign out"
                title="Sign out"
                onClick={handleLogout}
              >
                <LogOut size={13} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn"
              style={{ width: '100%' }}
              onClick={() => setShowAuthModal(true)}
            >
              <LogIn size={14} /> Sign In / Register
            </button>
          )}

          <div className="cycle-pill">
            <div className="cycle-pill-label">Database</div>
            <div
              className="cycle-pill-value"
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <Database size={13} color={apiError ? '#dc2626' : '#059669'} />
              <span>{apiError ? 'API Disconnected' : 'PostgreSQL · Prisma'}</span>
            </div>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              aria-label="Toggle navigation menu"
              onClick={() => setSidebarOpen((v) => !v)}
            >
              <Menu size={18} />
            </button>

            <div className="search-box">
              <Search size={15} className="search-icon" />
              <input
                type="search"
                className="search-input"
                aria-label="Search companies, roles, locations, or tags"
                placeholder="Search companies, roles, tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="topbar-actions">
            <NotificationBell
              user={user}
              notifications={notifications}
              unreadCount={unreadCount}
              onOpenAuth={() => setShowAuthModal(true)}
              onSyncDeadlines={handleSyncDeadlines}
              onMarkRead={handleMarkNotifRead}
              onMarkAllRead={handleMarkAllRead}
              onDelete={handleDeleteNotif}
              onSelectApp={setSelectedAppId}
            />
            <button
              type="button"
              className="btn btn-icon"
              aria-label={`Switch to ${state.theme === 'light' ? 'dark' : 'light'} mode`}
              onClick={toggleTheme}
            >
              {state.theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setNewModalStage('saved')}
            >
              <Plus size={15} /> Add Internship
            </button>
          </div>
        </header>

        <main className="content-wrap">
          {apiError && (
            <div
              className="card"
              role="alert"
              style={{
                padding: '12px 16px',
                marginBottom: 16,
                borderColor: 'rgba(220, 38, 38, 0.4)',
                color: '#dc2626',
                fontWeight: 500,
              }}
            >
              Backend connection error: {apiError}
            </div>
          )}

          {loading ? (
            <div className="card empty-state">
              Loading ApplyTrack data from PostgreSQL...
            </div>
          ) : (
            <>
              {activeView === 'dashboard' && (
                <DashboardView
                  applications={filteredApplications}
                  activities={state.activities}
                  onSelectApp={setSelectedAppId}
                  onNavigate={setActiveView}
                  onOpenNewModal={() => setNewModalStage('saved')}
                />
              )}

              {activeView === 'pipeline' && (
                <PipelineBoard
                  applications={filteredApplications}
                  onSelectApp={setSelectedAppId}
                  onMoveStage={handleMoveStage}
                  onOpenNewModal={(stage) => setNewModalStage(stage || 'saved')}
                />
              )}

              {activeView === 'applications' && (
                <ApplicationsTable
                  applications={filteredApplications}
                  onSelectApp={setSelectedAppId}
                  onMoveStage={handleMoveStage}
                  onDeleteMany={handleDeleteMany}
                  onOpenNewModal={() => setNewModalStage('saved')}
                />
              )}

              {activeView === 'calendar' && (
                <CalendarView
                  applications={filteredApplications}
                  onSelectApp={setSelectedAppId}
                />
              )}

              {activeView === 'materials' && (
                <MaterialsView
                  resumes={state.resumes}
                  templates={state.templates}
                  applications={state.applications}
                  onAddResume={handleAddResume}
                  onDeleteResume={handleDeleteResume}
                  onAddTemplate={handleAddTemplate}
                />
              )}

              {activeView === 'settings' && (
                <SettingsView
                  state={state}
                  onToggleTheme={toggleTheme}
                  onImportState={handleImportState}
                  onResetDemo={handleResetDemo}
                  onClearAll={handleClearAll}
                />
              )}
            </>
          )}
        </main>
      </div>

      {selectedApp && (
        <ApplicationDrawer
          application={selectedApp}
          resumes={state.resumes}
          onClose={() => setSelectedAppId(null)}
          onUpdate={handleUpdateApp}
          onDelete={handleDeleteApp}
        />
      )}

      {newModalStage && (
        <AddApplicationModal
          defaultStage={newModalStage}
          onClose={() => setNewModalStage(null)}
          onCreate={handleCreateApp}
        />
      )}

      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onSuccess={handleAuthSuccess}
        />
      )}
    </div>
  );
}
