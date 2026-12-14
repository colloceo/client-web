import { useCallback } from 'react';
import usePortal from './use-portal';
import type { ServiceQuote } from '../types/portal';

const useServiceQuotes = () => {
  const { post, get } = usePortal();

  const getPreliminaryQuotes = useCallback(
    (quoteRequest: Record<string, any>): Promise<ServiceQuote[]> =>
      post('service-quotes/preliminary', quoteRequest).then((data: any) => data?.service_quotes ?? []),
    [post]
  );

  const createCheckoutSession = useCallback(
    (quoteId: string, returnUri: string): Promise<{ clientSecret: string }> =>
      post('service-quotes/stripe-checkout-session', { service_quote: quoteId, uri: returnUri }),
    [post]
  );

  const getCheckoutSession = useCallback(
    (quoteId: string, checkoutSessionId: string): Promise<{ status: string; purchaseRate?: { uuid?: string; id?: string } }> =>
      get(`service-quotes/stripe-checkout-session?service_quote=${encodeURIComponent(quoteId)}&checkout_session_id=${encodeURIComponent(checkoutSessionId)}`),
    [get]
  );

  return { getPreliminaryQuotes, createCheckoutSession, getCheckoutSession };
};

export default useServiceQuotes;
