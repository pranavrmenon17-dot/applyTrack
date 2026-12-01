import React, { useState } from 'react';
import { ApplicationStage, InternshipApplication } from '../types';
import { STAGES } from '../constants';
import { CompanyAvatar, PriorityBadge } from './StageBadge';
import { daysUntil, formatRelativeDay, formatShortDate } from '../utils/helpers';
import { Calendar, MapPin, Plus } from 'lucide-react';

interface PipelineBoardProps {
  applications: InternshipApplication[];
  onSelectApp: (id: string) => void;
  onMoveStage: (id: string, stage: ApplicationStage) => void;
  onOpenNewModal: (defaultStage?: ApplicationStage) => void;
}

export const PipelineBoard: React.FC<PipelineBoardProps> = ({
  applications,
  onSelectApp,
  onMoveStage,
  onOpenNewModal,
}) => {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<ApplicationStage | null>(null);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Pipeline Board</h1>
          <p className="page-subtitle">
            Drag cards across stages or use the quick stage selector to update status.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onOpenNewModal('saved')}
        >
          <Plus size={15} /> Add Internship
        </button>
      </div>

      <div className="kanban-board">
        {STAGES.map((stage) => {
          const cards = applications.filter((a) => a.stage === stage.id);
          const isDragOver = dragOverStage === stage.id;
          return (
            <section
              key={stage.id}
              aria-label={`${stage.label} column`}
              className={`kanban-col ${isDragOver ? 'drag-over' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverStage !== stage.id) {
                  setDragOverStage(stage.id);
                }
              }}
              onDragLeave={() => {
                if (dragOverStage === stage.id) {
                  setDragOverStage(null);
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                const droppedId = e.dataTransfer.getData('text/plain') || draggedId;
                if (droppedId) {
                  onMoveStage(droppedId, stage.id);
                }
                setDraggedId(null);
                setDragOverStage(null);
              }}
            >
              <div className="kanban-col-header">
                <div className="kanban-col-title">
                  <span
                    className="stage-dot"
                    style={{ backgroundColor: stage.dotColor }}
                  />
                  <span>{stage.shortLabel}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="kanban-col-count">{cards.length}</span>
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ padding: '0 6px', height: 24 }}
                    aria-label={`Add internship to ${stage.shortLabel}`}
                    onClick={() => onOpenNewModal(stage.id)}
                  >
                    <Plus size={13} />
                  </button>
                </div>
              </div>

              {cards.length === 0 ? (
                <div
                  className="muted-text"
                  style={{
                    fontSize: 12,
                    textAlign: 'center',
                    padding: '28px 10px',
                    border: '1px dashed var(--border-strong)',
                    borderRadius: 'var(--radius-sm)',
                  }}
                >
                  Drop card here
                </div>
              ) : (
                cards.map((app) => {
                  const targetDate = app.nextActionDate || app.deadline;
                  const days = daysUntil(targetDate);
                  return (
                    <article
                      key={app.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggedId(app.id);
                        e.dataTransfer.setData('text/plain', app.id);
                      }}
                      onDragEnd={() => {
                        setDraggedId(null);
                        setDragOverStage(null);
                      }}
                      onClick={() => onSelectApp(app.id)}
                      className="kanban-card"
                    >
                      <div className="kanban-card-top">
                        <div className="kanban-company-row">
                          <CompanyAvatar
                            company={app.company}
                            color={app.companyColor}
                            size="sm"
                          />
                          <div style={{ minWidth: 0 }}>
                            <div className="kanban-company-name">{app.company}</div>
                            <div className="muted-text" style={{ fontSize: 11 }}>
                              {app.season}
                            </div>
                          </div>
                        </div>
                        <PriorityBadge priority={app.priority} />
                      </div>

                      <div className="kanban-role">{app.role}</div>

                      <div className="kanban-meta">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <MapPin size={11} /> {app.workMode}
                        </span>
                        {app.compensation && <span>· {app.compensation}</span>}
                      </div>

                      <div className="kanban-footer">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Calendar size={11} />
                          {targetDate
                            ? `${formatShortDate(targetDate)} (${formatRelativeDay(days)})`
                            : app.appliedDate
                            ? `Applied ${formatShortDate(app.appliedDate)}`
                            : 'No date'}
                        </span>
                        <select
                          aria-label={`Change stage for ${app.company}`}
                          value={app.stage}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => {
                            e.stopPropagation();
                            onMoveStage(app.id, e.target.value as ApplicationStage);
                          }}
                          style={{
                            border: '1px solid var(--border-subtle)',
                            background: 'var(--bg-subtle)',
                            borderRadius: 5,
                            fontSize: 11,
                            padding: '2px 4px',
                            maxWidth: 88,
                          }}
                        >
                          {STAGES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.shortLabel}
                            </option>
                          ))}
                        </select>
                      </div>
                    </article>
                  );
                })
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};
