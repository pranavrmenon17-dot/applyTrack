import React from 'react';
import { ApplicationStage, Priority } from '../types';
import { STAGE_MAP } from '../constants';
import { getCompanyInitials } from '../utils/helpers';

export const StageBadge: React.FC<{ stage: ApplicationStage }> = ({ stage }) => {
  const cfg = STAGE_MAP[stage];
  return (
    <span className={`stage-badge ${cfg.bgClass}`}>
      <span className="stage-dot" style={{ backgroundColor: cfg.dotColor }} />
      {cfg.shortLabel}
    </span>
  );
};

export const CompanyAvatar: React.FC<{
  company: string;
  color: string;
  size?: 'sm' | 'md';
}> = ({ company, color, size = 'md' }) => (
  <div
    className={`company-avatar ${size === 'sm' ? 'company-avatar-sm' : ''}`}
    style={{ backgroundColor: color }}
    aria-hidden="true"
  >
    {getCompanyInitials(company)}
  </div>
);

export const PriorityBadge: React.FC<{ priority: Priority }> = ({ priority }) => (
  <span className={`priority-pill priority-${priority}`}>{priority}</span>
);
