import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Mail, X } from 'lucide-react';
import { WithinLogo } from '@/components/brand/WithinLogo';
import { useAuth } from '@/contexts/AuthContext';

type AuthMode = 'signin' | 'signup' | 'forgot';

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    closeAuthModal,
    firebaseReady,
    signInEmail,
    signUpEmail,
    signInGoogle,
    resetPassword,
    continueAsGuest,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await signInEmail(email, password);
      } else if (mode === 'signup') {
        await signUpEmail(name, email, password);
        setNotice('Account created! Check your inbox to verify your email.');
      } else {
        await resetPassword(email);
        setNotice('Password reset link sent to your email.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message.replace(/^Firebase:\s*/i, '') : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      await signInGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message.replace(/^Firebase:\s*/i, '') : 'Google Sign-In failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {authModalOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeAuthModal}
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            className="relative z-10 w-full max-w-md rounded-3xl bg-charcoal border border-white/10 p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="Close sign-in"
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white"
            >
              <X size={16} />
            </button>

            <div className="mb-6 flex flex-col items-center text-center">
              <WithinLogo size="md" showWordmark showTagline />
            </div>

            {!firebaseReady && (
              <div className="mb-4 rounded-2xl bg-violet-brand/10 border border-violet-brand/30 p-3.5 text-xs text-violet-100 leading-relaxed">
                Firebase environment keys are not configured yet. Add your new project&apos;s keys in{' '}
                <code className="rounded bg-black/40 px-1 py-0.5 text-violet-highlight">.env</code>{' '}
                to enable cloud sync and Google Sign-In. You can explore everything right now in
                guest mode!
              </div>
            )}

            {error && (
              <div className="mb-3 flex items-start gap-2 rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-300">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {notice && (
              <div className="mb-3 flex items-start gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 text-xs text-emerald-300">
                <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
                <span>{notice}</span>
              </div>
            )}

            <button
              type="button"
              disabled={!firebaseReady || submitting}
              onClick={handleGoogle}
              className="mb-4 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-white py-3 text-sm font-semibold text-zinc-950 transition hover:bg-zinc-100 disabled:opacity-45"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.11A12 12 0 0 0 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.6H1.26a12 12 0 0 0 0 10.8l4.01-3.11z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.76 0 3.34.6 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.6l4.01 3.11c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="mb-4 flex items-center gap-3 text-[11px] uppercase tracking-wider text-zinc-500">
              <div className="h-px flex-1 bg-white/10" />
              <span>or email</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === 'signup' && (
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Display name"
                  className="w-full rounded-xl bg-elevated border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-violet-brand focus:outline-none"
                />
              )}
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full rounded-xl bg-elevated border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-violet-brand focus:outline-none"
              />
              {mode !== 'forgot' && (
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min. 6 chars)"
                  className="w-full rounded-xl bg-elevated border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-violet-brand focus:outline-none"
                />
              )}

              <button
                type="submit"
                disabled={!firebaseReady || submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-gradient py-3 text-sm font-semibold text-white shadow-glow-sm transition hover:brightness-110 disabled:opacity-45"
              >
                <Mail size={16} />
                {mode === 'signin'
                  ? 'Sign In'
                  : mode === 'signup'
                    ? 'Create Account'
                    : 'Send Reset Link'}
              </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
              {mode === 'signin' ? (
                <>
                  <button
                    type="button"
                    onClick={() => setMode('forgot')}
                    className="hover:text-violet-highlight"
                  >
                    Forgot password?
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('signup')}
                    className="text-violet-highlight hover:underline"
                  >
                    Create account
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setMode('signin')}
                  className="text-violet-highlight hover:underline"
                >
                  Back to sign in
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={continueAsGuest}
              className="mt-4 w-full rounded-xl bg-white/5 py-2 text-xs font-medium text-zinc-300 hover:bg-white/10"
            >
              Continue as Guest
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
