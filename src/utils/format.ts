import { format as formatDate, isToday, isYesterday } from 'date-fns';

export function abbreviateName(name?: string | null, length: 2 | 3 = 2): string {
  if (typeof name !== 'string' || name.trim() === '') return '-';
  const trimmed = name.trim();
  if (trimmed.length <= length) return trimmed.toUpperCase();

  const parts = trimmed.split(/\s+/);
  let abbreviation = '';
  if (parts.length > 1) {
    for (const part of parts) {
      if (abbreviation.length < length) abbreviation += part[0]?.toUpperCase() ?? '';
    }
  } else {
    abbreviation = trimmed.slice(0, length).toUpperCase();
  }
  return abbreviation.slice(0, length).padEnd(length, abbreviation[0] || '');
}

export function formatWhatsAppTimestamp(date: Date): string {
  if (isToday(date)) return formatDate(date, 'HH:mm');
  if (isYesterday(date)) return 'Yesterday';
  return formatDate(date, 'dd/MM/yyyy');
}

export function formatDayDivider(date: Date): string {
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  return formatDate(date, 'EEEE, MMM d');
}

export function formatMessageTime(date: Date): string {
  return formatDate(date, 'HH:mm');
}

export function titleize(str?: string | null, separator = ' '): string {
  if (!str) return '';
  const spaced = str
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]+/g, ' ')
    .trim();
  const words = spaced.split(/\s+/).map((word) => capitalize(word.toLowerCase()));
  return words.join(separator);
}

export function capitalize(str: string): string {
  if (!str.length) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function formatCurrency(amount?: number | null, currency = 'KES'): string {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return `${currency} 0.00`;
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: currency || 'KES',
    minimumFractionDigits: 2,
  }).format(amount / 100 >= 1 && Number.isInteger(amount) ? amount / 100 : amount);
}

export function formatMoneyRaw(amount?: number | null, currency = 'KES'): string {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return `${currency} 0.00`;
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function formatEta(seconds?: number | null): string {
  if (typeof seconds !== 'number' || seconds < 0) return '—';
  if (seconds < 60) return '< 1 min';
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}

export function getColorFromStatus(status?: string | null): 'green' | 'indigo' | 'amber' | 'red' | 'slate' {
  const s = status?.toLowerCase();
  switch (s) {
    case 'live':
    case 'success':
    case 'operational':
    case 'active':
    case 'completed':
    case 'order_completed':
    case 'pickup_ready':
    case 'delivered':
    case 'arrived':
    case 'paid':
    case 'resolved':
      return 'green';
    case 'dispatched':
    case 'assigned':
    case 'driver_assigned':
    case 'enroute':
    case 'en_route':
    case 'started':
    case 'in_progress':
      return 'indigo';
    case 'pending':
    case 'created':
    case 'preparing':
    case 'accepted':
    case 'unpaid':
    case 'open':
      return 'amber';
    case 'canceled':
    case 'cancelled':
    case 'order_canceled':
    case 'failed':
    case 'rejected':
    case 'overdue':
    case 'critical':
      return 'red';
    default:
      return 'slate';
  }
}
