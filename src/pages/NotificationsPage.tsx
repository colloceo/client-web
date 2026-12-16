import React, { useEffect, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import useNotificationPreferences from '../hooks/use-notification-preferences';
import { useWebPush } from '../hooks/use-web-push';
import type { NotificationPreferences } from '../types/portal';
import { Card } from '../components/ui/Card';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';

const PREF_GROUPS: { title: string; items: { key: keyof NotificationPreferences; label: string }[] }[] = [
  {
    title: 'Orders',
    items: [
      { key: 'order_created', label: 'Order placed' },
      { key: 'order_dispatched', label: 'Driver assigned' },
      { key: 'order_delayed', label: 'Delivery delayed' },
      { key: 'driver_nearby', label: 'Driver arriving soon' },
      { key: 'order_delivered', label: 'Order delivered' },
    ],
  },
  {
    title: 'Billing & Documents',
    items: [
      { key: 'invoice_due', label: 'Invoice due' },
      { key: 'invoice_paid', label: 'Invoice paid' },
      { key: 'document_available', label: 'New document available' },
    ],
  },
  {
    title: 'Support',
    items: [{ key: 'ticket_updated', label: 'Support ticket replies' }],
  },
];

/** Notification switches, saved as they change. Used on the page and in the phone sheet. */
export const NotificationPreferencesPanel: React.FC<{ plain?: boolean }> = ({ plain = false }) => {
  const { getPreferences, savePreferences } = useNotificationPreferences();
  const push = useWebPush();
  const [prefs, setPrefs] = useState<NotificationPreferences>({});
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getPreferences()
      .then(setPrefs)
      .finally(() => setLoading(false));
  }, [getPreferences]);

  const toggle = async (key: keyof NotificationPreferences) => {
    const next = { ...prefs, [key]: !(prefs[key] ?? true) };
    setPrefs(next);
    setSaved(false);
    setFailed(false);
    try {
      await savePreferences(next);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      setFailed(true);
    }
  };

  if (loading) return <LoadingSpinner label="Loading notification preferences..." />;

  return (
    <div className={plain ? 'space-y-5' : 'sm:space-y-4'}>
      <Card className={plain ? 'p-4' : ''}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <Bell className="mt-0.5 w-4 h-4 shrink-0 text-indigo-500" />
            <div className="min-w-0">
              <p className="text-sm font-semibold">Browser push notifications</p>
              <p className="text-xs text-slate-500">
                {push.state === 'denied'
                  ? 'Blocked in browser settings. Allow notifications for this site to enable.'
                  : push.state === 'unavailable'
                    ? 'Not supported in this browser.'
                    : push.state === 'on'
                      ? 'Enabled on this device for order updates and messages.'
                      : 'Get instant alerts on this device when your order status changes.'}
              </p>
              {push.error && <p className="mt-1 text-xs text-rose-500">{push.error}</p>}
            </div>
          </div>
          {push.state === 'on' || push.state === 'off' ? (
            <button
              type="button"
              role="switch"
              aria-checked={push.state === 'on'}
              aria-label="Browser push notifications"
              disabled={push.busy}
              onClick={() => (push.state === 'on' ? void push.disable() : void push.enable())}
              className={`w-11 h-6 shrink-0 rounded-full transition-colors p-0.5 ${push.state === 'on' ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'}`}
            >
              <div className={`w-5 h-5 rounded-full bg-white transition-transform ${push.state === 'on' ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
          ) : null}
        </div>
      </Card>
      <p aria-live="polite" className={`min-h-4 text-right text-xs font-medium ${failed ? 'text-rose-500' : 'text-emerald-500'} ${plain ? '-mb-3' : 'sm:-mb-2'}`}>
        {failed ? "Couldn't save. Try again." : saved ? (
          <span className="inline-flex items-center gap-1">
            <Check className="w-3.5 h-3.5" /> Saved
          </span>
        ) : null}
      </p>
      {PREF_GROUPS.map((group) => {
        const body = (
          <>
            <h3 className="font-semibold text-xs sm:text-sm text-slate-500 uppercase tracking-wider">{group.title}</h3>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {group.items.map(({ key, label }) => {
                const enabled = prefs[key] ?? true;
                return (
                  <div key={String(key)} className="py-3 flex items-center justify-between gap-3">
                    <span className="text-sm font-medium">{label}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={label}
                      onClick={() => toggle(key)}
                      className={`w-11 h-6 shrink-0 rounded-full transition-colors p-0.5 ${enabled ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'}`}
                    >
                      <div className={`w-5 h-5 rounded-full bg-white transition-transform ${enabled ? 'translate-x-5' : 'translate-x-0'}`} />
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        );
        return plain ? (
          <section key={group.title} className="space-y-1">
            {body}
          </section>
        ) : (
          <Card flat key={group.title} className="px-4 py-4 sm:p-5 space-y-3">
            {body}
          </Card>
        );
      })}
    </div>
  );
};

export const NotificationsPage: React.FC = () => (
  <div className="space-y-6 max-w-3xl">
    <div>
      <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
        <Bell className="w-6 h-6 text-indigo-500" />
        Notifications
      </h1>
      <p className="text-sm text-slate-500 dark:text-slate-400">Choose which alerts you want to receive.</p>
    </div>
    <NotificationPreferencesPanel />
  </div>
);
