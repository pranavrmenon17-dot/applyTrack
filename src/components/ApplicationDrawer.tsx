import React, { useState } from 'react';
import {
  ApplicationStage,
  ContactPerson,
  InternshipApplication,
  InterviewRound,
  Priority,
  ResumeVersion,
  WorkMode,
} from '../types';
import { PRIORITIES, SEASONS, SOURCES, STAGES, WORK_MODES } from '../constants';
import { CompanyAvatar, StageBadge } from './StageBadge';
import { formatDateTime, uid } from '../utils/helpers';
import {
  CheckSquare,
  ExternalLink,
  Plus,
  Square,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';

interface ApplicationDrawerProps {
  application: InternshipApplication;
  resumes: ResumeVersion[];
  onClose: () => void;
  onUpdate: (updated: InternshipApplication, activityNote?: string) => void;
  onDelete: (id: string) => void;
}

type DrawerTab = 'overview' | 'rounds' | 'prep' | 'contacts';

export const ApplicationDrawer: React.FC<ApplicationDrawerProps> = ({
  application,
  resumes,
  onClose,
  onUpdate,
  onDelete,
}) => {
  const [tab, setTab] = useState<DrawerTab>('overview');
  const [newRoundTitle, setNewRoundTitle] = useState('');
  const [newRoundDate, setNewRoundDate] = useState('');
  const [newRoundInterviewer, setNewRoundInterviewer] = useState('');
  const [newCheckItem, setNewCheckItem] = useState('');
  const [newContactName, setNewContactName] = useState('');
  const [newContactRole, setNewContactRole] = useState('');
  const [newContactEmail, setNewContactEmail] = useState('');

  const patch = (
    partial: Partial<InternshipApplication>,
    activityNote?: string
  ) => {
    onUpdate(
      {
        ...application,
        ...partial,
        updatedAt: new Date().toISOString(),
      },
      activityNote
    );
  };

  const handleAddRound = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoundTitle.trim() || !newRoundDate) return;
    const round: InterviewRound = {
      id: uid('rnd'),
      title: newRoundTitle.trim(),
      date: newRoundDate,
      status: 'scheduled',
      interviewer: newRoundInterviewer.trim() || undefined,
    };
    patch(
      { rounds: [...application.rounds, round] },
      `Scheduled "${round.title}"`
    );
    setNewRoundTitle('');
    setNewRoundDate('');
    setNewRoundInterviewer('');
  };

  const toggleRoundStatus = (roundId: string) => {
    const updated = application.rounds.map((r) =>
      r.id === roundId
        ? {
            ...r,
            status:
              r.status === 'completed'
                ? ('scheduled' as const)
                : ('completed' as const),
          }
        : r
    );
    patch({ rounds: updated });
  };

  const deleteRound = (roundId: string) => {
    patch({ rounds: application.rounds.filter((r) => r.id !== roundId) });
  };

  const toggleChecklist = (itemId: string) => {
    patch({
      checklist: application.checklist.map((c) =>
        c.id === itemId ? { ...c, done: !c.done } : c
      ),
    });
  };

  const addChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCheckItem.trim()) return;
    patch({
      checklist: [
        ...application.checklist,
        { id: uid('chk'), label: newCheckItem.trim(), done: false },
      ],
    });
    setNewCheckItem('');
  };

  const addContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContactName.trim()) return;
    const contact: ContactPerson = {
      id: uid('ct'),
      name: newContactName.trim(),
      role: newContactRole.trim() || 'Recruiter',
      email: newContactEmail.trim() || undefined,
      lastContacted: new Date().toISOString().split('T')[0],
    };
    patch({ contacts: [...application.contacts, contact] });
    setNewContactName('');
    setNewContactRole('');
    setNewContactEmail('');
  };

  return (
    <div
      className="backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`${application.company} application details`}
      onClick={onClose}
    >
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <CompanyAvatar
              company={application.company}
              color={application.companyColor}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0, fontSize: 17 }}>{application.company}</h2>
                <StageBadge stage={application.stage} />
              </div>
              <div className="muted-text" style={{ fontSize: 13 }}>
                {application.role} · {application.season}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {application.jobUrl && (
              <a
                href={application.jobUrl}
                target="_blank"
                rel="noreferrer"
                className="btn btn-sm"
              >
                Job Post <ExternalLink size={12} />
              </a>
            )}
            <button
              type="button"
              className="btn btn-sm btn-icon"
              aria-label="Close drawer"
              onClick={onClose}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="drawer-tabs" role="tablist">
          {(
            [
              ['overview', 'Overview'],
              ['rounds', `Rounds (${application.rounds.length})`],
              ['prep', 'Prep & Notes'],
              ['contacts', `Contacts (${application.contacts.length})`],
            ] as [DrawerTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={`tab-btn ${tab === id ? 'active' : ''}`}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="drawer-body">
          {tab === 'overview' && (
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label">Pipeline Stage</label>
                <select
                  className="select-input"
                  value={application.stage}
                  onChange={(e) => {
                    const nextStage = e.target.value as ApplicationStage;
                    patch({ stage: nextStage }, `Moved to ${nextStage}`);
                  }}
                >
                  {STAGES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label">Priority</label>
                <select
                  className="select-input"
                  value={application.priority}
                  onChange={(e) =>
                    patch({ priority: e.target.value as Priority })
                  }
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label">Role Title</label>
                <input
                  className="text-input"
                  value={application.role}
                  onChange={(e) => patch({ role: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Season / Term</label>
                <select
                  className="select-input"
                  value={application.season}
                  onChange={(e) => patch({ season: e.target.value })}
                >
                  {SEASONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label">Location</label>
                <input
                  className="text-input"
                  value={application.location}
                  onChange={(e) => patch({ location: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Work Mode</label>
                <select
                  className="select-input"
                  value={application.workMode}
                  onChange={(e) =>
                    patch({ workMode: e.target.value as WorkMode })
                  }
                >
                  {WORK_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label">Compensation</label>
                <input
                  className="text-input"
                  placeholder="e.g. ₹80k/month + housing"
                  value={application.compensation}
                  onChange={(e) => patch({ compensation: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Resume Version Used</label>
                <select
                  className="select-input"
                  value={application.resumeVersionId || ''}
                  onChange={(e) =>
                    patch({ resumeVersionId: e.target.value || undefined })
                  }
                >
                  <option value="">None selected</option>
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label">Applied Date</label>
                <input
                  type="date"
                  className="text-input"
                  value={application.appliedDate || ''}
                  onChange={(e) => patch({ appliedDate: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Deadline</label>
                <input
                  type="date"
                  className="text-input"
                  value={application.deadline || ''}
                  onChange={(e) => patch({ deadline: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Next Action</label>
                <input
                  className="text-input"
                  placeholder="e.g. Complete CodeSignal"
                  value={application.nextAction || ''}
                  onChange={(e) => patch({ nextAction: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Next Action Date</label>
                <input
                  type="date"
                  className="text-input"
                  value={application.nextActionDate || ''}
                  onChange={(e) => patch({ nextActionDate: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Source</label>
                <select
                  className="select-input"
                  value={application.source}
                  onChange={(e) => patch({ source: e.target.value })}
                >
                  {SOURCES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label">Job Posting URL</label>
                <input
                  className="text-input"
                  placeholder="https://..."
                  value={application.jobUrl || ''}
                  onChange={(e) => patch({ jobUrl: e.target.value })}
                />
              </div>

              <div className="form-field full" style={{ marginTop: 8 }}>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => onDelete(application.id)}
                >
                  <Trash2 size={14} /> Delete Application
                </button>
              </div>
            </div>
          )}

          {tab === 'rounds' && (
            <div>
              <form
                onSubmit={handleAddRound}
                style={{
                  background: 'var(--bg-subtle)',
                  padding: 14,
                  borderRadius: 'var(--radius-md)',
                  marginBottom: 16,
                }}
              >
                <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 10 }}>
                  Add Interview / Assessment Round
                </div>
                <div className="form-grid">
                  <div className="form-field">
                    <label className="form-label">Round Title *</label>
                    <input
                      className="text-input"
                      placeholder="e.g. Technical Screen"
                      value={newRoundTitle}
                      onChange={(e) => setNewRoundTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Date &amp; Time *</label>
                    <input
                      type="datetime-local"
                      className="text-input"
                      value={newRoundDate}
                      onChange={(e) => setNewRoundDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-field full">
                    <label className="form-label">Interviewer / Platform</label>
                    <input
                      className="text-input"
                      placeholder="e.g. Alex Rivera (EM) / CoderPad"
                      value={newRoundInterviewer}
                      onChange={(e) => setNewRoundInterviewer(e.target.value)}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
                  <button type="submit" className="btn btn-sm btn-primary">
                    <Plus size={13} /> Add Round
                  </button>
                </div>
              </form>

              {application.rounds.length === 0 ? (
                <div className="empty-state">No rounds logged yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {application.rounds.map((r) => (
                    <div
                      key={r.id}
                      style={{
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-md)',
                        padding: 12,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        <div style={{ fontWeight: 600 }}>{r.title}</div>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => toggleRoundStatus(r.id)}
                          >
                            {r.status === 'completed' ? 'Completed' : 'Scheduled'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-icon"
                            aria-label={`Remove ${r.title}`}
                            onClick={() => deleteRound(r.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                      <div className="muted-text" style={{ fontSize: 12, marginTop: 4 }}>
                        {formatDateTime(r.date)}
                        {r.interviewer ? ` · ${r.interviewer}` : ''}
                      </div>
                      {r.notes && (
                        <div style={{ fontSize: 12, marginTop: 6 }}>{r.notes}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'prep' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <div className="form-label" style={{ marginBottom: 8 }}>
                  Preparation Checklist
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {application.checklist.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleChecklist(item.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 9,
                        padding: '8px 10px',
                        borderRadius: 'var(--radius-sm)',
                        border: '1px solid var(--border-subtle)',
                        background: 'var(--bg-surface)',
                        textAlign: 'left',
                        textDecoration: item.done ? 'line-through' : 'none',
                        color: item.done
                          ? 'var(--text-muted)'
                          : 'var(--text-primary)',
                      }}
                    >
                      {item.done ? (
                        <CheckSquare size={15} color="var(--accent)" />
                      ) : (
                        <Square size={15} />
                      )}
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={addChecklistItem}
                  style={{ display: 'flex', gap: 8, marginTop: 10 }}
                >
                  <input
                    className="text-input"
                    style={{ flex: 1 }}
                    placeholder="Add prep task..."
                    value={newCheckItem}
                    onChange={(e) => setNewCheckItem(e.target.value)}
                  />
                  <button type="submit" className="btn btn-sm">
                    Add
                  </button>
                </form>
              </div>

              <div className="form-field">
                <label className="form-label">Interview &amp; Role Notes</label>
                <textarea
                  rows={7}
                  className="textarea-input"
                  placeholder="Write notes about role requirements, team stack, behavioral prep, or recruiter feedback..."
                  value={application.notes}
                  onChange={(e) => patch({ notes: e.target.value })}
                />
              </div>
            </div>
          )}

          {tab === 'contacts' && (
            <div>
              <form
                onSubmit={addContact}
                style={{
                  background: 'var(--bg-subtle)',
                  padding: 14,
                  borderRadius: 'var(--radius-md)',
                  marginBottom: 16,
                }}
              >
                <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 10 }}>
                  Add Recruiter / Referral Contact
                </div>
                <div className="form-grid">
                  <div className="form-field">
                    <label className="form-label">Name *</label>
                    <input
                      className="text-input"
                      placeholder="e.g. Elena Rostova"
                      value={newContactName}
                      onChange={(e) => setNewContactName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Role</label>
                    <input
                      className="text-input"
                      placeholder="University Recruiter"
                      value={newContactRole}
                      onChange={(e) => setNewContactRole(e.target.value)}
                    />
                  </div>
                  <div className="form-field full">
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      className="text-input"
                      placeholder="name@company.com"
                      value={newContactEmail}
                      onChange={(e) => setNewContactEmail(e.target.value)}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
                  <button type="submit" className="btn btn-sm btn-primary">
                    <UserPlus size={13} /> Save Contact
                  </button>
                </div>
              </form>

              {application.contacts.length === 0 ? (
                <div className="empty-state">No contacts linked yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {application.contacts.map((ct) => (
                    <div
                      key={ct.id}
                      style={{
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-md)',
                        padding: 12,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600 }}>{ct.name}</div>
                        <div className="muted-text" style={{ fontSize: 12 }}>
                          {ct.role}
                          {ct.email ? ` · ${ct.email}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-icon"
                        aria-label={`Delete contact ${ct.name}`}
                        onClick={() =>
                          patch({
                            contacts: application.contacts.filter(
                              (c) => c.id !== ct.id
                            ),
                          })
                        }
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
