import React, { useEffect, useRef, useState } from 'react';
import { AuthUser, NotificationItem } from '../types';
import { formatShortDate } from '../utils/helpers';
import {
  Bell,
  CalendarClock,
  CheckCheck,
  Info,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';

interface NotificationBellProps {
  user: AuthUser | null;
  notifications: NotificationItem[];
  unreadCount: number;
  onOpenAuth: () => void;
  onSyncDeadlines: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onDelete: (id: string) => void;
  onSelectApp: (appId: string) => void;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({
  user,
  notifications,
  unreadCount,
  onOpenAuth,
  onSyncDeadlines,
  onMarkRead,
  onMarkAllRead,
  onDelete,
  onSelectApp,
}) => {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const iconForType = (type: string) => {
    if (type === 'deadline' || type === 'interview') {
      return <CalendarClock size={14} color="#d97706" />;
    }
    if (type === 'stage') {
      return <Sparkles size={14} color="#7c3aed" />;
    }
    return <Info size={14} color="var(--accent)" />;
  };

  return (
    <div ref={wrapRef} style={{ position: 'relative' }}>
      <button
        type="button"
        className="btn btn-icon"
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        onClick={() => {
          if (!user) {
            onOpenAuth();
            return;
          }
          setOpen((v) => !v);
        }}
        style={{ position: 'relative' }}
      >
        <Bell size={16} />
        {user && unreadCount > 0 && (
          <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {open && user && (
        <div className="notif-dropdown card" role="region" aria-label="Notifications">
          <div className="card-header" style={{ padding: '12px 14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <strong style={{ fontSize: 13 }}>Notifications</strong>
              {unreadCount > 0 && (
                <span className="tag" style={{ fontSize: 11 }}>
                  {unreadCount} new
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn btn-sm"
                title="Check upcoming deadlines & interviews"
                onClick={onSyncDeadlines}
              >
                <RefreshCw size={12} /> Sync
              </button>
              {unreadCount > 0 && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={onMarkAllRead}
                >
                  <CheckCheck size={12} /> Mark all
                </button>
              )}
            </div>
          </div>

          <div className="notif-list">
            {notifications.length === 0 ? (
              <div className="empty-state" style={{ padding: '24px 14px' }}>
                No notifications yet. Click Sync to check upcoming deadlines.
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`notif-item ${n.read ? '' : 'unread'}`}
                  onClick={() => {
                    if (!n.read) onMarkRead(n.id);
                    if (n.appId) {
                      onSelectApp(n.appId);
                      setOpen(false);
                    }
                  }}
                >
                  <div style={{ marginTop: 2, flexShrink: 0 }}>
                    {iconForType(n.type)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: n.read ? 500 : 600, fontSize: 12.5 }}>
                      {n.title}
                    </div>
                    <div className="muted-text" style={{ fontSize: 12, marginTop: 2 }}>
                      {n.body}
                    </div>
                    <div className="muted-text" style={{ fontSize: 11, marginTop: 4 }}>
                      {formatShortDate(n.createdAt)}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm btn-icon"
                    aria-label="Delete notification"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(n.id);
                    }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
