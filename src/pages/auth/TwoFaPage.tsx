import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowLeft, Loader2, RefreshCw } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Card } from '../../components/ui/Card';

const CODE_LENGTH = 6;

export const TwoFaPage: React.FC = () => {
  const { pendingTwoFa, verifyTwoFa, resendTwoFa, invalidateTwoFa, isVerifyingTwoFa } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(30);
  const [resending, setResending] = useState(false);
  const [focused, setFocused] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastSubmitted = useRef<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!pendingTwoFa) {
      navigate('/login', { replace: true });
    }
  }, [pendingTwoFa, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const submitCode = async (value: string) => {
    if (isVerifyingTwoFa) return;
    if (value.length !== CODE_LENGTH) {
      setError(`Enter the ${CODE_LENGTH}-digit verification code.`);
      return;
    }
    lastSubmitted.current = value;
    setError(null);
    try {
      await verifyTwoFa(value);
      navigate('/', { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Invalid verification code.');
      setCode('');
      inputRef.current?.focus();
    }
  };

  const handleChange = (raw: string) => {
    const cleaned = raw.replace(/\D/g, '').slice(0, CODE_LENGTH);
    setCode(cleaned);
    if (error) setError(null);
    if (cleaned.length < CODE_LENGTH) lastSubmitted.current = null;
    if (cleaned.length === CODE_LENGTH && lastSubmitted.current !== cleaned) {
      void submitCode(cleaned);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitCode(code);
  };

  const handleResend = async () => {
    setError(null);
    setResending(true);
    try {
      await resendTwoFa();
      setCooldown(30);
    } catch (err: any) {
      setError(err?.message || 'Failed to resend code.');
    } finally {
      setResending(false);
    }
  };

  const handleBack = () => {
    invalidateTwoFa();
    navigate('/login');
  };

  return (
    <div className="min-h-[100dvh] flex items-center justify-center p-4 bg-slate-50 dark:bg-[#0b101b]">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <button
          onClick={handleBack}
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to login
        </button>

        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded bg-indigo-500/15 text-indigo-500 flex items-center justify-center mb-4">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Enter verification code</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            We sent a one-time code to <span className="font-medium text-slate-800 dark:text-slate-200">{pendingTwoFa?.identity}</span>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative" onClick={() => inputRef.current?.focus()}>
            <input
              ref={inputRef}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={CODE_LENGTH}
              autoFocus
              value={code}
              disabled={isVerifyingTwoFa}
              onChange={(e) => handleChange(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              aria-label={`${CODE_LENGTH}-digit verification code`}
              className="absolute inset-0 w-full h-full opacity-0 cursor-text text-base"
            />
            <div className="flex justify-between gap-2 sm:gap-3" aria-hidden="true">
              {Array.from({ length: CODE_LENGTH }).map((_, index) => {
                const digit = code[index] ?? '';
                const isCurrent =
                  focused && (code.length === index || (code.length === CODE_LENGTH && index === CODE_LENGTH - 1));
                return (
                  <div
                    key={index}
                    className={`flex-1 aspect-square max-w-[3.25rem] flex items-center justify-center rounded border text-xl font-semibold transition-colors ${
                      error
                        ? 'border-rose-500/60'
                        : isCurrent
                          ? 'border-indigo-500 ring-2 ring-indigo-500/40'
                          : digit
                            ? 'border-slate-300 dark:border-slate-600'
                            : 'border-slate-200 dark:border-slate-700'
                    } bg-slate-50 dark:bg-slate-900/70 text-slate-900 dark:text-white`}
                  >
                    {digit || (isCurrent ? <span className="w-px h-6 bg-indigo-500 animate-pulse" /> : null)}
                  </div>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="p-3 rounded bg-rose-500/10 border border-rose-500/25 text-xs text-rose-600 dark:text-rose-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isVerifyingTwoFa || code.length !== CODE_LENGTH}
            className="w-full py-2.5 px-4 rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-medium text-sm flex items-center justify-center gap-2 transition-colors"
          >
            {isVerifyingTwoFa ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Verifying...</span>
              </>
            ) : (
              <span>Verify & Sign In</span>
            )}
          </button>
        </form>

        <div className="mt-5 text-center">
          <button
            type="button"
            disabled={cooldown > 0 || resending}
            onClick={handleResend}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 disabled:text-slate-400"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
            {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
          </button>
        </div>
      </Card>
    </div>
  );
};
