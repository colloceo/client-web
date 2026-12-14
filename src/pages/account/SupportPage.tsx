import React, { useEffect, useState, useCallback } from 'react';
import { LifeBuoy, Plus, Send } from 'lucide-react';
import useIssues from '../../hooks/use-issues';
import type { Issue, IssueComment, IssuePriority } from '../../types/portal';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { resourceIdentifier } from '../../utils/identifier';

export const SupportPage: React.FC = () => {
  const { listIssues, createIssue, getComments, addComment } = useIssues();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Issue | null>(null);
  const [comments, setComments] = useState<IssueComment[]>([]);
  const [reply, setReply] = useState('');

  const [showNew, setShowNew] = useState(false);
  const [title, setTitle] = useState('');
  const [report, setReport] = useState('');
  const [priority, setPriority] = useState<IssuePriority>('medium');

  const load = useCallback(() => {
    setLoading(true);
    listIssues()
      .then(setIssues)
      .finally(() => setLoading(false));
  }, [listIssues]);

  useEffect(() => {
    load();
  }, [load]);

  const openIssue = async (issue: Issue) => {
    setSelected(issue);
    const id = resourceIdentifier(issue);
    if (id) {
      const res = await getComments(id).catch(() => []);
      setComments(res);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await createIssue({ title, report, priority });
    setTitle('');
    setReport('');
    setShowNew(false);
    load();
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = resourceIdentifier(selected);
    if (!id || !reply.trim()) return;
    const c = await addComment(id, reply.trim());
    setComments((prev) => [...prev, c]);
    setReply('');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Support Tickets</h2>
        <button
          onClick={() => setShowNew((s) => !s)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-medium"
        >
          <Plus className="w-4 h-4" /> New Ticket
        </button>
      </div>

      {showNew && (
        <Card className="p-5">
          <form onSubmit={handleCreate} className="space-y-3">
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Subject"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-sm"
            />
            <textarea
              required
              rows={3}
              value={report}
              onChange={(e) => setReport(e.target.value)}
              placeholder="Describe the issue..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-sm"
            />
            <div className="flex items-center justify-between">
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as IssuePriority)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-xs"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
              <button type="submit" className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-medium">
                Submit Ticket
              </button>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : !issues.length ? (
        <Card>
          <EmptyState icon={<LifeBuoy className="w-6 h-6" />} title="No support tickets" description="Need help with an order? Open a ticket above." />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className={`${selected ? 'hidden md:block' : 'block'} divide-y divide-slate-200 dark:divide-slate-800 h-fit`}>
            {issues.map((iss) => (
              <button
                key={resourceIdentifier(iss)}
                onClick={() => openIssue(iss)}
                className={`w-full p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                  resourceIdentifier(selected) === resourceIdentifier(iss) ? 'bg-indigo-500/10' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm truncate">{iss.title}</span>
                  <Badge label={iss.status || 'open'} status={iss.status || 'open'} />
                </div>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{iss.report}</p>
              </button>
            ))}
          </Card>

          {selected && (
            <Card className="p-4 sm:p-5 space-y-4">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="md:hidden text-xs font-medium text-indigo-500 hover:underline"
              >
                ← All tickets
              </button>
              <div>
                <h3 className="font-semibold text-base">{selected.title}</h3>
                <p className="text-xs text-slate-500 mt-1">{selected.report}</p>
              </div>
              <div className="space-y-2.5 max-h-64 overflow-y-auto border-t border-slate-200 dark:border-slate-800 pt-3">
                {comments.map((c) => (
                  <div key={resourceIdentifier(c)} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 text-xs">
                    <p className="font-semibold">{c.author?.name || 'Support'}</p>
                    <p className="mt-1">{c.content}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={handleReply} className="flex gap-2">
                <input
                  type="text"
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Write a reply..."
                  className="flex-1 px-3.5 py-2.5 rounded-2xl sm:rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-base sm:text-xs"
                />
                <button type="submit" className="px-3.5 py-2.5 rounded-2xl sm:rounded-xl bg-indigo-600 text-white">
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};
