import React, { useEffect, useState } from 'react';
import { FileText, Download } from 'lucide-react';
import useDocuments from '../../hooks/use-documents';
import type { PortalDocument } from '../../types/portal';
import { Card } from '../../components/ui/Card';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { EmptyState } from '../../components/ui/EmptyState';

export const DocumentsPage: React.FC = () => {
  const { listDocuments } = useDocuments();
  const [docs, setDocs] = useState<PortalDocument[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listDocuments()
      .then(setDocs)
      .catch(() => setDocs([]))
      .finally(() => setLoading(false));
  }, [listDocuments]);

  if (loading) return <LoadingSpinner />;

  if (!docs.length) {
    return (
      <Card>
        <EmptyState icon={<FileText className="w-6 h-6" />} title="No documents" description="Proofs of delivery, labels, and receipts appear here." />
      </Card>
    );
  }

  return (
    <Card className="divide-y divide-slate-200 dark:divide-slate-800">
      {docs.map((doc) => (
        <div key={doc.uuid ?? doc.id} className="p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-semibold text-sm truncate">{doc.name || 'Document'}</p>
            <p className="text-xs text-slate-500">
              {doc.order_tracking_number ? `Order #${doc.order_tracking_number} • ` : ''}
              {new Date(doc.created_at).toLocaleDateString()}
            </p>
          </div>
          {doc.url && (
            <a
              href={doc.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Download className="w-3.5 h-3.5" /> Download
            </a>
          )}
        </div>
      ))}
    </Card>
  );
};
