// Data layer implementation #2: Supabase (PostgreSQL + Auth + RLS).
// All access rules are enforced server-side by supabase/schema.sql.
import { createClient } from "@supabase/supabase-js";
import { DataError, type DataApi, type OwnerAccount, type Service, type Session } from "./types";
import { addDays, todayK, weekday, WEEKDAYS, slotsFor, karachiNow } from "../time";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

// createClient throws when called without a URL — only build the client when
// real env vars exist. In local mode this module is loaded but never used
// (see src/lib/data/index.ts), so a null client here is safe.
const supabase = url && key
  ? createClient(url, key, {
      auth: { persistSession: true, autoRefreshToken: true },
    })
  : null;

function client() {
  if (!supabase) throw new DataError("NO_BACKEND", "Supabase is not configured — set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY");
  return supabase;
}

function boom(e: { message: string; code?: string } | null): never {
  const code = e?.code === "23505" ? "SLOT_TAKEN" : "DB";
  const msg =
    code === "SLOT_TAKEN"
      ? "That slot was just booked. Please pick another."
      : (e?.message || "Something went wrong").replace(/^new row violates row-level security policy.*$/i, "This booking is not allowed (salon paused, past date/time, or out of range).");
  throw new DataError(code, msg);
}

async function profileFromUser(user: { id: string; email?: string }): Promise<Session | null> {
  const { data, error } = await client()
    .from("salon_owners")
    .select("role, salon_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) boom(error);
  if (!data) return null;
  return { email: user.email || "", role: data.role === "admin" ? "admin" : "owner", salonId: data.salon_id ?? null };
}

// calls the admin-auth edge function with the admin's session JWT (server
// verifies the caller is an admin before touching auth)
async function invokeAdminAuth(payload: Record<string, unknown>): Promise<any> {
  const c = client();
  const { data: sessData } = await c.auth.getSession();
  const token = sessData?.session?.access_token;
  const res = await fetch(`${url}/functions/v1/admin-auth`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      apikey: key!,
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) boom({ message: json?.error || `admin-auth failed (${res.status})` });
  return json;
}

export const supabaseImpl: DataApi = {
  async signIn(email, password) {
    const { data, error } = await client().auth.signInWithPassword({ email, password });
    if (error || !data.user) throw new DataError("BAD_CREDENTIALS", error?.message || "Wrong email or password");
    const s = await profileFromUser(data.user);
    if (!s) {
      await client().auth.signOut();
      throw new DataError("NO_ROLE", "This account is not linked to a salon or admin role");
    }
    return s;
  },
  async signOut() {
    await client().auth.signOut();
  },
  async getSession() {
    const { data } = await client().auth.getUser();
    if (!data.user) return null;
    try {
      return await profileFromUser(data.user);
    } catch {
      return null;
    }
  },

  async listSalons(f) {
    const { data: salons, error } = await client()
      .from("salons")
      .select("*")
      .eq("is_active", true)
      .order("created_at");
    if (error) boom(error);
    const ids = (salons || []).map((s: any) => s.id);
    let services: any[] = [];
    if (ids.length) {
      const r = await client().from("services").select("*").eq("is_active", true).in("salon_id", ids);
      if (r.error) boom(r.error);
      services = r.data || [];
    }
    let out = (salons || []).map((s: any) => {
      const svc = services.filter((x) => x.salon_id === s.id);
      return {
        ...s,
        off_days: s.off_days || [],
        services_count: svc.length,
        from_price: svc.length ? Math.min(...svc.map((x) => x.price_pkr)) : null,
        categories: [...new Set(svc.map((x) => x.category))],
      };
    });
    if (f?.area) out = out.filter((s: any) => s.area === f.area);
    if (f?.category) out = out.filter((s: any) => s.categories.includes(f.category!));
    return out;
  },

  async getSalonBySlug(slug) {
    const { data: salon, error } = await client().from("salons").select("*").eq("slug", slug).maybeSingle();
    if (error) boom(error);
    if (!salon) throw new DataError("NOT_FOUND", "Salon not found");
    const open = salon.is_active && salon.is_paid;
    let services: any[] = [];
    if (open) {
      const r = await client()
        .from("services")
        .select("*")
        .eq("salon_id", salon.id)
        .eq("is_active", true)
        .order("created_at");
      if (r.error) boom(r.error);
      services = r.data || [];
    }
    return { salon: { ...salon, off_days: salon.off_days || [] }, services, open };
  },

  async getSlots(salonId, date) {
    const { data: salon, error } = await client()
      .from("salons")
      .select("open_time, close_time, off_days, closed_today")
      .eq("id", salonId)
      .maybeSingle();
    if (error) boom(error);
    if (!salon) throw new DataError("NOT_FOUND", "Salon not found");
    const { data: booked, error: e2 } = await client().rpc("get_booked_slots", { p_salon: salonId, p_date: date });
    if (e2) boom(e2);
    const kd = karachiNow();
    return {
      booked: booked || [],
      closed: !!salon.closed_today && date === kd.date,
      off_day: (salon.off_days || []).map((d: string) => d.slice(0, 3)).includes(WEEKDAYS[weekday(date)]),
      slots: slotsFor(salon.open_time, salon.close_time),
    };
  },

  async createBooking(input) {
    // bookings.service_name is NOT NULL — resolve it from the service first
    const { data: svc, error: se } = await client()
      .from("services")
      .select("id, name")
      .eq("id", input.service_id)
      .eq("salon_id", input.salon_id)
      .eq("is_active", true)
      .maybeSingle();
    if (se) boom(se);
    if (!svc) throw new DataError("INVALID_SERVICE", "Service not available");
    const { data, error } = await client()
      .from("bookings")
      .insert({
        salon_id: input.salon_id,
        service_id: input.service_id,
        service_name: svc.name,
        customer_name: input.customer_name.trim(),
        customer_phone: input.customer_phone,
        notes: input.notes || "",
        date: input.date,
        time_slot: input.time_slot,
        status: "pending",
      })
      .select()
      .single();
    if (error) boom(error);
    return data;
  },

  async getOwnerSalon() {
    const { data: session } = await client().auth.getUser();
    if (!session.user) throw new DataError("UNAUTHORIZED", "Login required");
    const prof = await profileFromUser(session.user);
    if (!prof?.salonId) throw new DataError("NO_SALON", "No salon assigned yet. Contact BookKar on WhatsApp.");
    const { data: salon, error } = await client().from("salons").select("*").eq("id", prof.salonId).maybeSingle();
    if (error || !salon) boom(error);
    const kd = todayK();
    const count = async (qb: any) => {
      const r = await qb;
      if (r.error) boom(r.error);
      return r.count || 0;
    };
    const stats = {
      today: await count(
        client().from("bookings").select("*", { count: "exact", head: true }).eq("salon_id", prof.salonId).eq("date", kd).neq("status", "cancelled")
      ),
      week: await count(
        client()
          .from("bookings")
          .select("*", { count: "exact", head: true })
          .eq("salon_id", prof.salonId)
          .gte("date", addDays(kd, -6))
          .lte("date", kd)
          .neq("status", "cancelled")
      ),
      pending: await count(
        client().from("bookings").select("*", { count: "exact", head: true }).eq("salon_id", prof.salonId).eq("status", "pending")
      ),
    };
    return { salon: { ...salon, off_days: salon.off_days || [] }, stats, today: kd };
  },

  async listOwnerBookings(p) {
    let qb = client().from("bookings").select("*").order("date").order("time_slot");
    if (p.scope === "today" || p.date === "today") qb = qb.eq("date", todayK());
    else if (p.date && p.date !== "all") qb = qb.eq("date", p.date);
    if (p.status && p.status !== "all") qb = qb.eq("status", p.status);
    if (p.search) {
      const s = p.search.replace(/[%,()]/g, "");
      qb = qb.or(`customer_name.ilike.%${s}%,customer_phone.ilike.%${s}%,service_name.ilike.%${s}%`);
    }
    const { data, error } = await qb;
    if (error) boom(error);
    return data || [];
  },

  async updateBookingStatus(id, status) {
    const { data, error } = await client().from("bookings").update({ status }).eq("id", id).select().single();
    if (error) boom(error);
    return data;
  },

  async listOwnerServices() {
    const { data, error } = await client().from("services").select("*").order("created_at");
    if (error) boom(error);
    return data || [];
  },
  async addService(s) {
    const prof = await getSessionOrThrow();
    const { data, error } = await client()
      .from("services")
      .insert({ salon_id: prof.salonId!, ...s })
      .select()
      .single();
    if (error) boom(error);
    return data;
  },
  async updateService(id, patch) {
    const { data, error } = await client().from("services").update(patch).eq("id", id).select().single();
    if (error) boom(error);
    return data;
  },
  async deleteService(id) {
    const { error } = await client().from("services").delete().eq("id", id);
    if (error) boom(error);
  },
  async updateOwnerSalon(patch) {
    const prof = await getSessionOrThrow();
    const { error } = await client().rpc("owner_update_salon", { p_salon: prof.salonId, p_patch: patch as any });
    if (error) boom(error);
    const { data: salon, error: e2 } = await client().from("salons").select("*").eq("id", prof.salonId!).maybeSingle();
    if (e2 || !salon) boom(e2);
    return { ...salon, off_days: salon.off_days || [] };
  },

  async adminStats() {
    const kd = karachiNow();
    const monthStart = kd.date.slice(0, 8) + "01";
    const { data: salons, error } = await client().from("salons").select("id, name, is_active, is_paid");
    if (error) boom(error);
    const { data: monthBookings, error: e2 } = await client()
      .from("bookings")
      .select("date, salon_id, status")
      .gte("date", monthStart);
    if (e2) boom(e2);
    const { data: trendRows, error: e3 } = await client()
      .from("bookings")
      .select("date")
      .gte("date", addDays(kd.date, -14))
      .lte("date", kd.date);
    if (e3) boom(e3);
    const list = salons || [];
    const mb = monthBookings || [];
    const paidActive = list.filter((s: any) => s.is_active && s.is_paid).length;
    const trendMap: Record<string, number> = {};
    for (const r of trendRows || []) trendMap[r.date] = (trendMap[r.date] || 0) + 1;
    const bookingsTrend: { date: string; count: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = addDays(kd.date, -i);
      bookingsTrend.push({ date: d, count: trendMap[d] || 0 });
    }
    const topMap: Record<string, number> = {};
    for (const b of mb) {
      if (b.status === "cancelled") continue;
      topMap[b.salon_id] = (topMap[b.salon_id] || 0) + 1;
    }
    const topSalons = Object.entries(topMap)
      .map(([id, c]) => ({ name: list.find((s: any) => s.id === id)?.name || "Salon", c }))
      .sort((a, b) => b.c - a.c)
      .slice(0, 5);
    return {
      totalSalons: list.length,
      activeSalons: list.filter((s: any) => s.is_active).length,
      paidActiveSalons: paidActive,
      bookingsThisMonth: mb.length,
      monthlyRevenue: paidActive * 7000,
      bookingsTrend,
      topSalons,
    };
  },

  async adminListSalons() {
    const { data: salons, error } = await client().from("salons").select("*").order("created_at");
    if (error) boom(error);
    const monthStart = todayK().slice(0, 8) + "01";
    const { data: counts, error: e2 } = await client().from("bookings").select("salon_id").gte("date", monthStart);
    if (e2) boom(e2);
    const cmap: Record<string, number> = {};
    for (const r of counts || []) cmap[r.salon_id] = (cmap[r.salon_id] || 0) + 1;
    return (salons || []).map((s: any) => ({ ...s, off_days: s.off_days || [], bookings_this_month: cmap[s.id] || 0 }));
  },

  async adminAddSalon(payload) {
    const { data, error } = await client().rpc("admin_add_salon", { p_payload: payload as any });
    if (error) boom(error);
    return Array.isArray(data) ? data[0] : data;
  },
  async adminUpdateSalon(id, patch) {
    const { error } = await client().rpc("admin_update_salon", { p_salon: id, p_patch: patch as any });
    if (error) boom(error);
  },
  async adminSetActive(id, active) {
    const { error } = await client().rpc("admin_set_active", { p_salon: id, p_active: active });
    if (error) boom(error);
  },
  async adminSetPaid(id, paid) {
    const { error } = await client().rpc("admin_set_paid", { p_salon: id, p_paid: paid });
    if (error) boom(error);
  },
  async adminDeleteSalon(id) {
    const { error } = await client().rpc("admin_delete_salon", { p_salon: id });
    if (error) boom(error);
  },

  // ---------- owner accounts (via admin-auth edge function, admin-only) ----------
  async adminListOwners(salonId) {
    const j = await invokeAdminAuth({ action: "list", salon_id: salonId });
    return (j?.owners ?? []) as OwnerAccount[];
  },

  async adminCreateOwner(salonId, email, password) {
    await invokeAdminAuth({ action: "create", salon_id: salonId, email, password });
  },

  async adminResetOwnerPassword(userId, password) {
    await invokeAdminAuth({ action: "reset", user_id: userId, password });
  },

  async adminRevokeOwner(rowId) {
    await invokeAdminAuth({ action: "revoke", row_id: rowId });
  },

  async adminListServices(salonId) {
    const { data, error } = await client().from("services").select("*").eq("salon_id", salonId).order("category").order("name");
    if (error) boom(error);
    return (data || []) as Service[];
  },

  async adminAddService(salonId, s) {
    const { data, error } = await client().rpc("admin_add_service", { p_salon: salonId, p_name: s.name, p_price: s.price_pkr, p_mins: s.duration_mins, p_category: s.category });
    if (error) boom(error);
    return (Array.isArray(data) ? data[0] : data) as Service;
  },

  async adminUpdateService(id, patch) {
    const { error } = await client().rpc("admin_update_service", { p_service: id, p_patch: patch });
    if (error) boom(error);
  },

  async adminDeleteService(id) {
    const { error } = await client().rpc("admin_delete_service", { p_service: id });
    if (error) boom(error);
  },
  async adminRecentBookings(salonId) {
    let qb = client().from("bookings").select("*, salons(name, slug)").order("created_at", { ascending: false }).limit(100);
    if (salonId) qb = qb.eq("salon_id", salonId);
    const { data, error } = await qb;
    if (error) boom(error);
    return (data || []).map((b: any) => ({ ...b, salon_name: b.salons?.name || "Salon", salon_slug: b.salons?.slug }));
  },
  async adminLogs() {
    const { data, error } = await client().from("admin_logs").select("*").order("created_at", { ascending: false }).limit(30);
    if (error) boom(error);
    return data || [];
  },
};

async function getSessionOrThrow() {
  const { data } = await client().auth.getUser();
  if (!data.user) throw new DataError("UNAUTHORIZED", "Login required");
  const prof = await profileFromUser(data.user);
  if (!prof) throw new DataError("FORBIDDEN", "No role linked");
  return prof;
}
