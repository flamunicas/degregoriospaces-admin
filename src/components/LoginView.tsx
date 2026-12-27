import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { IS_REMOTE_API, login } from '../lib/api';

interface LoginViewProps {
  onSuccess: () => void;
}

export function LoginView({ onSuccess }: LoginViewProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(password);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Accesso non riuscito.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--color-canvas)] px-5 py-12">
      <div className="w-full max-w-[420px] border border-[var(--color-hairline)] bg-white p-8 sm:p-10">
        <div className="border-b border-[var(--color-hairline)] pb-6">
          <img
            src="/images/brand/logo-black.png"
            alt="De Gregorio Spaces"
            className="h-5 w-auto object-contain"
          />
          <p className="font-mono-label mt-4 text-[11px] text-[var(--color-accent-warm)]">
            Area Riservata · Gestione Sito
          </p>
          <h1 className="mt-1.5 text-2xl font-normal text-[var(--color-primary)]">
            Accesso amministratore
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="admin-password" className="field-label">
              Password
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                autoFocus
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Inserisci la password"
                className="field-input pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Nascondi password' : 'Mostra password'}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer p-1.5 text-[var(--color-muted)] hover:text-[var(--color-primary)]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            <Lock className="h-3.5 w-3.5" />
            <span>{submitting ? 'Verifica in corso...' : 'Accedi'}</span>
          </button>
        </form>

        <p className="mt-6 text-xs leading-relaxed text-[var(--color-muted)]">
          Per sicurezza la sessione si chiude automaticamente alla chiusura del browser.
        </p>

        {!IS_REMOTE_API && (
          <div className="mt-5 border-t border-[var(--color-hairline)] pt-4">
            <p className="font-mono-label text-[10px] text-[var(--color-muted)]">
              Modalità locale attiva · Password demo: <span className="text-[var(--color-primary)]">admin</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
