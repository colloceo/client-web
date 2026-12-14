import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { User, MapPin, Users, Receipt, FileText, LifeBuoy, Bell, LogOut } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Card } from '../../components/ui/Card';

export const AccountLayout: React.FC = () => {
  const { isVendorAccount, logout } = useAuth();

  const items = [
    { to: '/account', label: 'Profile', icon: User, end: true },
    { to: '/account/places', label: 'Places', icon: MapPin },
    ...(isVendorAccount ? [{ to: '/account/team', label: 'Team', icon: Users }] : []),
    { to: '/account/invoices', label: 'Billing', icon: Receipt },
    { to: '/account/documents', label: 'Docs', icon: FileText },
    { to: '/account/support', label: 'Support', icon: LifeBuoy },
    { to: '/account/notifications', label: 'Alerts', icon: Bell },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Account</h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Manage your profile, saved places, billing, and support.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        <Card className="lg:col-span-3 p-2 h-fit">
          <nav className="flex flex-wrap lg:flex-col gap-1.5 lg:gap-1">
            {items.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 sm:gap-2.5 px-3 py-2 lg:px-3.5 lg:py-2.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 bg-slate-100/70 dark:bg-slate-800/50 lg:bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
            <button
              onClick={logout}
              className="flex items-center gap-1.5 sm:gap-2.5 px-3 py-2 lg:px-3.5 lg:py-2.5 rounded-xl text-xs sm:text-sm font-medium text-rose-500 bg-rose-500/5 lg:bg-transparent hover:bg-rose-500/10 whitespace-nowrap transition-colors lg:mt-2"
            >
              <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Sign Out</span>
            </button>
          </nav>
        </Card>

        <div className="lg:col-span-9 min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
};
