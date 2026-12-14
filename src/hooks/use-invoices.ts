import { useCallback } from 'react';
import usePortal from './use-portal';
import { config } from '../utils/config';
import type { Invoice, InvoicesSummary } from '../types/portal';

const useInvoices = () => {
  const { get } = usePortal();

  const listInvoices = useCallback(
    (): Promise<Invoice[]> => get('invoices').then((data: any) => (Array.isArray(data) ? data : data?.data ?? data?.invoices ?? [])),
    [get]
  );

  const getInvoice = useCallback((id: string): Promise<Invoice> => get(`invoices/${id}`).then((data: any) => data?.invoice ?? data), [get]);

  const getSummary = useCallback((): Promise<InvoicesSummary & { available?: boolean }> => get('invoices/summary'), [get]);

  const invoicePaymentUrl = useCallback((invoice: Invoice) => {
    const origin = (config('PORTAL_ORIGIN', config('FLEETBASE_HOST', 'https://api.silica.ke')) as string).replace(/\/+$/, '');
    return `${origin}/~/invoice?id=${invoice.public_id ?? invoice.id}`;
  }, []);

  return { listInvoices, getInvoice, getSummary, invoicePaymentUrl };
};

export default useInvoices;
