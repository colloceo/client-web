import React, { useEffect, useState, useCallback } from 'react';
import { MapPin, Plus, Trash2, Loader2 } from 'lucide-react';
import useAddressBook from '../../hooks/use-address-book';
import type { PortalPlace } from '../../types/portal';
import { Card } from '../../components/ui/Card';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { resourceIdentifier } from '../../utils/identifier';

export const AddressBookPage: React.FC = () => {
  const { getAddressBook, createPlace, deletePlace } = useAddressBook();
  const [places, setPlaces] = useState<PortalPlace[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    getAddressBook()
      .then((res) => setPlaces(res.places ?? []))
      .finally(() => setLoading(false));
  }, [getAddressBook]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address.trim()) return;
    setSaving(true);
    try {
      await createPlace({ name: name.trim() || address.trim(), address: address.trim() });
      setName('');
      setAddress('');
      setShowAdd(false);
      load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (place: PortalPlace) => {
    const pid = resourceIdentifier(place);
    if (!pid || !window.confirm('Delete this saved place?')) return;
    await deletePlace(pid);
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Saved Places</h2>
        <button
          onClick={() => setShowAdd((s) => !s)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-medium"
        >
          <Plus className="w-4 h-4" /> Add Place
        </button>
      </div>

      {showAdd && (
        <Card className="p-5">
          <form onSubmit={handleCreate} className="space-y-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Label (e.g. Warehouse, Office)"
              className="w-full px-4 py-3 sm:py-2 rounded-2xl sm:rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-base sm:text-sm"
            />
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street address"
              className="w-full px-4 py-3 sm:py-2 rounded-2xl sm:rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-base sm:text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2.5 text-sm text-slate-500">
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-2xl sm:rounded-xl bg-indigo-600 text-white text-sm font-medium inline-flex items-center gap-1"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save Place
              </button>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : !places.length ? (
        <Card>
          <EmptyState icon={<MapPin className="w-6 h-6" />} title="No saved places" description="Save frequent pickup or dropoff addresses." />
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {places.map((p) => (
            <Card key={resourceIdentifier(p)} className="p-4 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <MapPin className="w-4 h-4 text-indigo-500 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate">{p.name || 'Saved Place'}</p>
                  <p className="text-xs text-slate-500 truncate">{p.address}</p>
                </div>
              </div>
              <button onClick={() => handleDelete(p)} className="text-slate-400 hover:text-rose-500 p-1">
                <Trash2 className="w-4 h-4" />
              </button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
