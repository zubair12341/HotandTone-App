// ─── Auth ─────────────────────────────────────────────────────────────────────
export interface User {
  id:            number;
  name:          string;
  first_name:    string;
  email:         string;
  phone:         string;
  role:          'customer' | 'admin';
  waiver_signed: boolean;
  signature_url: string | null;
  created_at:    string;
}

// ─── Booking ─────────────────────────────────────────────────────────────────
export type BookingStatus = 'confirmed' | 'waitlisted' | 'cancelled' | 'none';
export type ClassType     = 'hot' | 'reformer' | 'cadillac';

export interface Trainer {
  id:    number | null;
  name:  string;
  photo: string | null;
}

export interface ClassSlot {
  id:               number;
  date:             string;
  start_time:       string;
  end_time:         string;
  time_range:       string;
  class_type:       ClassType;
  class_type_label: string;
  trainer:          Trainer;
  capacity:         number;
  confirmed_count:  number;
  available_spots:  number;
  is_full:          boolean;
  is_cancelled:     boolean;
  cancel_reason:    string | null;
  user_status:      BookingStatus;
  booking_id:       number | null;
  can_book:         boolean;
  can_cancel:       boolean;
}

export interface DaySlots {
  date:        string;
  day_label:   string;
  full_label:  string;
  is_today:    boolean;
  is_past:     boolean;
  slots:       ClassSlot[];
  slot_count:  number;
}

export interface WeekSlots {
  week_start: string;
  week_end:   string;
  prev_week:  string;
  next_week:  string;
  days:       DaySlots[];
}

export interface Booking {
  id:                number;
  status:            BookingStatus;
  waitlist_position: number | null;
  class_date:        string;
  class_date_label?: string;
  class_type:        ClassType;
  class_type_label:  string;
  cancelled_at:      string | null;
  slot:              {
    id:         number;
    start_time: string;
    end_time:   string;
    time_range: string;
    class_type: ClassType;
    trainer:    Trainer;
  } | null;
}

// ─── Subscriptions ────────────────────────────────────────────────────────────
export interface Plan {
  id:              number;
  name:            string;
  category:        string;
  type:            string;
  class_count:     number;
  price:           number;
  validity_days:   number | null;
  guest_passes:    number;
  is_membership:   boolean;
  is_intro_offer:  boolean;
  allowed_types:   ClassType[];
  notes:           string | null;
}

export interface UserSubscription {
  id:                  number;
  label:               string;
  status:              'active' | 'expired' | 'cancelled';
  is_membership:       boolean;
  is_free_credit:      boolean;
  is_unlimited:        boolean;
  classes_total:       number | null;
  classes_used:        number;
  classes_remaining:   number | null;
  start_date:          string | null;
  end_date:            string | null;
  renews_at:           string | null;
  cancels_at:          string | null;
  amount_paid:         number;
  currency:            string;
  cancel_request:      { requested_at: string; status: string; reason: string | null } | null;
  plan:                Plan | null;
}

export interface GuestPass {
  id:               number;
  relation:         'owned' | 'received';
  guest_name:       string | null;
  guest_email:      string;
  class_type:       string | null;
  class_type_label: string;
  is_used:          boolean;
  valid_until:      string | null;
  is_expired:       boolean;
  is_admin_assigned:boolean;
  admin_note:       string | null;
  subscription:     { id: number; name: string } | null;
  owner:            { name: string; email: string } | null;
  created_at:       string;
}

// ─── Events ──────────────────────────────────────────────────────────────────
export interface StudioEvent {
  id:                  number;
  name:                string;
  price:               number;
  price_formatted:     string;
  event_date:          string;
  event_date_label:    string;
  start_time:          string;
  end_time:            string;
  time_range:          string;
  capacity:            number | null;
  confirmed_count:     number;
  spots_left:          number | null;
  is_full:             boolean;
  is_past:             boolean;
  already_booked:      boolean;
  booking_id:          number | null;
  payment_status:      string | null;
  can_book:            boolean;
  cannot_book_reason:  string | null;
}

// ─── Dashboard ───────────────────────────────────────────────────────────────
export interface DashboardStats {
  total_bookings: number;
  upcoming:       number;
  active_passes:  number;
}

export interface PassSummary {
  id:           number;
  label:        string;
  remaining:    number | null;
  total:        number | null;
  is_unlimited: boolean;
  is_free:      boolean;
  expires_at:   string | null;
}

// ─── API Response wrapper ────────────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  status:  boolean;
  message: string;
  data?:   T;
}

export interface ApiError {
  status:  number;
  message: string;
  errors:  Record<string, string[]> | null;
}
