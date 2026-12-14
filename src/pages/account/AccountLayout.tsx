import React from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { User, MapPin, Users, Receipt, FileText, LifeBuoy, Bell, LogOut, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Card } from '../../components/ui/Card';
import { AccountHomeMobile } from './AccountHomeMobile';

const SUBROUTE_TITLES: Record<string, string> = {
  '/account/profile': 'Edit Profile',
  '/account/places': 'Address Book',
  '/account/team': 'Team & Personnel',
  '/account/invoices': 'Billing & Invoices',
  '/account/documents': 'Documents',
  '/account/support': 'Customer Support',
  '/account/notifications': 'Notifications',
};

export const AccountLayout: React.FC = () => {
  const { isVendorAccount, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isAccountRoot = location.pathname === '/account' || location.pathname === '/account/';
  const subTitle =
    Object.entries(SUBROUTE_TITLES).find(([prefix]) => location.pathname.startsWith(prefix))?.[1] ?? 'Account';

  const items = [
    { to: '/account', label: 'Profile', icon: User, end: true },
    { to: '/account/places', label: 'Address Book', icon: MapPin },
    ...(isVendorAccount ? [{ to: '/account/team', label: 'Team', icon: Users }] : []),
    { to: '/account/invoices', label: 'Billing & Invoices', icon: Receipt },
    { to: '/account/documents', label: 'Documents', icon: FileText },
    { to: '/account/support', label: 'Support', icon: LifeBuoy },
    { to: '/account/notifications', label: 'Notifications', icon: Bell },
  ];

  return (
    <>
      {/* Mobile View: native AccountHome list on /account, or sub-page with Back button */}
      <div className="lg:hidden">
        {isAccountRoot ? (
          <AccountHomeMobile />
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => navigate('/account')}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <h1 className="text-lg font-bold">{subTitle}</h1>
            </div>
            <Outlet />
          </div>
        )}
      </div>

      {/* Desktop View: persistent sidebar + panel */}
      <div className="hidden lg:block space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Account</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage your profile, saved places, billing, and support.
          </p>
        </div>

        <div className="grid grid-cols-12 gap-6">
          <Card className="col-span-3 p-2 h-fit">
            <nav className="flex flex-col gap-1">
              {items.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </NavLink>
              ))}
              <button
                onClick={logout}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-500 hover:bg-rose-500/10 whitespace-nowrap transition-colors mt-2"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Sign Out</span>
              </button>
            </nav>
          </Card>

          <div className="col-span-9 min-w-0">
            <Outlet />
          </div>
        </div>
      </div>
    </>
  );
};
