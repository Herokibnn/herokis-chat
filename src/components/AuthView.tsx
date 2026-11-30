import { useEffect, useState, type FormEvent } from 'react';
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { BrandMark } from './BrandMark';

type AuthMode = 'signin' | 'signup';

const PREVIEW_MESSAGES = [
  {
    id: '1',
    initials: 'ML',
    name: 'Maya Lin',
    time: '09:14',
    text: 'Moved the release notes to #general so everyone can review before noon.',
    swatch: 'bg-[#2d3832] text-[#dcebe2]',
  },
  {
    id: '2',
    initials: 'DC',
    name: 'Daniel Cho',
    time: '09:16',
    text: 'Read through them — auth rules and channel creation look solid.',
    swatch: 'bg-[#2e353d] text-[#dce5ef]',
  },
  {
    id: '3',
    initials: 'SP',
    name: 'Samira Patel',
    time: '09:18',
    text: 'I will open #design-review right after standup for final copy checks.',
    swatch: 'bg-[#3b332b] text-[#efe9de]',
  },
];

function formatAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters';
    case 'auth/invalid-email':
      return 'Enter a valid email address';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup closed before completing';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Auth settings';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in Firebase Authentication';
    default:
      return err instanceof Error ? err.message : 'Authentication failed';
  }
}

