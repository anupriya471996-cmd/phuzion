import {useState} from 'react';
import {Lock} from 'lucide-react';
import type {User} from 'firebase/auth';
import {BOOTSTRAPPED_ADMIN_EMAIL, signInAdminWithGoogle, signOutAdmin} from '../firebase';
import {checkIsAdminUser} from '../services/firestoreSync';

interface AdminLockGateProps {
  cafeName: string;
  targetLabel: string;
  currentUser: User | null;
  authReady: boolean;
  onUnlock: (user: User) => void;
  onBackToMenu: () => void;
}

export function AdminLockGate({
  cafeName,
  targetLabel,
  currentUser,
  authReady,
  onUnlock,
  onBackToMenu,
}: AdminLockGateProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const user = await signInAdminWithGoogle();
      const allowed = await checkIsAdminUser(user);
      if (!allowed) {
        await signOutAdmin();
        setError(
          `Signed in as ${user.email || 'unknown'}, which does not have admin access. Please sign in with the cafe owner Google account.`
        );
        return;
      }
      onUnlock(user);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes('popup-closed-by-user')) {
        setError('Sign-in was cancelled. Please try again.');
      } else if (message.includes('unauthorized-domain')) {
        setError(
          'This domain is not yet authorized in Firebase Authentication. Add it under Auth → Settings → Authorized domains.'
        );
      } else {
        setError('Could not complete Google sign-in. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex items-center justify-center">
      <div className="w-full max-w-sm bg-white border border-[#E4DDD5] rounded-xl p-7 space-y-5">
        <div className="space-y-2 text-center">
          <div className="w-10 h-10 rounded-lg bg-[#F2EDE7] text-[#261E24] mx-auto flex items-center justify-center">
            <Lock className="w-4 h-4" />
          </div>
          <h1 className="font-display text-3xl font-semibold text-[#261E24] leading-tight">
            Admin Access
          </h1>
          <p className="text-xs text-[#655B57] leading-relaxed">
            Sign in with the {cafeName} owner Google account to open {targetLabel} and manage live
            orders, daily sales, and menu items.
          </p>
        </div>

        {currentUser && (
          <div className="p-3 rounded-lg bg-[#FAF8F6] border border-[#EFEAE4] text-xs text-[#655B57] text-center space-y-1">
            <p>
              Currently signed in as{' '}
              <span className="text-[#261E24] font-medium">{currentUser.email}</span>
            </p>
            <p>Use {BOOTSTRAPPED_ADMIN_EMAIL} for owner access.</p>
          </div>
        )}

        {error && (
          <p className="text-xs text-[#B91C1C] text-center leading-relaxed" role="alert">
            {error}
          </p>
        )}

        <button
          type="button"
          disabled={!authReady || loading}
          onClick={handleGoogleSignIn}
          className="w-full min-h-[46px] inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg bg-[#261E24] hover:bg-[#3A2D36] disabled:opacity-60 text-white text-sm font-medium transition-colors"
        >
          <span>{loading ? 'Signing in...' : 'Sign in with Google'}</span>
        </button>

        <div className="pt-2 border-t border-[#EFEAE4] text-center">
          <button
            type="button"
            onClick={onBackToMenu}
            className="text-xs font-medium text-[#655B57] hover:text-[#261E24] underline underline-offset-4"
          >
            Back to Order Menu
          </button>
        </div>
      </div>
    </div>
  );
}
