import React, { useMemo, useState } from 'react';
import { InternshipApplication } from '../types';
import { CompanyAvatar, StageBadge } from './StageBadge';
import { daysUntil, formatDateTime, formatRelativeDay } from '../utils/helpers';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CalendarViewProps {
  applications: InternshipApplication[];
  onSelectApp: (id: string) => void;
}

interface CalendarEvent {
  id: string;
  appId: string;
  company: string;
  color: string;
  role: string;
  dateStr: string; // YYYY-MM-DD
  fullDate: string;
  title: string;
  kind: 'interview' | 'deadline';
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  applications,
  onSelectApp,
}) => {
  const now = new Date();
  const [viewYear, setViewYear] = useState<number>(now.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(now.getMonth());

  const events = useMemo<CalendarEvent[]>(() => {
    const list: CalendarEvent[] = [];
    for (const app of applications) {
      if (app.stage === 'rejected') continue;
      for (const r of app.rounds) {
        if (r.status === 'cancelled') continue;
        list.push({
          id: `r-${r.id}`,
          appId: app.id,
          company: app.company,
          color: app.companyColor,
          role: app.role,
          dateStr: r.date.split('T')[0],
          fullDate: r.date,
          title: r.title,
          kind: 'interview',
        });
      }
      if (app.deadline) {
        list.push({
          id: `dl-${app.id}`,
          appId: app.id,
          company: app.company,
          color: app.companyColor,
          role: app.role,
          dateStr: app.deadline.split('T')[0],
          fullDate: app.deadline,
          title: app.stage === 'offer' ? 'Offer Decision Deadline' : 'Application Deadline',
          kind: 'deadline',
        });
      }
    }
    return list.sort((a, b) => a.fullDate.localeCompare(b.fullDate));
  }, [applications]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    for (const ev of events) {
      if (!map[ev.dateStr]) map[ev.dateStr] = [];
      map[ev.dateStr].push(ev);
    }
    return map;
  }, [events]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startOffset = firstDay.getDay(); // 0=Sun
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrev = new Date(viewYear, viewMonth, 0).getDate();

    const cells: { dateStr: string; dayNum: number; inMonth: boolean }[] = [];

    for (let i = startOffset - 1; i >= 0; i--) {
      const d = daysInPrev - i;
      const m = viewMonth === 0 ? 12 : viewMonth;
      const y = viewMonth === 0 ? viewYear - 1 : viewYear;
      cells.push({
        dateStr: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        dayNum: d,
        inMonth: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        dateStr: `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        dayNum: d,
        inMonth: true,
      });
    }

    while (cells.length % 7 !== 0) {
      const d = cells.length - (startOffset + daysInMonth) + 1;
      const m = viewMonth === 11 ? 1 : viewMonth + 2;
      const y = viewMonth === 11 ? viewYear + 1 : viewYear;
      cells.push({
        dateStr: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        dayNum: d,
        inMonth: false,
      });
    }

    return cells;
  }, [viewYear, viewMonth]);

  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(now.getDate()).padStart(2, '0')}`;

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const upcomingAgenda = useMemo(
    () => events.filter((e) => (daysUntil(e.dateStr) ?? -1) >= -2),
    [events]
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Deadlines &amp; Interview Calendar</h1>
          <p className="page-subtitle">
            Stay ahead of coding assessments, interview loops, and offer cutoffs.
          </p>
        </div>
      </div>

      <div className="calendar-layout">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">{monthLabel}</h2>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn btn-sm btn-icon"
                aria-label="Previous month"
                onClick={() => shiftMonth(-1)}
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => {
                  setViewYear(now.getFullYear());
                  setViewMonth(now.getMonth());
                }}
              >
                Today
              </button>
              <button
                type="button"
                className="btn btn-sm btn-icon"
                aria-label="Next month"
                onClick={() => shiftMonth(1)}
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
          <div className="card-body">
            <div className="cal-grid" style={{ marginBottom: 6 }}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="cal-day-header">
                  {d}
                </div>
              ))}
            </div>
            <div className="cal-grid">
              {calendarCells.map((cell) => {
                const dayEvents = eventsByDate[cell.dateStr] || [];
                const isToday = cell.dateStr === todayStr;
                return (
                  <div
                    key={cell.dateStr}
                    className={`cal-cell ${cell.inMonth ? '' : 'muted'} ${
                      isToday ? 'today' : ''
                    }`}
                  >
                    <div className="cal-date-num">{cell.dayNum}</div>
                    {dayEvents.slice(0, 2).map((ev) => (
                      <div
                        key={ev.id}
                        title={`${ev.company}: ${ev.title}`}
                        onClick={() => onSelectApp(ev.appId)}
                        className={`cal-chip ${
                          ev.kind === 'interview'
                            ? 'cal-chip-interview'
                            : 'cal-chip-deadline'
                        }`}
                      >
                        {ev.company}
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <div className="muted-text" style={{ fontSize: 10 }}>
                        +{dayEvents.length - 2} more
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Chronological Agenda</h2>
            <span className="muted-text" style={{ fontSize: 12 }}>
              {upcomingAgenda.length} events
            </span>
          </div>
          <div className="card-body" style={{ padding: '6px 18px' }}>
            {upcomingAgenda.length === 0 ? (
              <div className="empty-state">No upcoming events scheduled.</div>
            ) : (
              upcomingAgenda.map((ev) => {
                const app = applications.find((a) => a.id === ev.appId);
                const days = daysUntil(ev.dateStr);
                return (
                  <div
                    key={ev.id}
                    onClick={() => onSelectApp(ev.appId)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '12px 0',
                      borderBottom: '1px solid var(--border-subtle)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <CompanyAvatar
                        company={ev.company}
                        color={ev.color}
                        size="sm"
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>
                          {ev.company} — {ev.title}
                        </div>
                        <div className="muted-text" style={{ fontSize: 12 }}>
                          {formatDateTime(ev.fullDate)} · {formatRelativeDay(days)}
                        </div>
                      </div>
                    </div>
                    {app && <StageBadge stage={app.stage} />}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
