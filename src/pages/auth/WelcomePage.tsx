import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, MapPin, MessageSquare, Receipt, Sun, Moon, Truck } from 'lucide-react';
import { useAppearance } from '../../contexts/AppearanceContext';
import { Card } from '../../components/ui/Card';
import { APP_VERSION_LABEL } from '../../utils/appVersion';

const BENEFITS = [
  {
    icon: MapPin,
    title: 'Real-Time Fleet Tracking',
    desc: 'Follow your shipments live on the map with accurate GPS coordinates and countdown ETAs.',
  },
  {
    icon: MessageSquare,
    title: 'Direct Courier Messaging',
    desc: 'Chat directly with assigned delivery drivers and dispatchers throughout transit.',
  },
  {
    icon: Receipt,
    title: 'Invoices & Waybills',
    desc: 'Access instant proof of delivery, downloadable manifest PDFs, and hassle-free payments.',
  },
];

export const WelcomePage: React.FC = () => {
  const { isDark, toggleTheme } = useAppearance();
  const navigate = useNavigate();

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center px-4 py-10 bg-slate-50 dark:bg-[#0b101b] relative">
      <button
        onClick={toggleTheme}
        aria-label="Toggle theme"
        className="absolute top-4 right-4 p-2.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
      >
        {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>

      <div className="w-full max-w-md flex flex-col gap-6">
        <div className="flex flex-col items-center text-center gap-3 pt-4">
          <div className="w-20 h-20 rounded-full bg-indigo-500/15 border border-slate-200 dark:border-slate-700 flex items-center justify-center mb-1">
            <Truck className="w-9 h-9 text-indigo-500" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">Silica</h1>
          <p className="text-[15px] leading-relaxed text-slate-500 dark:text-slate-400 max-w-[290px]">
            Fast, reliable courier delivery and freight management at your fingertips.
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          {BENEFITS.map(({ icon: Icon, title, desc }) => (
            <Card key={title} className="p-3.5 flex items-center gap-3">
              <div className="w-10 h-10 shrink-0 rounded bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-center">
                <Icon className="w-4 h-4 text-indigo-500" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-white">{title}</p>
                <p className="text-xs leading-4 text-slate-500 dark:text-slate-400 mt-0.5">{desc}</p>
              </div>
            </Card>
          ))}
        </div>

        <div className="flex flex-col gap-3.5 pt-2">
          <button
            onClick={() => navigate('/login')}
            className="w-full h-[54px] rounded bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-base flex items-center justify-center gap-2 transition-colors"
          >
            <span>Sign In or Register</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <p className="text-center text-[13px] text-slate-500 dark:text-slate-400">
            By signing in you agree to Silica's terms of service.
          </p>
          <p className="text-center text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">Silica {APP_VERSION_LABEL}</p>
        </div>
      </div>
    </div>
  );
};
