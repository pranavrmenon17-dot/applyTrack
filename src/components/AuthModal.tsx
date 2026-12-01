import React, { useState } from 'react';
import { AuthUser } from '../types';
import { api, setAuthToken } from '../utils/api';
import { X } from 'lucide-react';

interface AuthModalProps {
  onClose: () => void;
  onSuccess: (user: AuthUser) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ onClose, onSuccess }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result =
        mode === 'login'
          ? await api.auth.login({ email, password })
          : await api.auth.register({ name, email, password });
      setAuthToken(result.token);
      onSuccess(result.user);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const result = await api.auth.login({
        email: 'pranav@applytrack.dev',
        password: 'demo1234',
      });
      setAuthToken(result.token);
      onSuccess(result.user);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'login' ? 'Sign in to ApplyTrack' : 'Create ApplyTrack account'}
      onClick={onClose}
    >
      <div
        className="modal-card"
        style={{ width: 'min(430px, 100%)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="card-header">
          <h2 className="card-title" style={{ fontSize: 16 }}>
            {mode === 'login' ? 'Sign in to ApplyTrack' : 'Create your account'}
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

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {error && (
              <div
                role="alert"
                style={{
                  padding: '9px 12px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--stage-rejected-bg)',
                  color: 'var(--stage-rejected-fg)',
                  fontSize: 12,
                  fontWeight: 500,
                }}
              >
                {error}
              </div>
            )}

            {mode === 'register' && (
              <div className="form-field">
                <label className="form-label">Name</label>
                <input
                  className="text-input"
                  placeholder="Pranav"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="form-field">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="text-input"
                placeholder="you@university.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="text-input"
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
              style={{ width: '100%' }}
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
            </button>

            <button
              type="button"
              className="btn"
              disabled={submitting}
              onClick={handleDemoLogin}
              style={{ width: '100%' }}
            >
              Continue with Demo Account (pranav@applytrack.dev)
            </button>

            <div style={{ textAlign: 'center', fontSize: 12 }} className="muted-text">
              {mode === 'login' ? (
                <>
                  Don&apos;t have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError(null);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--accent)',
                      fontWeight: 600,
                      padding: 0,
                    }}
                  >
                    Sign up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError(null);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--accent)',
                      fontWeight: 600,
                      padding: 0,
                    }}
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
