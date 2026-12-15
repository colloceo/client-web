import React, { useEffect, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import useNotificationPreferences from '../hooks/use-notification-preferences';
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

export const NotificationsPage: React.FC = () => {
  const { getPreferences, savePreferences } = useNotificationPreferences();
  const [prefs, setPrefs] = useState<NotificationPreferences>({});
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getPreferences()
      .then(setPrefs)
      .finally(() => setLoading(false));
  }, [getPreferences]);

  const toggle = async (key: keyof NotificationPreferences) => {
    const next = { ...prefs, [key]: !(prefs[key] ?? true) };
    setPrefs(next);
    setSaved(false);
    await savePreferences(next).catch(() => {});
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (loading) return <LoadingSpinner label="Loading notification preferences..." />;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Bell className="w-6 h-6 text-indigo-500" />
            Notifications
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Choose which alerts you want to receive.</p>
        </div>
        {saved && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-500">
            <Check className="w-3.5 h-3.5" /> Saved
          </span>
        )}
      </div>

      <div className="sm:space-y-4">
        {PREF_GROUPS.map((group) => (
          <Card flat key={group.title} className="px-4 py-4 sm:p-5 space-y-3">
            <h2 className="font-semibold text-sm text-slate-500 uppercase tracking-wider">{group.title}</h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {group.items.map(({ key, label }) => {
                const enabled = prefs[key] ?? true;
                return (
                  <div key={String(key)} className="py-3 flex items-center justify-between">
                    <span className="text-sm font-medium">{label}</span>
                    <button
                      type="button"
                      onClick={() => toggle(key)}
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
                        enabled ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full bg-white transition-transform ${
                          enabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
