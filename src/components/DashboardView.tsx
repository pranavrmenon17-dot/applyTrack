import React, { useMemo } from 'react';
import {
  ActivityEvent,
  ApplicationStage,
  InternshipApplication,
  NavView,
} from '../types';
import { STAGES, STAGE_MAP } from '../constants';
import { CompanyAvatar, StageBadge } from './StageBadge';
import {
  daysUntil,
  formatDateTime,
  formatRelativeDay,
  formatShortDate,
} from '../utils/helpers';
import {
  ArrowRight,
  Award,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Plus,
  TrendingUp,
} from 'lucide-react';

interface DashboardViewProps {
  applications: InternshipApplication[];
  activities: ActivityEvent[];
  onSelectApp: (id: string) => void;
  onNavigate: (view: NavView) => void;
  onOpenNewModal: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  applications,
  activities,
  onSelectApp,
  onNavigate,
  onOpenNewModal,
}) => {
  const stats = useMemo(() => {
    const total = applications.length;
    const submitted = applications.filter((a) => a.stage !== 'saved');
    const active = applications.filter(
      (a) => a.stage !== 'rejected' && a.stage !== 'saved'
    );
    const interviewsOrOffer = applications.filter(
      (a) => a.stage === 'interview' || a.stage === 'offer'
    );
    const responded = applications.filter(
      (a) =>
        a.stage === 'assessment' ||
        a.stage === 'interview' ||
        a.stage === 'offer'
    );
    const offers = applications.filter((a) => a.stage === 'offer').length;

    const responseRate =
      submitted.length > 0
        ? Math.round((responded.length / submitted.length) * 100)
        : 0;

    return {
      total,
      submittedCount: submitted.length,
      activeCount: active.length,
      interviewCount: interviewsOrOffer.length,
      responseRate,
      offers,
    };
  }, [applications]);

  const funnelCounts = useMemo(() => {
    const map: Record<ApplicationStage, number> = {
      saved: 0,
      applied: 0,
      assessment: 0,
      interview: 0,
      offer: 0,
      rejected: 0,
    };
    for (const app of applications) {
      map[app.stage] += 1;
    }
    return map;
  }, [applications]);

  const maxFunnel = Math.max(1, ...Object.values(funnelCounts));

  const upcomingItems = useMemo(() => {
    interface UpcomingItem {
      id: string;
      appId: string;
      company: string;
      color: string;
      role: string;
      title: string;
      date: string;
      kind: 'Interview' | 'Deadline' | 'Action';
      days: number | null;
    }
    const items: UpcomingItem[] = [];

    for (const app of applications) {
      if (app.stage === 'rejected') continue;
      for (const round of app.rounds) {
        if (round.status === 'scheduled') {
          items.push({
            id: `r-${round.id}`,
            appId: app.id,
            company: app.company,
            color: app.companyColor,
            role: app.role,
            title: round.title,
            date: round.date,
            kind: 'Interview',
            days: daysUntil(round.date),
          });
        }
      }
      if (app.nextAction && app.nextActionDate) {
        items.push({
          id: `na-${app.id}`,
          appId: app.id,
          company: app.company,
          color: app.companyColor,
          role: app.role,
          title: app.nextAction,
          date: app.nextActionDate,
          kind: 'Action',
          days: daysUntil(app.nextActionDate),
        });
      } else if (app.deadline && app.stage === 'saved') {
        items.push({
          id: `dl-${app.id}`,
          appId: app.id,
          company: app.company,
          color: app.companyColor,
          role: app.role,
          title: 'Application deadline',
          date: app.deadline,
          kind: 'Deadline',
          days: daysUntil(app.deadline),
        });
      }
    }

    return items
      .sort((a, b) => (a.days ?? 999) - (b.days ?? 999))
      .slice(0, 6);
  }, [applications]);

  const featuredApps = useMemo(() => {
    const rank = { High: 0, Medium: 1, Low: 2 };
    return applications
      .filter((a) => a.stage !== 'rejected')
      .slice()
      .sort((a, b) => rank[a.priority] - rank[b.priority])
      .slice(0, 5);
  }, [applications]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Internship Overview</h1>
          <p className="page-subtitle">
            Track your application pipeline, conversion funnel, and upcoming milestones.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn"
            onClick={() => onNavigate('pipeline')}
          >
            Open Kanban Board <ArrowRight size={14} />
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onOpenNewModal}
          >
            <Plus size={15} /> Add Internship
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-top">
            <span>Total Tracked</span>
            <Briefcase size={15} />
          </div>
          <div className="kpi-value">{stats.total}</div>
          <div className="kpi-hint">
            {stats.submittedCount} submitted · {funnelCounts.saved} saved
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Active Pipeline</span>
            <TrendingUp size={15} />
          </div>
          <div className="kpi-value">{stats.activeCount}</div>
          <div className="kpi-hint">
            {stats.responseRate}% positive response rate
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Interviews &amp; Loops</span>
            <CalendarClock size={15} />
          </div>
          <div className="kpi-value">{stats.interviewCount}</div>
          <div className="kpi-hint">
            {funnelCounts.assessment} online assessments pending
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span>Offers Received</span>
            <Award size={15} />
          </div>
          <div className="kpi-value">{stats.offers}</div>
          <div className="kpi-hint">
            {stats.offers > 0
              ? 'Review deadlines & negotiate'
              : 'Keep momentum going'}
          </div>
        </div>
      </div>

      {/* Main Dashboard Grid */}
      <div className="dashboard-grid">
        {/* Upcoming Deadlines & Interviews */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Upcoming Deadlines &amp; Interviews</h2>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onNavigate('calendar')}
            >
              View Calendar
            </button>
          </div>
          <div className="card-body" style={{ padding: '8px 18px' }}>
            {upcomingItems.length === 0 ? (
              <div className="empty-state">
                No upcoming deadlines or interviews scheduled.
              </div>
            ) : (
              upcomingItems.map((item) => {
                const urgent = item.days !== null && item.days <= 3;
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectApp(item.appId)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectApp(item.appId);
                      }
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '11px 0',
                      borderBottom: '1px solid var(--border-subtle)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
                      <CompanyAvatar
                        company={item.company}
                        color={item.color}
                        size="sm"
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>
                          {item.company} ·{' '}
                          <span style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>
                            {item.title}
                          </span>
                        </div>
                        <div className="muted-text" style={{ fontSize: 12 }}>
                          {item.role} · {formatDateTime(item.date)}
                        </div>
                      </div>
                    </div>
                    <span
                      className="tag"
                      style={
                        urgent
                          ? {
                              background: 'var(--stage-assessment-bg)',
                              color: 'var(--stage-assessment-fg)',
                              fontWeight: 600,
                            }
                          : undefined
                      }
                    >
                      {formatRelativeDay(item.days)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Stage Distribution Funnel */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Pipeline Stage Breakdown</h2>
            <span className="muted-text" style={{ fontSize: 12 }}>
              {applications.length} total
            </span>
          </div>
          <div className="card-body">
            {STAGES.map((stage) => {
              const count = funnelCounts[stage.id];
              const pct = Math.round((count / maxFunnel) * 100);
              return (
                <div key={stage.id} className="funnel-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <span
                      className="stage-dot"
                      style={{ backgroundColor: stage.dotColor }}
                    />
                    <span style={{ fontSize: 12, fontWeight: 500 }}>
                      {stage.shortLabel}
                    </span>
                  </div>
                  <div className="funnel-track">
                    <div
                      className="funnel-fill"
                      style={{
                        width: `${count === 0 ? 0 : Math.max(8, pct)}%`,
                        backgroundColor: stage.accentColor,
                      }}
                    />
                  </div>
                  <div
                    className="mono"
                    style={{ textAlign: 'right', fontSize: 12, fontWeight: 600 }}
                  >
                    {count}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Row: Priority Focus + Recent Activity */}
      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Applications</h2>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onNavigate('applications')}
            >
              All Applications
            </button>
          </div>
          <div className="card-body" style={{ padding: '6px 18px' }}>
            {featuredApps.length === 0 ? (
              <div className="empty-state">No applications yet.</div>
            ) : (
              featuredApps.map((app) => {
                const doneCount = app.checklist.filter((c) => c.done).length;
                const totalCheck = app.checklist.length;
                const pct =
                  totalCheck > 0 ? Math.round((doneCount / totalCheck) * 100) : 0;
                return (
                  <div
                    key={app.id}
                    onClick={() => onSelectApp(app.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '11px 0',
                      borderBottom: '1px solid var(--border-subtle)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
                      <CompanyAvatar
                        company={app.company}
                        color={app.companyColor}
                        size="sm"
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>
                          {app.company}
                        </div>
                        <div className="muted-text" style={{ fontSize: 12 }}>
                          {app.role} · {app.compensation || app.location}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 70, textAlign: 'right' }}>
                        <div className="muted-text" style={{ fontSize: 11, marginBottom: 3 }}>
                          Prep {doneCount}/{totalCheck}
                        </div>
                        <div className="progress-bar">
                          <div className="progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                      <StageBadge stage={app.stage} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Activity</h2>
            <span className="muted-text" style={{ fontSize: 12 }}>
              Latest updates
            </span>
          </div>
          <div className="card-body" style={{ padding: '8px 18px' }}>
            {activities.length === 0 ? (
              <div className="empty-state">No recent activity logged.</div>
            ) : (
              activities.slice(0, 6).map((act) => (
                <div
                  key={act.id}
                  onClick={() => onSelectApp(act.applicationId)}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    padding: '10px 0',
                    borderBottom: '1px solid var(--border-subtle)',
                    cursor: 'pointer',
                  }}
                >
                  <CheckCircle2
                    size={15}
                    style={{
                      color: STAGE_MAP.applied.accentColor,
                      marginTop: 2,
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13 }}>
                      <strong>{act.company}</strong> — {act.message}
                    </div>
                    <div className="muted-text" style={{ fontSize: 11, marginTop: 2 }}>
                      {formatShortDate(act.timestamp)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
