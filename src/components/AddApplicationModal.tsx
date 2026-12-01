import React, { useState } from 'react';
import {
  ApplicationStage,
  InternshipApplication,
  Priority,
  WorkMode,
} from '../types';
import {
  DEFAULT_CHECKLIST,
  PRIORITIES,
  SEASONS,
  STAGES,
  WORK_MODES,
} from '../constants';
import { pickCompanyColor, uid } from '../utils/helpers';
import { X } from 'lucide-react';

interface AddApplicationModalProps {
  defaultStage?: ApplicationStage;
  onClose: () => void;
  onCreate: (app: InternshipApplication) => void;
}

export const AddApplicationModal: React.FC<AddApplicationModalProps> = ({
  defaultStage = 'saved',
  onClose,
  onCreate,
}) => {
  const today = new Date().toISOString().split('T')[0];

  const [company, setCompany] = useState('');
  const [role, setRole] = useState('Software Engineering Intern');
  const [stage, setStage] = useState<ApplicationStage>(defaultStage);
  const [season, setSeason] = useState('Summer 2027');
  const [location, setLocation] = useState('San Francisco, CA');
  const [workMode, setWorkMode] = useState<WorkMode>('Hybrid');
  const [priority, setPriority] = useState<Priority>('High');
  const [jobUrl, setJobUrl] = useState('');
  const [appliedDate, setAppliedDate] = useState(
    defaultStage === 'saved' ? '' : today
  );
  const [deadline, setDeadline] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) return;

    const nowIso = new Date().toISOString();
    const newApp: InternshipApplication = {
      id: uid('app'),
      company: company.trim(),
      companyColor: pickCompanyColor(company.trim()),
      role: role.trim(),
      stage,
      season,
      location: location.trim() || 'Remote',
      workMode,
      compensation: '',
      priority,
      jobUrl: jobUrl.trim() || undefined,
      source: 'Company Site',
      appliedDate: appliedDate || undefined,
      deadline: deadline || undefined,
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      notes: notes.trim(),
      rounds: [],
      checklist: DEFAULT_CHECKLIST.map((label, idx) => ({
        id: uid(`chk-${idx}`),
        label,
        done: stage !== 'saved' && idx === 2,
      })),
      contacts: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    onCreate(newApp);
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Add new internship application"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="card-header">
          <h2 className="card-title" style={{ fontSize: 16 }}>
            Add Internship Application
          </h2>
          <button
            type="button"
            className="btn btn-sm btn-icon"
            aria-label="Close modal"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label">Company *</label>
                <input
                  className="text-input"
                  placeholder="e.g. OpenAI, Ramp, Notion"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  autoFocus
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label">Role Title *</label>
                <input
                  className="text-input"
                  placeholder="Software Engineering Intern"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label">Stage</label>
                <select
                  className="select-input"
                  value={stage}
                  onChange={(e) => setStage(e.target.value as ApplicationStage)}
                >
                  {STAGES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label">Season</label>
                <select
                  className="select-input"
                  value={season}
                  onChange={(e) => setSeason(e.target.value)}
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
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Work Mode</label>
                <select
                  className="select-input"
                  value={workMode}
                  onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                >
                  {WORK_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label">Priority</label>
                <select
                  className="select-input"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Priority)}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label">Applied Date</label>
                <input
                  type="date"
                  className="text-input"
                  value={appliedDate}
                  onChange={(e) => setAppliedDate(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Deadline</label>
                <input
                  type="date"
                  className="text-input"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label">Job URL</label>
                <input
                  className="text-input"
                  placeholder="https://company.com/careers/intern"
                  value={jobUrl}
                  onChange={(e) => setJobUrl(e.target.value)}
                />
              </div>

              <div className="form-field full">
                <label className="form-label">Tags (comma separated)</label>
                <input
                  className="text-input"
                  placeholder="e.g. TypeScript, Distributed Systems, AI"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                />
              </div>

              <div className="form-field full">
                <label className="form-label">Notes</label>
                <textarea
                  rows={3}
                  className="textarea-input"
                  placeholder="Referral context, key skills, or application notes..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Add Application
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
