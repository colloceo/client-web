import { portalRequest } from './api';

const SEND_TIMEOUT_MS = 25000;

export type TwoFaSession = {
  token: string;
  clientToken: string;
};

export async function requestCode(identity: string): Promise<TwoFaSession> {
  const checkResponse = await portalRequest(`two-fa/check?identity=${encodeURIComponent(identity)}`, { method: 'GET' });
  const token = checkResponse?.twoFaSession;
  if (!token) {
    throw new Error('Unable to start a login session for that identity.');
  }

  const validateResponse = await portalRequest('two-fa/validate', {
    method: 'POST',
    body: { token, identity },
    timeoutMs: SEND_TIMEOUT_MS,
  });
  if (validateResponse?.expired) {
    throw new Error('This verification session expired. Try again.');
  }
  const clientToken = validateResponse?.clientToken;
  if (!clientToken) {
    throw new Error('Failed to send a verification code.');
  }

  return { token, clientToken };
}

export async function revalidate(identity: string, token: string, clientToken: string): Promise<{ expired: boolean }> {
  const response = await portalRequest('two-fa/validate', {
    method: 'POST',
    body: { token, identity, clientToken },
  });
  return { expired: !!response?.expired };
}

export async function verifyCode(identity: string, token: string, clientToken: string, code: string): Promise<{ authToken: string }> {
  const response = await portalRequest('two-fa/verify', {
    method: 'POST',
    body: { code, token, clientToken },
  });
  if (!response?.authToken) {
    throw new Error('Verification succeeded but no session token was returned.');
  }
  return { authToken: response.authToken };
}

export async function resendCode(identity: string, token: string): Promise<{ clientToken: string }> {
  const response = await portalRequest('two-fa/resend', {
    method: 'POST',
    body: { identity, token },
    timeoutMs: SEND_TIMEOUT_MS,
  });
  if (!response?.clientToken) {
    throw new Error('Failed to resend the code.');
  }
  return { clientToken: response.clientToken };
}

export async function invalidateSession(identity: string, token: string): Promise<void> {
  await portalRequest('two-fa/invalidate', { method: 'POST', body: { identity, token } });
}
