import React, { useState } from 'react';
import { Building2, Check, Loader2, Upload } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import useAccount from '../../hooks/use-account';
import { Card } from '../../components/ui/Card';
import { abbreviateName } from '../../utils/format';

export const ProfilePage: React.FC = () => {
  const { user, account, isVendorAccount, refreshSession } = useAuth();
  const { updateProfile, convertToVendor } = useAccount();

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [avatarFile, setAvatarFile] = useState<File | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [vendorName, setVendorName] = useState('');
  const [converting, setConverting] = useState(false);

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
    } catch (err: any) {
      setError(err?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleConvert = async () => {
    if (!window.confirm('Convert your personal account into a business/vendor account? This cannot be undone.')) return;
    setConverting(true);
    try {
      await convertToVendor({ name: vendorName.trim() || undefined });
      await refreshSession();
    } finally {
      setConverting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-4 sm:p-6 space-y-5">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-xl bg-indigo-600 text-white text-lg font-bold flex items-center justify-center overflow-hidden shrink-0">
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              abbreviateName(user?.name || user?.email || 'U')
            )}
          </div>
          <div>
            <h2 className="font-semibold text-lg">{user?.name || 'Customer'}</h2>
            <p className="text-xs text-slate-500">{isVendorAccount ? `Business Account • ${account?.name || ''}` : 'Personal Account'}</p>
            <label className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-500 cursor-pointer hover:underline">
              <Upload className="w-3.5 h-3.5" />
              {avatarFile ? avatarFile.name : 'Change avatar'}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => setAvatarFile(e.target.files?.[0])} />
            </label>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 sm:py-2.5 rounded-2xl sm:rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 sm:py-2.5 rounded-2xl sm:rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-base sm:text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-3 sm:py-2.5 rounded-2xl sm:rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-base sm:text-sm"
              />
            </div>
          </div>

          {error && <p className="text-xs text-rose-500">{error}</p>}

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center justify-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Changes
            </button>
            {saved && (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-500 font-medium">
                <Check className="w-4 h-4" /> Profile updated
              </span>
            )}
          </div>
        </form>
      </Card>

      {!isVendorAccount && (
        <Card className="p-6 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-base">
            <Building2 className="w-5 h-5 text-indigo-500" />
            <span>Upgrade to Business Account</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Convert your personal profile into a business account to invite team members and manage shared orders.
          </p>
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <input
              type="text"
              value={vendorName}
              onChange={(e) => setVendorName(e.target.value)}
              placeholder="Company name (optional)"
              className="flex-1 px-4 py-3 sm:py-2 rounded-2xl sm:rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-base sm:text-sm"
            />
            <button
              type="button"
              disabled={converting}
              onClick={handleConvert}
              className="px-4 py-3 sm:py-2 rounded-2xl sm:rounded-xl border border-indigo-500/40 text-indigo-500 hover:bg-indigo-500/10 text-sm font-medium"
            >
              {converting ? 'Converting...' : 'Convert to Business'}
            </button>
          </div>
        </Card>
      )}
    </div>
  );
};
