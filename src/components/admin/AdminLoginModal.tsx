import React, { useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';

interface AdminLoginModalProps {
  onAuthenticated: (token: string, expiresAt: number, envControlled: boolean) => void;
  onClose: () => void;
}

async function parseJsonSafe(res: Response): Promise<Record<string, unknown>> {
  try {
    const text = await res.text();
    return text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  onAuthenticated,
  onClose,
}) => {
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [envControlled, setEnvControlled] = useState(false);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lockoutSeconds, setLockoutSeconds] = useState<number>(0);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/auth/status', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) throw new Error('Status error');
        return parseJsonSafe(res);
      })
      .then((data) => {
        if (!active) return;
        setConfigured(Boolean(data.configured));
        setEnvControlled(Boolean(data.envControlled));
        setLoadingStatus(false);
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to reach server authentication service.');
        setLoadingStatus(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setLockoutSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockoutSeconds]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || lockoutSeconds > 0) return;
    setError(null);

    if (!configured) {
      if (password.length < 8) {
        setError('Please choose a password with at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }

      setSubmitting(true);
      try {
        const res = await fetch('/api/admin/bootstrap', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password }),
        });
        const data = await parseJsonSafe(res);
        if (!res.ok) {
          setError(
            (typeof data.error === 'string' && data.error) || 'Could not save admin password.'
          );
          setSubmitting(false);
          return;
        }
        onAuthenticated(String(data.token || ''), Number(data.expiresAt || 0), false);
      } catch {
        setError('Network error while setting up admin access.');
        setSubmitting(false);
      }
      return;
    }

    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await parseJsonSafe(res);

      if (!res.ok) {
        if (res.status === 429 && typeof data.retryAfterSeconds === 'number') {
          setLockoutSeconds(data.retryAfterSeconds);
        }
        setError((typeof data.error === 'string' && data.error) || 'Incorrect password.');
        setSubmitting(false);
        return;
      }

      onAuthenticated(
        String(data.token || ''),
        Number(data.expiresAt || 0),
        Boolean(data.envControlled)
      );
    } catch {
      setError('Network error while signing in.');
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Private Studio Access"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#FAF7F0]/95 px-5 py-10 backdrop-blur-md"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#C6A46A]/45 bg-[#FFFEFA] p-7 shadow-lg sm:p-9">
        <div className="flex items-center justify-between border-b border-[#C6A46A]/25 pb-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-[#726155] transition-colors hover:text-[#493C32] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#96763E]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </button>
          <span className="text-[11px] tracking-[0.2em] text-[#96763E] uppercase">
            Private Access
          </span>
        </div>

        <div className="mt-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#C6A46A]/40 bg-[#FAF7F0] text-[#96763E]">
            {configured ? (
              <Lock className="h-5 w-5" aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            )}
          </div>

          <h1 className="mt-4 font-serif text-3xl font-medium text-[#493C32]">
            {configured ? 'Studio Sign In' : 'Create Studio Password'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#726155]">
            {configured
              ? 'Enter your private password to manage every section, memory, and track.'
              : 'Set up your initial private password for this site. It will be securely hashed on the server.'}
          </p>
        </div>

        {loadingStatus ? (
          <div className="py-10 text-center text-sm text-[#726155]">
            Checking security status...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label
                htmlFor="admin-password-input"
                className="block text-xs font-medium tracking-wider text-[#726155] uppercase"
              >
                {configured ? 'Password' : 'New Password (min 8 characters)'}
              </label>
              <div className="relative mt-2">
                <input
                  id="admin-password-input"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  autoComplete={configured ? 'current-password' : 'new-password'}
                  autoFocus
                  disabled={submitting || lockoutSeconds > 0}
                  className="w-full rounded-xl border border-[#C6A46A]/45 bg-[#FAF7F0] py-3 pr-12 pl-4 text-sm text-[#493C32] placeholder:text-[#726155]/60 focus:border-[#96763E] focus:outline-none"
                  placeholder={configured ? 'Enter password' : 'Choose a strong password'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-2 inline-flex min-h-[36px] min-w-[36px] -translate-y-1/2 items-center justify-center rounded-lg text-[#726155] transition-colors hover:text-[#493C32]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {!configured && (
              <div>
                <label
                  htmlFor="admin-confirm-password"
                  className="block text-xs font-medium tracking-wider text-[#726155] uppercase"
                >
                  Confirm Password
                </label>
                <input
                  id="admin-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  disabled={submitting}
                  className="mt-2 w-full rounded-xl border border-[#C6A46A]/45 bg-[#FAF7F0] px-4 py-3 text-sm text-[#493C32] placeholder:text-[#726155]/60 focus:border-[#96763E] focus:outline-none"
                  placeholder="Re-enter password"
                />
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#B95B5B]/35 bg-[#FDF4F4] px-4 py-3 text-xs leading-relaxed text-[#7F2D2D]"
              >
                {error}
                {lockoutSeconds > 0 && (
                  <span className="mt-1 block font-medium tabular-nums">
                    Retry available in {Math.floor(lockoutSeconds / 60)}:
                    {String(lockoutSeconds % 60).padStart(2, '0')}
                  </span>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || lockoutSeconds > 0}
              className="inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#493C32] px-6 py-3 text-sm font-medium text-[#FAF7F0] shadow-xs transition-colors hover:bg-[#3A2F27] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#96763E] disabled:opacity-60"
            >
              {submitting
                ? 'Verifying...'
                : configured
                  ? 'Unlock Studio'
                  : 'Save Password & Enter Studio'}
            </button>
          </form>
        )}

        {envControlled && (
          <p className="mt-5 text-center text-[11px] text-[#726155]">
            Managed via server <code className="font-mono">ADMIN_PASSWORD</code> environment secret.
          </p>
        )}
      </div>
    </div>
  );
};
