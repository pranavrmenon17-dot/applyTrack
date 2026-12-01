import React, { useRef, useState } from 'react';
import { AppState } from '../types';
import { downloadTextFile, exportApplicationsToCSV } from '../utils/helpers';
import { Download, Moon, RotateCcw, Sun, Trash2, Upload } from 'lucide-react';

interface SettingsViewProps {
  state: AppState;
  onToggleTheme: () => void;
  onImportState: (next: AppState) => void;
  onResetDemo: () => void;
  onClearAll: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  onToggleTheme,
  onImportState,
  onResetDemo,
  onClearAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleExportJSON = () => {
    downloadTextFile(
      'applytrack-backup.json',
      JSON.stringify(state, null, 2),
      'application/json'
    );
    setStatusMsg('Exported full JSON backup.');
  };

  const handleExportCSV = () => {
    downloadTextFile(
      'applytrack-internships.csv',
      exportApplicationsToCSV(state.applications),
      'text/csv;charset=utf-8;'
    );
    setStatusMsg('Exported applications to CSV.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppState;
        if (!Array.isArray(parsed.applications)) {
          setStatusMsg('Invalid backup file: missing applications array.');
          return;
        }
        onImportState(parsed);
        setStatusMsg(`Imported ${parsed.applications.length} applications.`);
      } catch {
        setStatusMsg('Failed to parse JSON backup file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings &amp; Data</h1>
          <p className="page-subtitle">
            Manage appearance, export backups, or reset your local workspace.
          </p>
        </div>
      </div>

      {statusMsg && (
        <div
          className="card"
          style={{
            padding: '12px 16px',
            marginBottom: 16,
            borderColor: 'var(--accent)',
            background: 'var(--accent-soft)',
            fontWeight: 500,
          }}
        >
          {statusMsg}
        </div>
      )}

      <div style={{ display: 'grid', gap: 16, maxWidth: 760 }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Appearance</h2>
          </div>
          <div
            className="card-body"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <div style={{ fontWeight: 600 }}>Theme Mode</div>
              <div className="muted-text" style={{ fontSize: 12 }}>
                Currently using {state.theme === 'dark' ? 'Dark' : 'Light'} mode.
              </div>
            </div>
            <button type="button" className="btn" onClick={onToggleTheme}>
              {state.theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              Switch to {state.theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Backup &amp; Portability</h2>
          </div>
          <div className="card-body" style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button type="button" className="btn" onClick={handleExportJSON}>
              <Download size={14} /> Export Full JSON
            </button>
            <button type="button" className="btn" onClick={handleExportCSV}>
              <Download size={14} /> Export CSV
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={14} /> Import JSON Backup
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={handleImportFile}
            />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Workspace Data</h2>
          </div>
          <div className="card-body" style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button
              type="button"
              className="btn"
              onClick={() => {
                onResetDemo();
                setStatusMsg('Restored sample Summer/Spring 2027 demo dataset.');
              }}
            >
              <RotateCcw size={14} /> Restore Demo Data
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                onClearAll();
                setStatusMsg('Cleared all tracked applications.');
              }}
            >
              <Trash2 size={14} /> Clear All Applications
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
