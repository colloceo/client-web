import React, { useState } from 'react';
import { AlertTriangle, Check, Loader2, Upload } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import useAccount from '../../hooks/use-account';
import { abbreviateName } from '../../utils/format';

const FIELD =
  'w-full px-4 py-3 sm:py-2.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-base sm:text-sm';

/** Name, email, phone and avatar. Used on the Profile page and in the phone sheet. */
export const ProfileForm: React.FC<{ onSaved?: () => void; compact?: boolean }> = ({ onSaved, compact = false }) => {
  const { user, account, isVendorAccount, refreshSession } = useAuth();
  const { updateProfile } = useAccount();

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [avatarFile, setAvatarFile] = useState<File | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await updateProfile({ name, email, phone, avatarFile });
      await refreshSession();
      setSaved(true);
      setAvatarFile(undefined);
      onSaved?.();
    } catch (err: any) {
      setError(err?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3.5">
        <div className="w-14 h-14 rounded bg-indigo-600 text-white text-lg font-bold flex items-center justify-center overflow-hidden shrink-0">
          {user?.avatar_url ? (
            <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover" />
          ) : (
            abbreviateName(user?.name || user?.email || 'U')
          )}
        </div>
        <div>
          {!compact && <h2 className="font-semibold text-lg">{user?.name || 'Customer'}</h2>}
          {!compact && (
            <p className="text-xs text-slate-500">{isVendorAccount ? `Business Account • ${account?.name || ''}` : 'Personal Account'}</p>
          )}
          <label className={`${compact ? '' : 'mt-2'} inline-flex items-center gap-1.5 text-xs font-medium text-indigo-500 cursor-pointer hover:underline`}>
            <Upload className="w-3.5 h-3.5" />
            {avatarFile ? avatarFile.name : 'Change avatar'}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => setAvatarFile(e.target.files?.[0])} />
          </label>
        </div>
      </div>

      <form onSubmit={handleSave} className={`space-y-4 ${compact ? '' : 'pt-2 border-t border-slate-200 dark:border-slate-800'}`}>
        <div className={`grid grid-cols-1 gap-4 ${compact ? '' : 'sm:grid-cols-2'}`}>
          <div>
            <label htmlFor="profile-name" className="block text-xs font-medium text-slate-500 mb-1">
              Full Name
            </label>
            <input id="profile-name" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={FIELD} />
          </div>
          <div>
            <label htmlFor="profile-email" className="block text-xs font-medium text-slate-500 mb-1">
              Email
            </label>
            <input id="profile-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={FIELD} />
          </div>
          <div>
            <label htmlFor="profile-phone" className="block text-xs font-medium text-slate-500 mb-1">
              Phone
            </label>
            <input id="profile-phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={FIELD} />
          </div>
        </div>

        {error && <p className="text-xs text-rose-500">{error}</p>}

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className={`w-full ${compact ? '' : 'sm:w-auto'} px-5 py-2.5 rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center justify-center gap-2`}
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Changes
          </button>
          {saved && !onSaved && (
            <span className="inline-flex items-center gap-1 text-xs text-emerald-500 font-medium">
              <Check className="w-4 h-4" /> Profile updated
            </span>
          )}
        </div>
      </form>
    </div>
  );
};

const BENEFITS = ['Invite teammates to book and track orders', 'One shared billing account and invoices', 'Manage dispatchers and their roles'];

/** Personal → business conversion, with an in-place confirmation because it can't be undone. */
export const BusinessUpgradeForm: React.FC<{ onDone?: () => void; showBenefits?: boolean }> = ({ onDone, showBenefits = false }) => {
  const { refreshSession } = useAuth();
  const { convertToVendor } = useAccount();
  const [vendorName, setVendorName] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConvert = async () => {
    setConverting(true);
    setError(null);
    try {
      await convertToVendor({ name: vendorName.trim() || undefined });
      await refreshSession();
      onDone?.();
    } catch (err: any) {
      setError(err?.message || 'Could not convert the account. Try again.');
      setConfirming(false);
    } finally {
      setConverting(false);
    }
  };

  return (
    <div className="space-y-3">
      {showBenefits && (
        <ul className="space-y-2">
          {BENEFITS.map((b) => (
            <li key={b} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" /> {b}
            </li>
          ))}
        </ul>
      )}

      {!confirming ? (
        <div className={`flex gap-2 ${showBenefits ? 'flex-col pt-1' : 'flex-col sm:flex-row pt-1'}`}>
          <input
            type="text"
            value={vendorName}
            onChange={(e) => setVendorName(e.target.value)}
            placeholder="Company name (optional)"
            aria-label="Company name (optional)"
            className={`flex-1 ${FIELD} sm:py-2`}
          />
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="px-4 py-3 sm:py-2 rounded border border-indigo-500/40 text-indigo-500 hover:bg-indigo-500/10 text-sm font-medium"
          >
            Convert to Business
          </button>
        </div>
      ) : (
        <div className="space-y-3 rounded border border-amber-500/30 bg-amber-500/10 p-3">
          <p className="flex items-start gap-2 text-sm text-amber-700 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Convert {vendorName.trim() ? <strong>{vendorName.trim()}</strong> : 'this account'} to a business account? This can&apos;t be
              undone.
            </span>
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={converting}
              onClick={() => setConfirming(false)}
              className="py-2.5 rounded border border-slate-200 dark:border-slate-700 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={converting}
              onClick={handleConvert}
              className="py-2.5 rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center justify-center gap-2"
            >
              {converting && <Loader2 className="w-4 h-4 animate-spin" />}
              Yes, convert
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-xs text-rose-500">{error}</p>}
    </div>
  );
};
