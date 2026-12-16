import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  ChevronRight,
  CreditCard,
  MapPin,
  FileText,
  Users,
  Building2,
  Bell,
  Moon,
  LifeBuoy,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useAppearance, ThemeMode } from '../../contexts/AppearanceContext';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { abbreviateName } from '../../utils/format';
import { APP_VERSION_LABEL } from '../../utils/appVersion';
import { BottomSheet } from '../../components/ui/BottomSheet';
import { NotificationPreferencesPanel } from '../NotificationsPage';
import { BusinessUpgradeForm, ProfileForm } from './ProfileForms';

type SheetName = 'profile' | 'notifications' | 'business' | 'signout';

const APPEARANCE_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

type RowProps = {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  onClick?: () => void;
  right?: React.ReactNode;
  divider?: boolean;
};

const ListRow: React.FC<RowProps> = ({ icon, title, subtitle, onClick, right, divider }) => {
  const cls = `w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors ${
    onClick ? 'hover:bg-slate-50 dark:hover:bg-slate-800/40 active:bg-slate-100 dark:active:bg-slate-800 cursor-pointer' : ''
  } ${divider ? 'border-b border-slate-200/80 dark:border-slate-800' : ''}`;

  const content = (
    <>
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-slate-500 dark:text-slate-400 shrink-0">{icon}</span>
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{title}</p>
          {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{subtitle}</p>}
        </div>
      </div>
      <div className="shrink-0">{right ?? (onClick ? <ChevronRight className="w-4 h-4 text-slate-400" /> : null)}</div>
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cls}>
        {content}
      </button>
    );
  }

  return <div className={cls}>{content}</div>;
};

export const AccountHomeMobile: React.FC = () => {
  const { user, account, isVendorAccount, logout } = useAuth();
  const { mode, setMode } = useAppearance();
  const navigate = useNavigate();
  // Short, single-purpose settings open as sheets; lists with their own navigation stay pages.
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const close = () => setSheet(null);

  const contactLine = user?.phone || user?.email || 'No contact information';
  const secondaryContact = user?.phone && user?.email ? user.email : null;

  return (
    <div className="space-y-3.5">
      <h1 className="text-xl font-bold tracking-tight">Account</h1>

      {/* Profile Summary Card */}
      <Card
        onClick={() => setSheet('profile')}
        className="p-4 flex items-center gap-3.5 cursor-pointer active:scale-[0.99] transition-transform"
      >
        <div className="w-16 h-16 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center overflow-hidden shrink-0 text-slate-500 dark:text-slate-300 font-bold text-lg">
          {user?.avatar_url ? (
            <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover" />
          ) : user?.name ? (
            abbreviateName(user.name)
          ) : (
            <User className="w-6 h-6" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="font-bold text-base truncate">{user?.name || 'Customer'}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{contactLine}</p>
          {secondaryContact && <p className="text-xs text-slate-400 truncate">{secondaryContact}</p>}
          {isVendorAccount && account?.name && <p className="text-xs text-slate-400 truncate">{account.name}</p>}
          <div className="mt-2 flex items-center justify-between gap-2">
            <Badge
              label={isVendorAccount ? 'Company account' : 'Personal account'}
              color={isVendorAccount ? 'indigo' : 'green'}
            />
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-500">
              Edit profile <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>
      </Card>

      {/* Your account */}
      <div className="space-y-1">
        <p className="px-1 text-xs font-semibold uppercase tracking-wider text-slate-500">Your account</p>
        <Card className="overflow-hidden">
          <ListRow
            icon={<CreditCard className="w-4 h-4" />}
            title="Billing & invoices"
            subtitle="Payment methods, receipts & balances"
            onClick={() => navigate('/account/invoices')}
            divider
          />
          <ListRow
            icon={<MapPin className="w-4 h-4" />}
            title="Address book"
            subtitle="Saved pickup & drop-off locations"
            onClick={() => navigate('/account/places')}
            divider
          />
          <ListRow
            icon={<FileText className="w-4 h-4" />}
            title="Documents"
            subtitle="Invoices, POD signatures & agreements"
            onClick={() => navigate('/account/documents')}
          />
        </Card>
      </div>

      {/* Business */}
      <div className="space-y-1">
        <p className="px-1 text-xs font-semibold uppercase tracking-wider text-slate-500">Business</p>
        <Card className="overflow-hidden">
          {isVendorAccount ? (
            <ListRow
              icon={<Users className="w-4 h-4" />}
              title="Team & personnel"
              subtitle="Manage dispatchers & roles"
              onClick={() => navigate('/account/team')}
            />
          ) : (
            <ListRow
              icon={<Building2 className="w-4 h-4" />}
              title="Switch to a company account"
              subtitle="Corporate billing & multi-user dispatch"
              onClick={() => setSheet('business')}
            />
          )}
        </Card>
      </div>

      {/* Preferences */}
      <div className="space-y-1">
        <p className="px-1 text-xs font-semibold uppercase tracking-wider text-slate-500">Preferences</p>
        <Card className="overflow-hidden">
          <ListRow
            icon={<Bell className="w-4 h-4" />}
            title="Notifications"
            subtitle="Delivery alerts & messages"
            onClick={() => setSheet('notifications')}
            divider
          />
          <ListRow
            icon={<Moon className="w-4 h-4" />}
            title="Appearance"
            right={
              <div className="inline-flex p-0.5 rounded bg-slate-100 dark:bg-slate-800">
                {APPEARANCE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setMode(opt.value)}
                    className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                      mode === opt.value
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            }
          />
        </Card>
      </div>

      {/* Support */}
      <div className="space-y-1">
        <p className="px-1 text-xs font-semibold uppercase tracking-wider text-slate-500">Support</p>
        <Card className="overflow-hidden">
          <ListRow
            icon={<LifeBuoy className="w-4 h-4" />}
            title="Customer support"
            subtitle="Open tickets, FAQs & customer care"
            onClick={() => navigate('/account/support')}
          />
        </Card>
      </div>

      {/* Sign out */}
      <button
        type="button"
        onClick={() => setSheet('signout')}
        className="w-full py-3 rounded border border-rose-500/25 bg-rose-500/10 text-rose-500 font-semibold text-sm flex items-center justify-center gap-2"
      >
        <LogOut className="w-4 h-4" />
        Sign out
      </button>

      <p className="text-center text-xs text-slate-500 tabular-nums" title="Version · commit · build date">
        Silica {APP_VERSION_LABEL}
      </p>

      <BottomSheet open={sheet === 'profile'} onClose={close} title="Edit profile">
        <ProfileForm compact onSaved={close} />
      </BottomSheet>

      <BottomSheet open={sheet === 'notifications'} onClose={close} title="Notifications" description="Choose which alerts you want to receive.">
        <NotificationPreferencesPanel plain />
      </BottomSheet>

      <BottomSheet
        open={sheet === 'business'}
        onClose={close}
        title="Switch to a company account"
        description="Turn this personal account into a business account."
      >
        <BusinessUpgradeForm showBenefits onDone={close} />
      </BottomSheet>

      <BottomSheet open={sheet === 'signout'} onClose={close} title="Sign out?" description="You can sign back in any time with your email or phone.">
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button type="button" onClick={close} className="py-3 rounded border border-slate-200 dark:border-slate-700 text-sm font-semibold">
            Cancel
          </button>
          <button
            type="button"
            onClick={logout}
            className="py-3 rounded bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      </BottomSheet>
    </div>
  );
};
