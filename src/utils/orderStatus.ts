import { titleize, getColorFromStatus } from './format';
import { resourceIdentifier } from './identifier';
import type { PortalOrder, TrackerData } from '../types/portal';

export { getColorFromStatus };

export function orderIdentifier(order?: Partial<PortalOrder> | null): string | undefined {
  return resourceIdentifier(order);
}

export const STATUS_LABELS: Record<string, string> = {
  created: 'Order placed',
  pending: 'Order placed',
  accepted: 'Confirmed',
  preparing: 'Being prepared',
  pickup_ready: 'Ready for pickup',
  dispatched: 'Driver assigned',
  driver_assigned: 'Driver assigned',
  assigned: 'Driver assigned',
  en_route_to_pickup: 'Driver heading to pickup',
  driver_enroute_to_store: 'Driver heading to pickup',
  picked_up: 'Picked up',
  driver_picked_up: 'Driver has your package',
  started: 'On the way',
  enroute: 'On the way',
  driver_enroute: 'On the way',
  en_route: 'On the way',
  en_route_to_dropoff: 'On the way',
  in_progress: 'On the way',
  almost_arriving: 'Almost there',
  arriving: 'Almost there',
  arrived: 'Driver has arrived',
  completed: 'Delivered',
  delivered: 'Delivered',
  canceled: 'Canceled',
  cancelled: 'Canceled',
  order_canceled: 'Canceled',
  failed: 'Delivery failed',
  incomplete: 'Not completed',
};

export function statusLabel(status?: string | null): string {
  if (!status) return 'Pending';
  return STATUS_LABELS[status.toLowerCase()] ?? titleize(status);
}

const ARRIVING_THRESHOLD_SECONDS = 3 * 60;

export function isAlmostArriving(order?: PortalOrder | null, trackerData?: TrackerData | null): boolean {
  const mode = trackerData?.lifecycle?.mode;
  const etaSeconds = trackerData?.eta?.completion_seconds ?? order?.eta?.completion_seconds;
  return mode === 'active' && typeof etaSeconds === 'number' && etaSeconds >= 0 && etaSeconds <= ARRIVING_THRESHOLD_SECONDS;
}

export function stageLabel(order?: PortalOrder | null, trackerData?: TrackerData | null): string {
  if (isAlmostArriving(order, trackerData)) return STATUS_LABELS.almost_arriving;

  const mode = trackerData?.lifecycle?.mode;
  switch (mode) {
    case 'unassigned':
      return STATUS_LABELS.created;
    case 'dispatched':
    case 'pre_start':
      return STATUS_LABELS.dispatched;
    case 'active':
      return STATUS_LABELS.enroute;
    case 'completed':
      return STATUS_LABELS.completed;
    case 'canceled':
      return STATUS_LABELS.canceled;
    default:
      return statusLabel(order?.status);
  }
}

const NOT_STARTED_STATUSES = ['created', 'pending', 'accepted', 'preparing', 'pickup_ready', 'dispatched', 'assigned', 'driver_assigned'];

export function canChangeDelivery(order?: PortalOrder | null): boolean {
  const status = order?.status?.toLowerCase();
  const mode = order?.tracker_data?.lifecycle?.mode;
  return !!status && NOT_STARTED_STATUSES.includes(status) && mode !== 'active' && mode !== 'completed' && mode !== 'canceled';
}

export const TERMINAL_STATUSES = ['completed', 'canceled', 'cancelled', 'delivered', 'rejected', 'failed'];

export function isTerminalStatus(status?: string | null): boolean {
  return !!status && TERMINAL_STATUSES.includes(status.toLowerCase());
}

export const CANCELED_STATUSES = ['canceled', 'cancelled', 'rejected', 'failed'];

export function isCanceledStatus(status?: string | null): boolean {
  return !!status && CANCELED_STATUSES.includes(status.toLowerCase());
}
