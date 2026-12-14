import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Search, Loader2, Check, Sparkles } from 'lucide-react';
import useOrderConfigs, { OrderConfigOption } from '../hooks/use-order-configs';
import useAddressBook from '../hooks/use-address-book';
import useServiceQuotes from '../hooks/use-service-quotes';
import useOrders from '../hooks/use-orders';
import type { PortalPlace, ServiceQuote } from '../types/portal';
import { Card } from '../components/ui/Card';
import { OrderMap } from '../components/maps/OrderMap';
import { formatMoneyRaw } from '../utils/format';
import { resourceIdentifier } from '../utils/identifier';

export const NewOrderPage: React.FC = () => {
  const { listOrderConfigs } = useOrderConfigs();
  const { getAddressBook, lookupPlace } = useAddressBook();
  const { getPreliminaryQuotes } = useServiceQuotes();
  const { createOrder } = useOrders();
  const navigate = useNavigate();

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">New Delivery</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Select pickup, dropoff, and service level.</p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Form Column */}
        <div className="lg:col-span-7 space-y-5">
          {configs.length > 0 && (
            <Card className="p-5 space-y-3">
              <label className="block text-sm font-semibold">Order Type</label>
              <div className="flex flex-wrap gap-2">
                {configs.map((cfg) => {
                  const key = resourceIdentifier(cfg) ?? cfg.key ?? cfg.name;
                  return (
                    <button
                      type="button"
                      key={key}
                      onClick={() => setSelectedConfig(key)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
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

          {/* Pickup & Dropoff */}
          <Card className="p-5 space-y-5">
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
                    <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-between">
                      <div className="flex items-center gap-2 min-w-0">
                        <MapPin className="w-4 h-4 text-indigo-500 shrink-0" />
                        <span className="text-sm font-medium truncate">{current.address || current.name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setter(null)}
                        className="text-xs text-indigo-500 hover:underline ml-2 shrink-0"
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
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                      {results.length > 0 && (
                        <div className="rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-200 dark:divide-slate-800 max-h-44 overflow-y-auto">
                          {results.map((r, i) => (
                            <button
                              type="button"
                              key={r.uuid ?? r.id ?? i}
                              onClick={() => {
                                setter(r);
                                clearResults();
                              }}
                              className="w-full text-left px-3.5 py-2.5 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <p className="font-medium">{r.name || r.address}</p>
                              {r.address && <p className="text-slate-500 truncate">{r.address}</p>}
                            </button>
                          ))}
                        </div>
                      )}
                      {savedPlaces.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {savedPlaces.slice(0, 5).map((sp) => (
                            <button
                              type="button"
                              key={sp.uuid ?? sp.id}
                              onClick={() => setter(sp)}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] hover:bg-indigo-500/15"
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

          <Card className="p-5 space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-1.5">Schedule Pickup (Optional)</label>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5">Delivery Notes</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Gate code, recipient instructions..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-sm"
              />
            </div>
          </Card>
        </div>

        {/* Right Sticky Map & Quotes Column */}
        <div className="lg:col-span-5 space-y-5">
          <div className="lg:sticky lg:top-20 space-y-5">
            <OrderMap pickup={toLatLng(pickup)} dropoff={toLatLng(dropoff)} heightClass="h-64" />

            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-base flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-500" /> Service Quotes
                </h2>
                {loadingQuotes && <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />}
              </div>

              {!pickup || !dropoff ? (
                <p className="text-xs text-slate-500">Select pickup and dropoff to fetch live quotes.</p>
              ) : quotes.length === 0 && !loadingQuotes ? (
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
                        className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-colors ${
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

              {error && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-500">{error}</div>
              )}

              <button
                type="submit"
                disabled={submitting || !pickup || !dropoff}
                className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span>{submitting ? 'Creating Order...' : 'Place Delivery Order'}</span>
              </button>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
};
