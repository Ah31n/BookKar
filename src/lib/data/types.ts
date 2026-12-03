export type Role = "owner" | "admin";
export type BookingStatus = "pending" | "confirmed" | "cancelled" | "done";

export interface Session {
  email: string;
  role: Role;
  salonId: string | null;
}

export interface Salon {
  id: string;
  slug: string;
  name: string;
  area: string;
  address: string;
  phone: string;
  whatsapp_number: string;
  photo_color: string;
  accent_color: string;
  open_time: string;
  close_time: string;
  off_days: string[];
  closed_today: boolean;
  is_active: boolean;
  is_paid: boolean;
  paid_until: string | null;
  created_at: string;
}

export interface SalonCard extends Salon {
  services_count: number;
  from_price: number | null;
  categories: string[];
}

export interface Service {
  id: string;
  salon_id: string;
  name: string;
  price_pkr: number;
  duration_mins: number;
  category: string;
  is_active: boolean;
}

export interface Booking {
  id: string;
  salon_id: string;
  service_id: string | null;
  service_name: string;
  customer_name: string;
  customer_phone: string;
  notes: string;
  date: string;
  time_slot: string;
  status: BookingStatus;
  created_at: string;
}

export interface BookingWithSalon extends Booking {
  salon_name: string;
  salon_slug?: string;
}

export interface AdminLog {
  id: string;
  admin_action: string;
  salon_id: string | null;
  note: string;
  created_at: string;
}

export interface OwnerStats {
  today: number;
  week: number;
  pending: number;
}

export interface AdminStats {
  totalSalons: number;
  activeSalons: number;
  paidActiveSalons: number;
  bookingsThisMonth: number;
  monthlyRevenue: number;
  bookingsTrend: { date: string; count: number }[];
  topSalons: { name: string; c: number }[];
}

export interface SalonRow extends Salon {
  bookings_this_month: number;
}

export interface OwnerAccount {
  id: string; // salon_owners row id
  user_id: string;
  salon_id: string;
  role: string;
  email: string | null;
}

export interface SlotsInfo {
  booked: string[];
  closed: boolean;
  off_day: boolean;
  slots: string[];
}

export interface CreateBookingInput {
  salon_id: string;
  service_id: string;
  date: string;
  time_slot: string;
  customer_name: string;
  customer_phone: string;
  notes?: string;
}

export class DataError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export interface DataApi {
  // auth
  signIn(email: string, password: string): Promise<Session>;
  signOut(): Promise<void>;
  getSession(): Promise<Session | null>;

  // public
  listSalons(f?: { area?: string; category?: string }): Promise<SalonCard[]>;
  getSalonBySlug(slug: string): Promise<{ salon: Salon; services: Service[]; open: boolean }>;
  getSlots(salonId: string, date: string): Promise<SlotsInfo>;
  createBooking(input: CreateBookingInput): Promise<Booking>;

  // owner
  getOwnerSalon(): Promise<{ salon: Salon; stats: OwnerStats; today: string }>;
  listOwnerBookings(p: { date?: string; status?: string; search?: string; scope?: string }): Promise<Booking[]>;
  updateBookingStatus(id: string, status: BookingStatus): Promise<Booking>;
  listOwnerServices(): Promise<Service[]>;
  addService(s: { name: string; price_pkr: number; duration_mins: number; category: string }): Promise<Service>;
  updateService(id: string, patch: Partial<Service>): Promise<Service>;
  deleteService(id: string): Promise<void>;
  updateOwnerSalon(patch: Partial<Salon>): Promise<Salon>;

  // admin
  adminStats(): Promise<AdminStats>;
  adminListSalons(): Promise<SalonRow[]>;
  adminAddSalon(payload: Record<string, unknown>): Promise<Salon>;
  adminUpdateSalon(id: string, patch: Record<string, unknown>): Promise<void>;
  adminSetActive(id: string, active: boolean): Promise<void>;
  adminSetPaid(id: string, paid: boolean): Promise<void>;
  adminDeleteSalon(id: string): Promise<void>;
  adminListOwners(salonId: string): Promise<OwnerAccount[]>;
  adminCreateOwner(salonId: string, email: string, password: string): Promise<void>;
  adminResetOwnerPassword(userId: string, password: string): Promise<void>;
  adminRevokeOwner(rowId: string): Promise<void>;
  adminListServices(salonId: string): Promise<Service[]>;
  adminAddService(salonId: string, s: { name: string; price_pkr: number; duration_mins: number; category: string }): Promise<Service>;
  adminUpdateService(id: string, patch: Partial<Service>): Promise<void>;
  adminDeleteService(id: string): Promise<void>;
  adminRecentBookings(salonId?: string): Promise<BookingWithSalon[]>;
  adminLogs(): Promise<AdminLog[]>;
}
