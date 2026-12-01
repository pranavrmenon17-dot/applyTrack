import React, { useMemo, useState } from 'react';
import { ApplicationStage, InternshipApplication, WorkMode } from '../types';
import { SEASONS, STAGES, WORK_MODES } from '../constants';
import { CompanyAvatar, PriorityBadge, StageBadge } from './StageBadge';
import {
  downloadTextFile,
  exportApplicationsToCSV,
  formatShortDate,
} from '../utils/helpers';
import { ArrowUpDown, Download, ExternalLink, Plus, Trash2 } from 'lucide-react';

interface ApplicationsTableProps {
  applications: InternshipApplication[];
  onSelectApp: (id: string) => void;
  onMoveStage: (id: string, stage: ApplicationStage) => void;
  onDeleteMany: (ids: string[]) => void;
  onOpenNewModal: () => void;
}

type SortKey = 'company' | 'stage' | 'appliedDate' | 'deadline' | 'priority';

export const ApplicationsTable: React.FC<ApplicationsTableProps> = ({
  applications,
  onSelectApp,
  onMoveStage,
  onDeleteMany,
  onOpenNewModal,
}) => {
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [modeFilter, setModeFilter] = useState<string>('all');
  const [seasonFilter, setSeasonFilter] = useState<string>('all');
  const [sortKey, setSortKey] = useState<SortKey>('deadline');
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const priorityRank = { High: 0, Medium: 1, Low: 2 };
    const stageRank = STAGES.reduce((acc, s, i) => {
      acc[s.id] = i;
      return acc;
    }, {} as Record<ApplicationStage, number>);

    return applications
      .filter((a) => (stageFilter === 'all' ? true : a.stage === stageFilter))
      .filter((a) => (modeFilter === 'all' ? true : a.workMode === (modeFilter as WorkMode)))
      .filter((a) => (seasonFilter === 'all' ? true : a.season === seasonFilter))
      .sort((a, b) => {
        let cmp = 0;
        if (sortKey === 'company') cmp = a.company.localeCompare(b.company);
        else if (sortKey === 'stage') cmp = stageRank[a.stage] - stageRank[b.stage];
        else if (sortKey === 'priority') cmp = priorityRank[a.priority] - priorityRank[b.priority];
        else if (sortKey === 'appliedDate') {
          cmp = (a.appliedDate || '9999-12-31').localeCompare(b.appliedDate || '9999-12-31');
        } else {
          cmp = (a.deadline || '9999-12-31').localeCompare(b.deadline || '9999-12-31');
        }
        return sortAsc ? cmp : -cmp;
      });
  }, [applications, stageFilter, modeFilter, seasonFilter, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((a) => a.id)));
    }
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handleBulkStage = (stage: ApplicationStage) => {
    for (const id of selectedIds) {
      onMoveStage(id, stage);
    }
    setSelectedIds(new Set());
  };

  const handleBulkDelete = () => {
    onDeleteMany(Array.from(selectedIds));
    setSelectedIds(new Set());
  };

  const handleExportCSV = () => {
    const csv = exportApplicationsToCSV(filtered);
    downloadTextFile('applytrack-internships.csv', csv, 'text/csv;charset=utf-8;');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">All Applications</h1>
          <p className="page-subtitle">
            Filter, sort, bulk-update, and export your internship applications.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn" onClick={handleExportCSV}>
            <Download size={14} /> Export CSV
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

      {/* Filters */}
      <div className="filter-bar">
        <select
          aria-label="Filter by stage"
          className="select-input"
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
        >
          <option value="all">All Stages</option>
          {STAGES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by work mode"
          className="select-input"
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value)}
        >
          <option value="all">All Work Modes</option>
          {WORK_MODES.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by season"
          className="select-input"
          value={seasonFilter}
          onChange={(e) => setSeasonFilter(e.target.value)}
        >
          <option value="all">All Seasons</option>
          {SEASONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        {selectedIds.size > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
            <span className="muted-text" style={{ fontSize: 12, fontWeight: 600 }}>
              {selectedIds.size} selected
            </span>
            <select
              aria-label="Bulk move selected applications to stage"
              className="select-input"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  handleBulkStage(e.target.value as ApplicationStage);
                }
              }}
            >
              <option value="" disabled>
                Move to stage...
              </option>
              {STAGES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.shortLabel}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={handleBulkDelete}
            >
              <Trash2 size={13} /> Delete
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="card table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 38 }}>
                <input
                  type="checkbox"
                  aria-label="Select all visible applications"
                  checked={filtered.length > 0 && selectedIds.size === filtered.length}
                  onChange={toggleSelectAll}
                />
              </th>
              <th>
                <button
                  type="button"
                  onClick={() => toggleSort('company')}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: 0,
                  }}
                >
                  Company &amp; Role <ArrowUpDown size={12} />
                </button>
              </th>
              <th>
                <button
                  type="button"
                  onClick={() => toggleSort('stage')}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: 0,
                  }}
                >
                  Stage <ArrowUpDown size={12} />
                </button>
              </th>
              <th>Location &amp; Mode</th>
              <th>Compensation</th>
              <th>
                <button
                  type="button"
                  onClick={() => toggleSort('priority')}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: 0,
                  }}
                >
                  Priority <ArrowUpDown size={12} />
                </button>
              </th>
              <th>
                <button
                  type="button"
                  onClick={() => toggleSort('appliedDate')}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: 0,
                  }}
                >
                  Applied <ArrowUpDown size={12} />
                </button>
              </th>
              <th>
                <button
                  type="button"
                  onClick={() => toggleSort('deadline')}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: 0,
                  }}
                >
                  Deadline <ArrowUpDown size={12} />
                </button>
              </th>
              <th style={{ width: 40 }} />
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="empty-state">
                  No applications match your filters.
                </td>
              </tr>
            ) : (
              filtered.map((app) => (
                <tr key={app.id} onClick={() => onSelectApp(app.id)}>
                  <td onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      aria-label={`Select ${app.company} ${app.role}`}
                      checked={selectedIds.has(app.id)}
                      onChange={() => toggleSelect(app.id)}
                    />
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <CompanyAvatar
                        company={app.company}
                        color={app.companyColor}
                        size="sm"
                      />
                      <div>
                        <div style={{ fontWeight: 600 }}>{app.company}</div>
                        <div className="muted-text" style={{ fontSize: 12 }}>
                          {app.role} · {app.season}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <StageBadge stage={app.stage} />
                  </td>
                  <td>
                    <div>{app.location}</div>
                    <div className="muted-text" style={{ fontSize: 12 }}>
                      {app.workMode}
                    </div>
                  </td>
                  <td className="mono" style={{ fontSize: 12 }}>
                    {app.compensation || '—'}
                  </td>
                  <td>
                    <PriorityBadge priority={app.priority} />
                  </td>
                  <td style={{ fontSize: 12 }}>{formatShortDate(app.appliedDate)}</td>
                  <td style={{ fontSize: 12 }}>{formatShortDate(app.deadline)}</td>
                  <td onClick={(e) => e.stopPropagation()}>
                    {app.jobUrl && (
                      <a
                        href={app.jobUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open ${app.company} job posting`}
                        className="muted-text"
                      >
                        <ExternalLink size={14} />
                      </a>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
