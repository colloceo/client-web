import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Search, Loader2, Check, ArrowRight, ArrowLeft } from 'lucide-react';
import useOrderConfigs, { OrderConfigOption } from '../hooks/use-order-configs';
import useAddressBook from '../hooks/use-address-book';
import useServiceQuotes from '../hooks/use-service-quotes';
import useOrders from '../hooks/use-orders';
import type { PortalPlace, ServiceQuote } from '../types/portal';
import { Card } from '../components/ui/Card';
import { OrderMap } from '../components/maps/OrderMap';
import { formatMoneyRaw } from '../utils/format';
import { resourceIdentifier } from '../utils/identifier';

type Step = 1 | 2 | 3;

const STEPS: { num: Step; label: string; short: string }[] = [
  { num: 1, label: 'Route', short: 'Route' },
  { num: 2, label: 'Service & Timing', short: 'Timing' },
  { num: 3, label: 'Review', short: 'Review' },
];

export const NewOrderPage: React.FC = () => {
  const { listOrderConfigs } = useOrderConfigs();
  const { getAddressBook, lookupPlace } = useAddressBook();
  const { getPreliminaryQuotes } = useServiceQuotes();
  const { createOrder } = useOrders();
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>(1);
  const [configs, setConfigs] = useState<OrderConfigOption[]>([]);
  const [selectedConfig, setSelectedConfig] = useState<string>('');
  const [savedPlaces, setSavedPlaces] = useState<PortalPlace[]>([]);

  const [pickup, setPickup] = useState<PortalPlace | null>(null);
  const [dropoff, setDropoff] = useState<PortalPlace | null>(null);
  const [pickupSearch, setPickupSearch] = useState('');
  const [dropoffSearch, setDropoffSearch] = useState('');
  const [pickupResults, setPickupResults] = useState<PortalPlace[]>([]);
  const [dropoffResults, setDropoffResults] = useState<PortalPlace[]>([]);

  const [scheduledAt, setScheduledAt] = useState('');
  const [notes, setNotes] = useState('');

  const [quotes, setQuotes] = useState<ServiceQuote[]>([]);
  const [selectedQuote, setSelectedQuote] = useState<string>('');
  const [loadingQuotes, setLoadingQuotes] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listOrderConfigs()
      .then((res) => {
        setConfigs(res);
        if (res[0]) setSelectedConfig(resourceIdentifier(res[0]) ?? res[0].key ?? '');
      })
      .catch(() => {});
    getAddressBook()
      .then((res) => setSavedPlaces(res.places ?? []))
      .catch(() => {});
  }, [listOrderConfigs, getAddressBook]);

  const handleLookup = async (which: 'pickup' | 'dropoff', q: string) => {
    if (which === 'pickup') setPickupSearch(q);
    else setDropoffSearch(q);
    if (q.trim().length < 3) {
      if (which === 'pickup') setPickupResults([]);
      else setDropoffResults([]);
      return;
    }
    const results = await lookupPlace(q).catch(() => []);
    if (which === 'pickup') setPickupResults(results);
    else setDropoffResults(results);
  };

  useEffect(() => {
    if (!pickup || !dropoff) {
      setQuotes([]);
      return;
    }
    let mounted = true;
    setLoadingQuotes(true);
    getPreliminaryQuotes({
      pickup: pickup.uuid ?? pickup.id ?? pickup,
      dropoff: dropoff.uuid ?? dropoff.id ?? dropoff,
      type: selectedConfig || undefined,
    })
      .then((res) => {
        if (mounted) {
          setQuotes(res);
          if (res[0]) setSelectedQuote(resourceIdentifier(res[0]) ?? '');
        }
      })
      .catch(() => {
        if (mounted) setQuotes([]);
      })
      .finally(() => {
        if (mounted) setLoadingQuotes(false);
      });
    return () => {
      mounted = false;
    };
  }, [pickup, dropoff, selectedConfig, getPreliminaryQuotes]);

  const handleSubmit = async () => {
    if (!pickup || !dropoff) {
      setError('Please select both pickup and dropoff locations.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const order = await createOrder({
        type: selectedConfig || undefined,
        pickup: resourceIdentifier(pickup) ?? pickup,
        dropoff: resourceIdentifier(dropoff) ?? dropoff,
        scheduled_at: scheduledAt || undefined,
        notes: notes.trim() || undefined,
        service_quote: selectedQuote || undefined,
      });
      navigate(`/orders/${resourceIdentifier(order)}`);
    } catch (err: any) {
      setError(err?.message || 'Failed to create order.');
    } finally {
      setSubmitting(false);
    }
  };

  const toLatLng = (p: PortalPlace | null) =>
    p?.location?.coordinates ? { lat: p.location.coordinates[1], lng: p.location.coordinates[0] } : null;

  const activeConfigObj = configs.find((c) => (resourceIdentifier(c) ?? c.key ?? c.name) === selectedConfig);
  const activeQuoteObj = quotes.find((q) => (resourceIdentifier(q) ?? '') === selectedQuote);
  const canProceedStep1 = !!pickup && !!dropoff;

  return (
    <div className="space-y-3 sm:space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">New Delivery</h1>
        <p className="hidden sm:block text-sm text-slate-500 dark:text-slate-400">
          Step {step} of 3 — {STEPS.find((s) => s.num === step)?.label}
        </p>
      </div>

      {/* Step Indicator */}
      <div className="grid grid-cols-3 gap-2">
        {STEPS.map(({ num, label, short }) => {
          const isCurrent = step === num;
          const isDone = step > num;
          const clickable = num === 1 || (num === 2 && canProceedStep1) || (num === 3 && canProceedStep1);
          return (
            <button
              key={num}
              type="button"
              disabled={!clickable}
              onClick={() => clickable && setStep(num)}
              aria-current={isCurrent ? 'step' : undefined}
              className={`px-2.5 py-2 rounded text-xs font-medium border text-left transition-colors flex items-center gap-1.5 sm:px-3 sm:gap-2 ${
                isCurrent
                  ? 'border-indigo-500 bg-indigo-600/15 text-indigo-600 dark:text-indigo-400'
                  : isDone
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'border-slate-200 dark:border-slate-800 text-slate-500 disabled:opacity-50'
              }`}
            >
              <span className="font-bold">{isDone ? '✓' : `${num}.`}</span>
              <span className="truncate sm:hidden">{short}</span>
              <span className="hidden truncate sm:inline">{label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-6">
        {/* Left Wizard Column */}
        <div className="lg:col-span-7 space-y-3 sm:space-y-4">
          {step === 1 && (
            <>
              {configs.length > 0 && (
                <Card className="p-4 sm:p-5 space-y-3">
                  <label className="block text-sm font-semibold">Order Type</label>
                  <div className="flex flex-wrap gap-2">
                    {configs.map((cfg) => {
                      const key = resourceIdentifier(cfg) ?? cfg.key ?? cfg.name;
                      return (
                        <button
                          type="button"
                          key={key}
                          onClick={() => setSelectedConfig(key)}
                          className={`px-3.5 py-2 rounded text-xs font-medium border transition-colors ${
                            selectedConfig === key
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {cfg.name}
                        </button>
                      );
                    })}
                  </div>
                </Card>
              )}

              <Card className="p-4 sm:p-5 space-y-4">
                {(['pickup', 'dropoff'] as const).map((which) => {
                  const current = which === 'pickup' ? pickup : dropoff;
                  const searchVal = which === 'pickup' ? pickupSearch : dropoffSearch;
                  const results = which === 'pickup' ? pickupResults : dropoffResults;
                  const setter = which === 'pickup' ? setPickup : setDropoff;
                  const clearResults = () => (which === 'pickup' ? setPickupResults([]) : setDropoffResults([]));

                  return (
                    <div key={which} className="space-y-2">
                      <label className="block text-sm font-semibold capitalize">{which} Location</label>
                      {current ? (
                        <div className="p-3 rounded bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <MapPin className="w-4 h-4 text-indigo-500 shrink-0" />
                            <span className="text-xs sm:text-sm font-medium truncate">{current.address || current.name}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setter(null)}
                            className="text-xs text-indigo-400 hover:underline shrink-0"
                          >
                            Change
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="relative">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={searchVal}
                              onChange={(e) => handleLookup(which, e.target.value)}
                              placeholder={`Search ${which} address...`}
                              className="w-full pl-10 pr-4 py-3 sm:py-2.5 rounded sm:rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                          </div>
                          {results.length > 0 && (
                            <div className="rounded border border-slate-200 dark:border-slate-700 divide-y divide-slate-200 dark:divide-slate-800 max-h-40 overflow-y-auto">
                              {results.map((r, i) => (
                                <button
                                  type="button"
                                  key={r.uuid ?? r.id ?? i}
                                  onClick={() => {
                                    setter(r);
                                    clearResults();
                                  }}
                                  className="w-full text-left px-3.5 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                                >
                                  <p className="font-medium">{r.name || r.address}</p>
                                  {r.address && <p className="text-slate-500 truncate">{r.address}</p>}
                                </button>
                              ))}
                            </div>
                          )}
                          {savedPlaces.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                              {savedPlaces.slice(0, 4).map((sp) => (
                                <button
                                  type="button"
                                  key={sp.uuid ?? sp.id}
                                  onClick={() => setter(sp)}
                                  className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-[11px] hover:bg-indigo-500/15 truncate max-w-full"
                                >
                                  {sp.name || sp.address}
                                </button>
                              ))}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </Card>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={!canProceedStep1}
                  onClick={() => setStep(2)}
                  className="w-full sm:w-auto px-5 py-2.5 rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center justify-center gap-2"
                >
                  <span>Next: Service & Timing</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <Card className="p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold text-base">Service Quotes</h2>
                  {loadingQuotes && <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />}
                </div>
                {quotes.length === 0 && !loadingQuotes ? (
                  <p className="text-xs text-slate-500">Standard dispatch pricing will apply.</p>
                ) : (
                  <div className="space-y-2">
                    {quotes.map((q) => {
                      const qid = resourceIdentifier(q) ?? '';
                      const active = selectedQuote === qid;
                      return (
                        <button
                          type="button"
                          key={qid}
                          onClick={() => setSelectedQuote(qid)}
                          className={`w-full p-3 rounded border text-left flex items-center justify-between transition-colors ${
                            active
                              ? 'border-indigo-500 bg-indigo-500/10'
                              : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            {active && <Check className="w-4 h-4 text-indigo-500" />}
                            <span className="text-sm font-medium">{q.service_name || 'Standard Delivery'}</span>
                          </div>
                          <span className="text-sm font-bold">{formatMoneyRaw(q.amount ?? 0, q.currency ?? 'KES')}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </Card>

              <Card className="p-4 sm:p-5 space-y-4">
                <div>
                  <label className="block text-sm font-semibold mb-1.5">Schedule Pickup (Optional)</label>
                  <input
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    className="w-full px-4 py-3 sm:py-2.5 rounded sm:rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-base sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5">Delivery Notes</label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Gate code, recipient instructions..."
                    className="w-full px-4 py-3 sm:py-2.5 rounded sm:rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-base sm:text-sm"
                  />
                </div>
              </Card>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2.5 rounded border border-slate-200 dark:border-slate-700 text-sm font-medium inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="flex-1 sm:flex-none px-5 py-2.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium inline-flex items-center justify-center gap-2"
                >
                  <span>Next: Review</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <Card className="p-4 sm:p-5 space-y-4">
                <h2 className="font-semibold text-base">Order Summary</h2>
                <div className="space-y-3 text-sm divide-y divide-slate-200 dark:divide-slate-800">
                  {activeConfigObj && (
                    <div className="flex justify-between pt-1">
                      <span className="text-slate-500">Order Type</span>
                      <span className="font-medium">{activeConfigObj.name}</span>
                    </div>
                  )}
                  <div className="pt-2.5">
                    <p className="text-xs text-slate-500">Pickup</p>
                    <p className="font-medium">{pickup?.name || pickup?.address}</p>
                  </div>
                  <div className="pt-2.5">
                    <p className="text-xs text-slate-500">Dropoff</p>
                    <p className="font-medium">{dropoff?.name || dropoff?.address}</p>
                  </div>
                  <div className="flex justify-between pt-2.5">
                    <span className="text-slate-500">Schedule</span>
                    <span className="font-medium">{scheduledAt ? new Date(scheduledAt).toLocaleString() : 'Immediate'}</span>
                  </div>
                  {activeQuoteObj && (
                    <div className="flex justify-between pt-2.5">
                      <span className="text-slate-500">Quote ({activeQuoteObj.service_name || 'Standard'})</span>
                      <span className="font-bold text-indigo-600 dark:text-indigo-400">
                        {formatMoneyRaw(activeQuoteObj.amount ?? 0, activeQuoteObj.currency ?? 'KES')}
                      </span>
                    </div>
                  )}
                  {notes && (
                    <div className="pt-2.5">
                      <p className="text-xs text-slate-500">Notes</p>
                      <p className="text-xs mt-0.5">{notes}</p>
                    </div>
                  )}
                </div>

                {error && (
                  <div className="p-3 rounded bg-rose-500/10 border border-rose-500/25 text-xs text-rose-500">{error}</div>
                )}
              </Card>

              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-4 py-2.5 rounded border border-slate-200 dark:border-slate-700 text-sm font-medium inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmit}
                  className="flex-1 sm:flex-none px-6 py-2.5 rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-sm inline-flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{submitting ? 'Creating Order...' : 'Place Delivery Order'}</span>
                </button>
              </div>
            </>
          )}
        </div>

        {/* Right Sticky Map Column (always visible on desktop, shown on Step 1 & 3 on mobile) */}
        <div className={`lg:col-span-5 ${step === 2 ? 'hidden lg:block' : 'block'}`}>
          <div className="lg:sticky lg:top-20">
            <OrderMap pickup={toLatLng(pickup)} dropoff={toLatLng(dropoff)} heightClass="h-52 sm:h-64 lg:h-96" />
          </div>
        </div>
      </div>
    </div>
  );
};
