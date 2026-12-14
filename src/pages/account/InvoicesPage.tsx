import React, { useEffect, useState } from 'react';
import { Receipt, ExternalLink } from 'lucide-react';
import useInvoices from '../../hooks/use-invoices';
import type { Invoice } from '../../types/portal';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatMoneyRaw } from '../../utils/format';
import { resourceIdentifier } from '../../utils/identifier';

export const InvoicesPage: React.FC = () => {
  const { listInvoices, invoicePaymentUrl } = useInvoices();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listInvoices()
      .then(setInvoices)
      .catch(() => setInvoices([]))
      .finally(() => setLoading(false));
  }, [listInvoices]);

  if (loading) return <LoadingSpinner />;

  if (!invoices.length) {
    return (
      <Card>
        <EmptyState icon={<Receipt className="w-6 h-6" />} title="No invoices" description="Invoices for your orders will appear here." />
      </Card>
    );
  }

  return (
    <Card className="divide-y divide-slate-200 dark:divide-slate-800">
      {invoices.map((inv) => {
        const id = resourceIdentifier(inv);
        const isPaid = inv.status?.toLowerCase() === 'paid' || !!inv.paid_at;
        return (
          <div key={id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="font-semibold text-sm">Invoice #{inv.public_id || id}</span>
                <Badge label={inv.status || (isPaid ? 'Paid' : 'Unpaid')} status={inv.status || (isPaid ? 'paid' : 'unpaid')} />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Amount: {formatMoneyRaw(inv.amount ?? 0, inv.currency ?? 'KES')}
                {inv.due_at ? ` • Due ${new Date(inv.due_at).toLocaleDateString()}` : ''}
              </p>
            </div>
            {!isPaid && (
              <a
                href={invoicePaymentUrl(inv)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-medium self-start sm:self-auto"
              >
                Pay Invoice <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        );
      })}
    </Card>
  );
};
