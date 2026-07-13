export type BookingStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "paid"
  | "cancelled"
  | "completed";

export type Profile = {
  id: string;
  full_name: string | null;
  stripe_account_id: string | null;
  stripe_customer_id: string | null;
  created_at: string;
};

export type Bike = {
  id: string;
  owner_id: string;
  title: string;
  description: string | null;
  photo_url: string | null;
  price_per_day_cents: number;
  location: string;
  is_active: boolean;
  created_at: string;
};

export type Booking = {
  id: string;
  bike_id: string;
  renter_id: string;
  start_date: string;
  end_date: string;
  status: BookingStatus;
  total_price_cents: number;
  stripe_checkout_session_id: string | null;
  created_at: string;
};

export type Message = {
  id: string;
  booking_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

export type DamageReportStatus = "reported" | "disputed" | "resolved";

export type DamageReport = {
  id: string;
  booking_id: string;
  reported_by: string;
  description: string;
  estimated_cost_cents: number | null;
  photo_url: string | null;
  status: DamageReportStatus;
  created_at: string;
};
