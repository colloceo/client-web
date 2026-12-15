export type AccountType = 'contact' | 'vendor';

export interface PortalUser {
  id?: string;
  uuid?: string;
  user_uuid?: string;
  name?: string;
  email?: string;
  phone?: string;
  avatar_url?: string;
  photo_url?: string;
  type?: string;
  email_verified_at?: string | null;
  [key: string]: any;
}

export interface PortalAccount {
  customer: PortalUser | Record<string, any>;
  account: Record<string, any>;
  accounts?: Record<string, any>[];
  account_type?: AccountType;
  [key: string]: any;
}

export interface GeoPoint {
  type: 'Point';
  coordinates: [number, number]; // [longitude, latitude]
}

export interface TrackerLifecycle {
  status?: string;
  mode?: 'unassigned' | 'dispatched' | 'pre_start' | 'active' | 'completed' | 'canceled';
  message?: string;
  is_terminal?: boolean;
  has_started?: boolean;
  show_live_eta?: boolean;
  show_start_eta?: boolean;
  start_at?: string;
}

export interface TrackerData {
  provider?: string;
  fallback_provider?: string;
  generated_at?: string;
  confidence?: string;
  warnings?: string[];
  driver?: { location: GeoPoint | null; location_age_seconds?: number; online?: boolean };
  progress?: {
    percentage?: number;
    completed_stops?: number;
    remaining_stops?: number;
    total_stops?: number;
    completed_distance_m?: number;
    remaining_distance_m?: number;
  };
  lifecycle?: TrackerLifecycle;
  stops?: Record<string, any>[];
  active_stop?: Record<string, any>;
  next_stop?: Record<string, any>;
  route?: { distance_m?: number; duration_s?: number; duration_in_traffic_s?: number; polyline?: string; coordinates?: any; legs?: any[] };
  eta?: {
    active_stop_seconds?: number;
    completion_seconds?: number;
    active_stop_at?: string;
    completion_at?: string;
    start_seconds?: number;
    start_at?: string;
  };
  insights?: { is_delayed?: boolean; delay_seconds?: number; is_location_stale?: boolean; is_off_route?: boolean };
  [key: string]: any;
}

export interface TrackingStatus {
  id?: string;
  status: string;
  code?: string;
  details?: string;
  complete?: boolean;
  city?: string;
  province?: string;
  postal_code?: string;
  country?: string;
  location?: GeoPoint;
  created_at: string;
}

export interface PortalPlace {
  id: string;
  uuid?: string;
  name?: string;
  address?: string;
  location?: GeoPoint;
  [key: string]: any;
}

export interface DriverAssigned {
  id: string;
  uuid?: string;
  user_uuid?: string;
  name?: string;
  phone?: string;
  photo_url?: string;
  location?: GeoPoint;
  [key: string]: any;
}

export interface PortalOrder {
  id: string;
  uuid?: string;
  status?: string;
  internal_id?: string;
  public_id?: string;
  tracking_number?: { tracking_number: string; qr_code?: string; barcode?: string };
  scheduled_at?: string | null;
  dispatched_at?: string | null;
  started_at?: string | null;
  created_at: string;
  payload?: { pickup?: PortalPlace; dropoff?: PortalPlace; waypoints?: PortalPlace[]; entities?: Record<string, any>[] };
  driver_assigned?: DriverAssigned;
  tracker_data?: TrackerData;
  tracking_statuses?: TrackingStatus[];
  eta?: TrackerData['eta'];
  transaction?: Record<string, any>;
  proofs?: Record<string, any>[];
  notes?: string;
  custom_field_values?: Record<string, any>[];
  files?: Record<string, any>[];
  [key: string]: any;
}

export interface OrdersSummary {
  active: number;
  completed: number;
  total: number;
}

export interface Invoice {
  id: string;
  uuid?: string;
  public_id?: string;
  status?: string;
  amount?: number;
  balance?: number;
  currency?: string;
  due_at?: string;
  paid_at?: string | null;
  line_items?: Record<string, any>[];
  [key: string]: any;
}

export interface InvoicesSummary {
  balance: number;
  currency: string;
  unpaid: number;
}

export type IssuePriority = 'low' | 'medium' | 'high' | 'critical' | 'scheduled_maintenance' | 'operational_suggestion';
export type IssueCategory = 'customer_complaint' | 'service_quality' | 'billing_discrepancies' | 'customer_communication' | 'order_errors';

export interface IssueComment {
  id: string;
  uuid?: string;
  content?: string;
  author?: PortalUser;
  is_author?: boolean;
  created_at: string;
  replies?: IssueComment[];
  [key: string]: any;
}

export interface Issue {
  id: string;
  uuid?: string;
  title: string;
  report?: string;
  priority?: IssuePriority;
  category?: IssueCategory;
  status?: string;
  order?: Pick<PortalOrder, 'id' | 'tracking_number'>;
  tags?: string[];
  comments?: IssueComment[];
  created_at: string;
  [key: string]: any;
}

export interface IssuesSummary {
  open: number;
  total: number;
}

export interface PortalDocument {
  id: string;
  uuid?: string;
  name?: string;
  url?: string;
  content_type?: string;
  order_uuid?: string;
  order_public_id?: string;
  order_tracking_number?: string;
  created_at: string;
  [key: string]: any;
}

export interface NotificationPreferences {
  order_created?: boolean;
  order_dispatched?: boolean;
  order_delayed?: boolean;
  driver_nearby?: boolean;
  order_delivered?: boolean;
  invoice_due?: boolean;
  invoice_paid?: boolean;
  ticket_updated?: boolean;
  document_available?: boolean;
  [key: string]: boolean | undefined;
}

export interface ServiceQuote {
  id: string;
  uuid?: string;
  amount?: number;
  currency?: string;
  service_name?: string;
  meta?: Record<string, any>;
  [key: string]: any;
}

export interface PendingAction {
  /** The server sends 'billing' or 'support'. */
  type: 'billing' | 'support' | 'invoice' | 'issue' | string;
  id?: string;
  title: string;
  subtitle?: string;
  description?: string;
  icon?: string;
  route?: string;
}

export interface ChatParticipant {
  id: string;
  uuid?: string;
  user_uuid?: string;
  name?: string;
  avatar_url?: string;
  is_online?: boolean;
  [key: string]: any;
}

export interface ChatMessage {
  id: string;
  sender?: string | { id: string; user_uuid?: string; name?: string };
  content?: string;
  attachments?: any[];
  created_at: string;
  [key: string]: any;
}

export interface ChatChannel {
  id: string;
  uuid?: string;
  name?: string;
  participants?: ChatParticipant[];
  chat_messages?: ChatMessage[];
  messages?: ChatMessage[];
  feed?: { type: string; data: any }[];
  unread_count?: number;
  [key: string]: any;
}
