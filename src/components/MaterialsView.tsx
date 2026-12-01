import React, { useState } from 'react';
import { InternshipApplication, OutreachTemplate, ResumeVersion } from '../types';
import { uid } from '../utils/helpers';
import { Check, Copy, FileText, Mail, Plus, Trash2 } from 'lucide-react';

interface MaterialsViewProps {
  resumes: ResumeVersion[];
  templates: OutreachTemplate[];
  applications: InternshipApplication[];
  onAddResume: (r: ResumeVersion) => void;
  onDeleteResume: (id: string) => void;
  onAddTemplate: (t: OutreachTemplate) => void;
}

export const MaterialsView: React.FC<MaterialsViewProps> = ({
  resumes,
  templates,
  applications,
  onAddResume,
  onDeleteResume,
  onAddTemplate,
}) => {
  const [selectedAppId, setSelectedAppId] = useState<string>(
    applications[0]?.id || ''
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showResumeForm, setShowResumeForm] = useState(false);
  const [resName, setResName] = useState('');
  const [resFocus, setResFocus] = useState('');
  const [resFile, setResFile] = useState('');
  const [resHighlights, setResHighlights] = useState('');

  const [showTplForm, setShowTplForm] = useState(false);
  const [tplTitle, setTplTitle] = useState('');
  const [tplCategory, setTplCategory] =
    useState<OutreachTemplate['category']>('Cold Outreach');
  const [tplSubject, setTplSubject] = useState('');
  const [tplBody, setTplBody] = useState('');

  const previewApp = applications.find((a) => a.id === selectedAppId);

  const renderTemplateText = (text: string) => {
    if (!previewApp) return text;
    const contactName = previewApp.contacts[0]?.name || 'Hiring Team';
    return text
      .replace(/\{\{company\}\}/g, previewApp.company)
      .replace(/\{\{role\}\}/g, previewApp.role)
      .replace(/\{\{season\}\}/g, previewApp.season)
      .replace(/\{\{recruiter\}\}/g, contactName);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleCreateResume = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resName.trim()) return;
    onAddResume({
      id: uid('res'),
      name: resName.trim(),
      targetFocus: resFocus.trim() || 'General SWE',
      updatedAt: new Date().toISOString().split('T')[0],
      highlights: resHighlights.trim(),
      fileName: resFile.trim() || `${resName.trim().replace(/\s+/g, '_')}.pdf`,
    });
    setResName('');
    setResFocus('');
    setResFile('');
    setResHighlights('');
    setShowResumeForm(false);
  };

  const handleCreateTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplTitle.trim() || !tplBody.trim()) return;
    onAddTemplate({
      id: uid('tpl'),
      title: tplTitle.trim(),
      category: tplCategory,
      subject: tplSubject.trim() || 'Internship Application — {{company}}',
      body: tplBody.trim(),
    });
    setTplTitle('');
    setTplSubject('');
    setTplBody('');
    setShowTplForm(false);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Resumes &amp; Outreach Vault</h1>
          <p className="page-subtitle">
            Track resume version performance and personalize recruiter outreach in one click.
          </p>
        </div>
      </div>

      {/* Resume Versions */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={16} />
            <h2 className="card-title">Resume Versions &amp; Callback Rates</h2>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => setShowResumeForm(!showResumeForm)}
          >
            <Plus size={14} /> Add Version
          </button>
        </div>

        <div className="card-body">
          {showResumeForm && (
            <form
              onSubmit={handleCreateResume}
              style={{
                background: 'var(--bg-subtle)',
                padding: 14,
                borderRadius: 'var(--radius-md)',
                marginBottom: 16,
              }}
            >
              <div className="form-grid">
                <div className="form-field">
                  <label className="form-label">Version Name *</label>
                  <input
                    className="text-input"
                    placeholder="e.g., SWE Backend v5.0"
                    value={resName}
                    onChange={(e) => setResName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Target Focus</label>
                  <input
                    className="text-input"
                    placeholder="e.g., Distributed Systems / Go"
                    value={resFocus}
                    onChange={(e) => setResFocus(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">PDF File Name</label>
                  <input
                    className="text-input"
                    placeholder="Resume_Backend_2027.pdf"
                    value={resFile}
                    onChange={(e) => setResFile(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Key Highlights</label>
                  <input
                    className="text-input"
                    placeholder="Key skills or projects emphasized"
                    value={resHighlights}
                    onChange={(e) => setResHighlights(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setShowResumeForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-sm btn-primary">
                  Save Resume Version
                </button>
              </div>
            </form>
          )}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: 14,
            }}
          >
            {resumes.map((res) => {
              const usedBy = applications.filter(
                (a) => a.resumeVersionId === res.id && a.stage !== 'saved'
              );
              const callbacks = usedBy.filter(
                (a) =>
                  a.stage === 'assessment' ||
                  a.stage === 'interview' ||
                  a.stage === 'offer'
              );
              const rate =
                usedBy.length > 0
                  ? Math.round((callbacks.length / usedBy.length) * 100)
                  : 0;

              return (
                <div
                  key={res.id}
                  style={{
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-md)',
                    padding: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{res.name}</div>
                      <div className="muted-text" style={{ fontSize: 12 }}>
                        {res.targetFocus}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm btn-icon"
                      aria-label={`Delete ${res.name}`}
                      onClick={() => onDeleteResume(res.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <div className="mono muted-text" style={{ fontSize: 11 }}>
                    {res.fileName}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {res.highlights || 'No highlights listed.'}
                  </div>
                  <div
                    style={{
                      marginTop: 'auto',
                      paddingTop: 10,
                      borderTop: '1px solid var(--border-subtle)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 12,
                    }}
                  >
                    <span>
                      Used in <strong>{usedBy.length}</strong> apps
                    </span>
                    <span style={{ fontWeight: 600, color: 'var(--accent)' }}>
                      {rate}% callback rate
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Outreach Templates */}
      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Mail size={16} />
            <h2 className="card-title">Outreach &amp; Follow-up Templates</h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <select
              aria-label="Preview template for application"
              className="select-input"
              style={{ height: 30, fontSize: 12 }}
              value={selectedAppId}
              onChange={(e) => setSelectedAppId(e.target.value)}
            >
              {applications.map((a) => (
                <option key={a.id} value={a.id}>
                  Fill placeholders: {a.company} ({a.role})
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => setShowTplForm(!showTplForm)}
            >
              <Plus size={14} /> New Template
            </button>
          </div>
        </div>

        <div className="card-body">
          {showTplForm && (
            <form
              onSubmit={handleCreateTemplate}
              style={{
                background: 'var(--bg-subtle)',
                padding: 14,
                borderRadius: 'var(--radius-md)',
                marginBottom: 16,
              }}
            >
              <div className="form-grid">
                <div className="form-field">
                  <label className="form-label">Template Title *</label>
                  <input
                    className="text-input"
                    placeholder="e.g., Recruiter Coffee Chat"
                    value={tplTitle}
                    onChange={(e) => setTplTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Category</label>
                  <select
                    className="select-input"
                    value={tplCategory}
                    onChange={(e) =>
                      setTplCategory(e.target.value as OutreachTemplate['category'])
                    }
                  >
                    <option value="Cold Outreach">Cold Outreach</option>
                    <option value="Referral Ask">Referral Ask</option>
                    <option value="Thank You">Thank You</option>
                    <option value="Follow-up">Follow-up</option>
                  </select>
                </div>
                <div className="form-field full">
                  <label className="form-label">Subject Line</label>
                  <input
                    className="text-input"
                    placeholder="Use {{company}}, {{role}}, {{season}}, {{recruiter}}"
                    value={tplSubject}
                    onChange={(e) => setTplSubject(e.target.value)}
                  />
                </div>
                <div className="form-field full">
                  <label className="form-label">Message Body *</label>
                  <textarea
                    rows={4}
                    className="textarea-input"
                    placeholder="Hi {{recruiter}}, ..."
                    value={tplBody}
                    onChange={(e) => setTplBody(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setShowTplForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-sm btn-primary">
                  Save Template
                </button>
              </div>
            </form>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {templates.map((tpl) => {
              const filledSubject = renderTemplateText(tpl.subject);
              const filledBody = renderTemplateText(tpl.body);
              const isCopied = copiedId === tpl.id;

              return (
                <div
                  key={tpl.id}
                  style={{
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 'var(--radius-md)',
                    padding: 15,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 8,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <strong>{tpl.title}</strong>
                      <span className="tag">{tpl.category}</span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() =>
                        handleCopy(tpl.id, `Subject: ${filledSubject}\n\n${filledBody}`)
                      }
                    >
                      {isCopied ? <Check size={13} /> : <Copy size={13} />}
                      {isCopied ? 'Copied!' : 'Copy Filled'}
                    </button>
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>
                    Subject: {filledSubject}
                  </div>
                  <pre
                    style={{
                      margin: 0,
                      whiteSpace: 'pre-wrap',
                      fontFamily: 'inherit',
                      fontSize: 13,
                      color: 'var(--text-secondary)',
                      background: 'var(--bg-subtle)',
                      padding: 12,
                      borderRadius: 'var(--radius-sm)',
                    }}
                  >
                    {filledBody}
                  </pre>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
