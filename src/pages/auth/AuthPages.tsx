import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Mail, Moon, RefreshCw, Sun } from 'lucide-react';
import { BrandLogo } from '../../components/common/BrandLogo';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';
import type { AppRoute } from '../../types';

interface AuthPageProps {
  mode: 'login' | 'register' | 'forgot-password';
  onNavigate: (route: AppRoute) => void;
}

function mapAuthError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication -> Sign-in method -> Email/Password). You can sign in immediately with Google below.';
  }
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password') || raw.includes('auth/user-not-found')) {
    return 'Invalid email or password. Please verify your credentials or reset your password.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Password should be at least 6 characters long.';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Google sign-in popup was closed before completing authentication.';
  }
  return raw;
}

export function AuthPage({ mode, onNavigate }: AuthPageProps) {
  const { loginWithEmail, registerWithEmail, loginWithGoogle, requestPasswordReset } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
        showToast('Signed in successfully', 'success');
        onNavigate('/dashboard');
      } else if (mode === 'register') {
        if (!fullName.trim()) {
          throw new Error('Please enter your full name.');
        }
        await registerWithEmail(fullName, email, password);
        showToast('Account created', 'success', 'Verification link sent to your email.');
        onNavigate('/dashboard');
      } else {
        await requestPasswordReset(email);
        setResetSent(true);
        showToast('Password reset email sent', 'success');
      }
    } catch (error) {
      setErrorMsg(mapAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await loginWithGoogle();
      showToast('Signed in with Google', 'success');
      onNavigate('/dashboard');
    } catch (error) {
      setErrorMsg(mapAuthError(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#BDD7FF] px-4 py-8 dark:bg-[#061128]">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#112B59] hover:text-[#05132E] dark:text-blue-300 dark:hover:text-sky-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="rounded-xl border border-blue-300 bg-[#D6E6FF] p-2 text-blue-900 hover:bg-[#C4DCFF] dark:border-[#1B3568] dark:bg-[#0B1C3E] dark:text-sky-200 dark:hover:bg-[#132A58]"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>

      <div className="mx-auto my-8 w-full max-w-md rounded-2xl border border-blue-300 bg-[#D6E6FF] p-8 dark:border-[#1B3568] dark:bg-[#0B1C3E]">
        <div className="mb-6">
          <BrandLogo compact />
          <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-[#05132E] dark:text-sky-50">
            {mode === 'login' && 'Sign in to your workspace'}
            {mode === 'register' && 'Create your writer account'}
            {mode === 'forgot-password' && 'Reset your password'}
          </h1>
          <p className="mt-1.5 text-sm text-[#1E3F78] dark:text-blue-200">
            {mode === 'login' && 'Access all 119+ AI tools, Video Studio, and your saved documents.'}
            {mode === 'register' && "Join It's Rubay Content Writer with full tool access."}
            {mode === 'forgot-password' && 'Enter your account email and we will send a reset link.'}
          </p>
        </div>

        {errorMsg && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-100/80 p-3.5 text-xs text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {resetSent && mode === 'forgot-password' && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-300 bg-emerald-100/80 p-3.5 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Password reset instructions have been sent to {email}. Check your inbox.</span>
          </div>
        )}

        {mode !== 'forgot-password' && (
          <>
            <button
              type="button"
              disabled={submitting}
              onClick={handleGoogle}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-blue-400 bg-[#E2EEFF] px-4 py-2.5 text-sm font-semibold text-[#061634] hover:bg-[#C4DCFF] disabled:opacity-60 dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269] transition-colors"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="my-5 flex items-center gap-3 text-xs text-blue-800/75 dark:text-blue-300">
              <div className="h-px flex-1 bg-blue-300 dark:bg-[#1B3568]" />
              <span>or with email</span>
              <div className="h-px flex-1 bg-blue-300 dark:bg-[#1B3568]" />
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Tanvir Hasan"
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2.5 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2.5 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
            />
          </div>

          {mode !== 'forgot-password' && (
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="auth-password" className="block text-xs font-semibold text-[#0D244D] dark:text-blue-100">
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => onNavigate('/forgot-password')}
                    className="text-xs font-medium text-blue-700 hover:underline dark:text-sky-400"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-xl border border-blue-400 bg-[#E2EEFF] px-3.5 py-2.5 text-sm text-[#061634] focus:border-blue-700 focus:outline-none dark:border-[#24447E] dark:bg-[#081533] dark:text-sky-50"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-sky-50 hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'login' && 'Sign In'}
            {mode === 'register' && 'Create Account'}
            {mode === 'forgot-password' && 'Send Reset Link'}
          </button>
        </form>

        <div className="mt-6 border-t border-blue-300 pt-5 text-center text-xs text-[#1E3F78] dark:border-[#1B3568] dark:text-blue-200">
          {mode === 'login' && (
            <>
              New to It&apos;s Rubay Content Writer?{' '}
              <button
                type="button"
                onClick={() => onNavigate('/register')}
                className="font-semibold text-blue-800 hover:underline dark:text-sky-400"
              >
                Create an account
              </button>
            </>
          )}
          {mode === 'register' && (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className="font-semibold text-blue-800 hover:underline dark:text-sky-400"
              >
                Sign in
              </button>
            </>
          )}
          {mode === 'forgot-password' && (
            <>
              Remembered your password?{' '}
              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className="font-semibold text-blue-800 hover:underline dark:text-sky-400"
              >
                Back to Sign In
              </button>
            </>
          )}
        </div>
      </div>

      <p className="text-center text-xs text-[#1E3F78] dark:text-blue-300">
        It&apos;s Rubay Content Writer · Create Smarter. Write Better. Grow with AI.
      </p>
    </div>
  );
}

export function EmailVerificationGate() {
  const { firebaseUser, resendVerificationEmail, refreshAuthUser, logout } = useAuth();
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);

  const handleResend = async () => {
    setBusy(true);
    try {
      await resendVerificationEmail();
      showToast('Verification email sent', 'success', `Check ${firebaseUser?.email}`);
    } catch (error) {
      showToast('Could not send email', 'error', error instanceof Error ? error.message : 'Try again shortly.');
    } finally {
      setBusy(false);
    }
  };

  const handleCheck = async () => {
    setBusy(true);
    try {
      await refreshAuthUser();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#BDD7FF] p-4 dark:bg-[#061128]">
      <div className="w-full max-w-md rounded-2xl border border-blue-300 bg-[#D6E6FF] p-8 text-center dark:border-[#1B3568] dark:bg-[#0B1C3E]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-200 text-blue-800 dark:bg-blue-950/60 dark:text-sky-400">
          <Mail className="h-6 w-6" />
        </div>
        <h2 className="mt-4 font-display text-xl font-bold text-[#05132E] dark:text-sky-50">
          Verify your email address
        </h2>
        <p className="mt-2 text-sm text-[#1E3F78] dark:text-blue-200">
          We sent a verification link to <span className="font-semibold text-[#05132E] dark:text-sky-50">{firebaseUser?.email}</span>. Click the link in your inbox to unlock your workspace and cloud document storage.
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={handleCheck}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-sky-50 hover:bg-blue-800 disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />
            I Have Verified — Refresh Status
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleResend}
            className="rounded-xl border border-blue-400 bg-[#E2EEFF] px-4 py-2.5 text-sm font-semibold text-[#061634] hover:bg-[#C4DCFF] dark:border-[#24447E] dark:bg-[#102652] dark:text-sky-100 dark:hover:bg-[#163269]"
          >
            Resend Verification Email
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="text-xs font-medium text-[#1E3F78] hover:text-[#05132E] dark:text-blue-300 dark:hover:text-sky-50 pt-2"
          >
            Sign out or switch account
          </button>
        </div>
      </div>
    </div>
  );
}