export function AuthView() {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [guestName, setGuestName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      setError(formatAuthError(err));
    });
  }, []);

  async function handleEmailSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === 'signup') {
        const trimmedName = displayName.trim();
        if (!trimmedName) {
          setError('Enter a display name');
          setBusy(false);
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: trimmedName.slice(0, 50) });
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogleSignIn() {
    setError(null);
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-blocked') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          setError(formatAuthError(redirectErr));
        }
      } else {
        setError(formatAuthError(err));
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleGuestSignIn(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const cred = await signInAnonymously(auth);
      const nickname = guestName.trim() || `Guest-${cred.user.uid.slice(0, 4)}`;
      await updateProfile(cred.user, { displayName: nickname.slice(0, 50) });
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-[#161513] px-6 py-8">
      <div className="animate-enter grid w-full max-w-5xl items-center gap-12 lg:grid-cols-12">
        {/* Auth Column */}
        <div className="mx-auto w-full max-w-md lg:col-span-5 lg:mx-0">
          <div className="mb-8 flex items-center gap-3">
            <BrandMark className="h-5 w-5 shrink-0" />
            <span className="text-base font-medium tracking-[-0.01em] text-[#efe9de]">
              Herokis
            </span>
          </div>

          <h1 className="text-[28px] leading-[1.15] font-medium tracking-[-0.02em] text-[#efe9de]">
            Focused topic rooms for your group
          </h1>
          <p className="mt-2 text-sm leading-5 text-[#aaa398]">
            Sign in to read channels, create rooms, and message in real time
          </p>

          {error && (
            <div className="mt-6 rounded-lg border border-[#e5484d]/25 bg-[#e5484d]/10 px-3 py-2 text-xs text-[#f2a2a5]">
              {error}
            </div>
          )}

          <div className="mt-6 space-y-4">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={busy}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#efe9de]/[0.08] bg-[#262421] px-4 text-sm font-medium text-[#efe9de] shadow-[inset_0_1px_0_rgba(239,233,222,0.08)] transition-[background-color,transform] duration-150 hover:bg-[#2f2c28] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="flex items-center gap-3 text-xs text-[#8a847a]">
              <div className="h-px flex-1 bg-[#efe9de]/[0.08]" />
              <span>or use email</span>
              <div className="h-px flex-1 bg-[#efe9de]/[0.08]" />
            </div>

            <div className="rounded-2xl border border-[#efe9de]/[0.08] bg-[#1c1a18] p-4">
              <div className="mb-4 grid grid-cols-2 gap-1 rounded-lg bg-[#12110f] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setError(null);
                  }}
                  className={`h-8 rounded-md text-xs font-medium transition-colors duration-150 ${
                    mode === 'signin'
                      ? 'bg-[#262421] text-[#efe9de]'
                      : 'text-[#8a847a] hover:text-[#efe9de]'
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError(null);
                  }}
                  className={`h-8 rounded-md text-xs font-medium transition-colors duration-150 ${
                    mode === 'signup'
                      ? 'bg-[#262421] text-[#efe9de]'
                      : 'text-[#8a847a] hover:text-[#efe9de]'
                  }`}
                >
                  Create account
                </button>
              </div>

              <form onSubmit={handleEmailSubmit} className="space-y-3">
                {mode === 'signup' && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#aaa398]">
                      Display name
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={50}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="h-10 w-full rounded-lg border border-[#efe9de]/[0.08] bg-[#12110f] px-3 text-sm text-[#efe9de] placeholder-[#8a847a] outline-none transition-colors duration-150 focus:border-[#e07a3f]"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#aaa398]">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-10 w-full rounded-lg border border-[#efe9de]/[0.08] bg-[#12110f] px-3 text-sm text-[#efe9de] placeholder-[#8a847a] outline-none transition-colors duration-150 focus:border-[#e07a3f]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#aaa398]">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="6+ characters"
                    className="h-10 w-full rounded-lg border border-[#efe9de]/[0.08] bg-[#12110f] px-3 text-sm text-[#efe9de] placeholder-[#8a847a] outline-none transition-colors duration-150 focus:border-[#e07a3f]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="h-10 w-full rounded-lg bg-[#efe9de] px-4 text-sm font-medium text-[#12110f] transition-[background-color,transform] duration-150 hover:bg-[#e3dbcd] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {mode === 'signup' ? 'Create account' : 'Sign in'}
                </button>
              </form>
            </div>

            <form onSubmit={handleGuestSignIn} className="flex gap-2 pt-1">
              <input
                type="text"
                maxLength={50}
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Guest nickname"
                className="h-9 min-w-0 flex-1 rounded-lg border border-[#efe9de]/[0.08] bg-[#1c1a18] px-3 text-sm text-[#efe9de] placeholder-[#8a847a] outline-none transition-colors duration-150 focus:border-[#e07a3f]"
              />
              <button
                type="submit"
                disabled={busy}
                className="h-9 shrink-0 rounded-lg border border-[#efe9de]/[0.08] bg-[#262421] px-4 text-sm font-medium text-[#efe9de] transition-[background-color,transform] duration-150 hover:bg-[#2f2c28] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Guest access
              </button>
            </form>
          </div>
        </div>

        {/* Workspace Preview Column */}
        <div className="hidden lg:col-span-7 lg:block">
          <div className="overflow-hidden rounded-2xl border border-[#efe9de]/[0.08] bg-[#12110f]">
            <div className="grid grid-cols-12">
              {/* Mini Sidebar */}
              <div className="col-span-4 border-r border-[#efe9de]/[0.08] bg-[#12110f] p-4">
                <div className="mb-6 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#4cc38a]" />
                  <span className="text-xs font-medium text-[#aaa398]">Herokis</span>
                </div>
                <div className="mb-2 text-xs font-medium text-[#8a847a]">Channels</div>
                <div className="space-y-1">
                  <div className="flex h-8 items-center gap-2 rounded-lg bg-[#262421] px-2 text-sm text-[#efe9de]">
                    <span className="font-mono text-xs text-[#e07a3f]">#</span>
                    <span>general</span>
                  </div>
                  <div className="flex h-8 items-center gap-2 rounded-lg px-2 text-sm text-[#8a847a]">
                    <span className="font-mono text-xs">#</span>
                    <span>design-review</span>
                  </div>
                  <div className="flex h-8 items-center gap-2 rounded-lg px-2 text-sm text-[#8a847a]">
                    <span className="font-mono text-xs">#</span>
                    <span>releases</span>
                  </div>
                </div>
              </div>

              {/* Mini Thread */}
              <div className="col-span-8 flex flex-col bg-[#161513]">
                <div className="flex h-12 items-center justify-between border-b border-[#efe9de]/[0.08] px-5">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-sm text-[#e07a3f]">#</span>
                    <span className="text-sm font-medium text-[#efe9de]">general</span>
                  </div>
                  <span className="font-mono text-xs text-[#8a847a] tabular-nums">3 active</span>
                </div>

                <div className="space-y-5 p-5">
                  {PREVIEW_MESSAGES.map((item) => (
                    <div key={item.id} className="flex items-start gap-3">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-medium ring-1 ring-[#efe9de]/10 ${item.swatch}`}
                      >
                        {item.initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-medium text-[#efe9de]">
                            {item.name}
                          </span>
                          <span className="font-mono text-xs text-[#8a847a] tabular-nums">
                            {item.time}
                          </span>
                        </div>
                        <p className="mt-1 text-sm leading-5 text-[#aaa398]">{item.text}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-[#efe9de]/[0.08] p-4">
                  <div className="flex h-10 items-center justify-between rounded-xl border border-[#efe9de]/[0.08] bg-[#1c1a18] px-3">
                    <span className="text-xs text-[#8a847a]">Message #general</span>
                    <kbd className="rounded border border-[#efe9de]/[0.08] bg-[#262421] px-1 font-mono text-xs text-[#aaa398]">
                      Enter
                    </kbd>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
