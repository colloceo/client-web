import React, { useEffect, useState, useCallback } from 'react';
import { Users, Plus, Trash2 } from 'lucide-react';
import useAccount from '../../hooks/use-account';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { resourceIdentifier } from '../../utils/identifier';

export const TeamPage: React.FC = () => {
  const { listPersonnel, addPersonnel, removePersonnel } = useAccount();
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'admin' | 'member'>('member');

  const load = useCallback(() => {
    setLoading(true);
    listPersonnel()
      .then(setMembers)
      .finally(() => setLoading(false));
  }, [listPersonnel]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await addPersonnel({ name, email, phone, role, create_login: true });
    setName('');
    setEmail('');
    setPhone('');
    setShowAdd(false);
    load();
  };

  const handleRemove = async (member: any) => {
    const id = resourceIdentifier(member);
    if (!id || !window.confirm('Remove this team member?')) return;
    await removePersonnel(id);
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Team Members</h2>
        <button
          onClick={() => setShowAdd((s) => !s)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-medium"
        >
          <Plus className="w-4 h-4" /> Add Member
        </button>
      </div>

      {showAdd && (
        <Card className="p-5">
          <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-sm"
            />
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-sm"
            />
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone (optional)"
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-sm"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as 'admin' | 'member')}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-sm"
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <button type="button" onClick={() => setShowAdd(false)} className="px-3 py-1.5 text-xs text-slate-500">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-medium">
                Invite Member
              </button>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : !members.length ? (
        <Card>
          <EmptyState icon={<Users className="w-6 h-6" />} title="No team members" description="Invite colleagues to manage deliveries together." />
        </Card>
      ) : (
        <Card className="divide-y divide-slate-200 dark:divide-slate-800">
          {members.map((m) => (
            <div key={resourceIdentifier(m)} className="p-4 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-sm">{m.name}</p>
                  <Badge label={m.role || 'member'} color="indigo" />
                </div>
                <p className="text-xs text-slate-500">{m.email || m.phone}</p>
              </div>
              <button onClick={() => handleRemove(m)} className="text-slate-400 hover:text-rose-500 p-1.5">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
};
