import React from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  MessageSquare,
  User,
  Bell,
  Sun,
  Moon,
  LogOut,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useAppearance } from '../../contexts/AppearanceContext';
import { useSocketCluster } from '../../contexts/SocketClusterContext';
import { abbreviateName } from '../../utils/format';
import { InstallBanner } from './InstallBanner';
import { APP_VERSION_LABEL } from '../../utils/appVersion';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/orders', label: 'Orders', icon: Package },
  { to: '/new-order', label: 'New Order', icon: PlusCircle },
  { to: '/chat', label: 'Messages', icon: MessageSquare },
  { to: '/account', label: 'Account', icon: User },
];

export const AppShell: React.FC = () => {
  const { user, account, logout } = useAuth();
  const { isDark, toggleTheme } = useAppearance();
  const { connected } = useSocketCluster();
  const navigate = useNavigate();
  const location = useLocation();
  const isDashboard = location.pathname === '/';

  const logoSrc = isDark ? '/brand/silica-mark-light.svg' : '/brand/silica-mark.svg';

  return (
    <div className="min-h-[100dvh] flex bg-slate-50 dark:bg-[#0b101b] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0f1626] z-30">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200 dark:border-slate-800/80">
          <img src={logoSrc} alt="Silica" className="h-7 w-7" />
          <div className="flex flex-col">
            <span className="font-bold tracking-tight text-base leading-none">Silica</span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Customer Portal</span>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800/80 space-y-2">
          <div className="flex items-center justify-between px-3 py-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              {connected ? (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Live updates on</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-slate-400" />
                  <span>Connecting...</span>
                </>
              )}
            </span>
          </div>

          <div className="flex items-center gap-2.5 px-3 py-2 rounded bg-slate-100/80 dark:bg-slate-800/50">
            <div className="w-8 h-8 rounded-full bg-indigo-600 text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {abbreviateName(user?.name || user?.email || 'U')}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold truncate">{user?.name || 'Customer'}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {account?.name || user?.email || user?.phone}
              </p>
            </div>
            <button
              onClick={logout}
              title="Sign out"
              className="p-1.5 rounded text-slate-400 hover:text-rose-500 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Top Header: always on desktop, only on Dashboard on mobile */}
        <header
          className={`${
            isDashboard ? 'flex' : 'hidden lg:flex'
          } sticky top-0 z-20 h-14 lg:h-16 px-4 lg:px-8 items-center justify-between border-b border-slate-200 dark:border-slate-800/80 bg-white/85 dark:bg-[#0f1626]/85 backdrop-blur-md`}
        >
          <div className="flex items-center gap-2.5 lg:hidden">
            <img src={logoSrc} alt="Silica" className="h-6 w-6" />
            <span className="font-bold text-base">Silica</span>
          </div>

          <div className="hidden lg:block text-sm text-slate-500 dark:text-slate-400">
            Welcome back, <span className="font-medium text-slate-900 dark:text-white">{user?.name || 'Customer'}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/notifications')}
              aria-label="Notifications"
              className="p-2 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Bell className="w-5 h-5" />
            </button>
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {/* Page Body + Footer */}
        <main className="flex-1 flex flex-col px-2.5 pt-2.5 pb-20 sm:px-4 sm:pt-4 lg:p-8 max-w-7xl w-full mx-auto">
          <div className="flex-1">
            <Outlet />
          </div>

          <footer className="hidden lg:flex mt-8 pt-4 border-t border-slate-200 dark:border-slate-800/80 flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              © {new Date().getFullYear()} Silica • Customer Portal •{' '}
              <span className="tabular-nums" title="Version · commit · build date">{APP_VERSION_LABEL}</span>
            </span>
            <div className="flex items-center gap-4">
              <Link to="/orders" className="hover:text-slate-900 dark:hover:text-white">Orders</Link>
              <Link to="/account/support" className="hover:text-slate-900 dark:hover:text-white">Support</Link>
              <Link to="/notifications" className="hover:text-slate-900 dark:hover:text-white">Notifications</Link>
            </div>
          </footer>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0f1626]/95 backdrop-blur-md px-1 py-1.5 flex items-center justify-around">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-500 dark:text-slate-400'
              }`
            }
          >
            <Icon className="w-5 h-5" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <InstallBanner />
    </div>
  );
};
