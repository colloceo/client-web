import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, ArrowRight, ArrowLeft, Loader2, Sun, Moon, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useAppearance } from '../../contexts/AppearanceContext';
import { Card } from '../../components/ui/Card';

export const LoginPage: React.FC = () => {
  const [identity, setIdentity] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { requestLoginCode, isAuthenticating } = useAuth();
  const { isDark, toggleTheme } = useAppearance();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identity.trim()) {
      setError('Please enter your email address or phone number.');
      return;
    }
    setError(null);
    try {
      await requestLoginCode(identity.trim());
      navigate('/2fa');
    } catch (err: any) {
      setError(err?.message || 'Could not send verification code.');
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center p-4 bg-slate-50 dark:bg-[#0b101b] relative">
      <button
        onClick={toggleTheme}
        aria-label="Toggle theme"
        className="absolute top-4 right-4 p-2.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
      >
        {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>

      <Card className="w-full max-w-md p-6 sm:p-8">
        <button
          type="button"
          onClick={() => navigate('/welcome')}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back
        </button>

        <div className="flex flex-col items-center text-center mb-8">
          <img
            src={isDark ? '/brand/silica-mark-light.svg' : '/brand/silica-mark.svg'}
            alt="Silica"
            className="h-12 w-12 mb-4"
          />
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome to Silica
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
            Enter your email or phone number to access your deliveries, shipments, and account.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Email or Phone
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                inputMode="email"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoFocus
                value={identity}
                onChange={(e) => setIdentity(e.target.value)}
                placeholder="you@company.com or +2547..."
                className="w-full pl-10 pr-4 py-2.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <p className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            Passwordless sign in with a secure one-time verification code.
          </p>

          {error && (
            <div className="p-3 rounded bg-rose-500/10 border border-rose-500/25 text-xs text-rose-600 dark:text-rose-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isAuthenticating}
            className="w-full py-2.5 px-4 rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-medium text-sm flex items-center justify-center gap-2 transition-colors"
          >
            {isAuthenticating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Sending code...</span>
              </>
            ) : (
              <>
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </Card>
    </div>
  );
};
