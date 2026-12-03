// Data layer implementation #1: local PGlite-backed API (dev/preview).
import { DataError, type DataApi, type Session } from "./types";

const TOKEN_KEY = "bk_token";

async function req<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY);
  const res = await fetch(path, {
    ...opts,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(opts.headers || {}),
    },
  });
  let json: any = {};
  try {
    json = await res.json();
  } catch {
    /* empty body */
  }
  if (!res.ok) throw new DataError(json.error || "ERROR", json.message || "Something went wrong — try again");
  return json as T;
}

export const localImpl: DataApi = {
  async signIn(email, password) {
    const r = await req<{ token: string; session: Session }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem(TOKEN_KEY, r.token);
    return r.session;
  },
  async signOut() {
    await req("/api/auth/logout", { method: "POST" }).catch(() => {});
    localStorage.removeItem(TOKEN_KEY);
  },
  async getSession() {
    try {
      const r = await req<{ session: Session | null }>("/api/auth/me");
      return r.session;
    } catch {
      return null;
    }
  },

  async listSalons(f) {
    const p = new URLSearchParams();
    if (f?.area) p.set("area", f.area);
    if (f?.category) p.set("category", f.category);
    const r = await req<{ salons: any[] }>(`/api/salons?${p.toString()}`);
    return r.salons;
  },
  async getSalonBySlug(slug) {
    return req("/api/salons/slug/" + encodeURIComponent(slug));
  },
  async getSlots(salonId, date) {
    return req(`/api/salons/${salonId}/slots?date=${date}`);
  },
  async createBooking(input) {
    const r = await req<{ booking: any }>("/api/bookings", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return r.booking;
  },

  async getOwnerSalon() {
    return req("/api/owner/me");
  },
  async listOwnerBookings(p) {
    const q = new URLSearchParams();
    if (p.date) q.set("date", p.date);
    if (p.status) q.set("status", p.status);
    if (p.search) q.set("search", p.search);
    if (p.scope) q.set("scope", p.scope);
    const r = await req<{ bookings: any[] }>(`/api/owner/bookings?${q.toString()}`);
    return r.bookings;
  },
  async updateBookingStatus(id, status) {
    const r = await req<{ booking: any }>(`/api/owner/bookings/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    return r.booking;
  },
  async listOwnerServices() {
    const r = await req<{ services: any[] }>("/api/owner/services");
    return r.services;
  },
  async addService(s) {
    const r = await req<{ service: any }>("/api/owner/services", { method: "POST", body: JSON.stringify(s) });
    return r.service;
  },
  async updateService(id, patch) {
    const r = await req<{ service: any }>(`/api/owner/services/${id}`, { method: "PATCH", body: JSON.stringify(patch) });
    return r.service;
  },
  async deleteService(id) {
    await req(`/api/owner/services/${id}`, { method: "DELETE" });
  },
  async updateOwnerSalon(patch) {
    const r = await req<{ salon: any }>("/api/owner/salon", { method: "PATCH", body: JSON.stringify(patch) });
    return r.salon;
  },

  async adminStats() {
    return req("/api/admin/stats");
  },
  async adminListSalons() {
    const r = await req<{ salons: any[] }>("/api/admin/salons");
    return r.salons;
  },
  async adminAddSalon(payload) {
    const r = await req<{ salon: any }>("/api/admin/salons", { method: "POST", body: JSON.stringify(payload) });
    return r.salon;
  },
  async adminUpdateSalon(id, patch) {
    await req(`/api/admin/salons/${id}`, { method: "PATCH", body: JSON.stringify(patch) });
  },
  async adminSetActive(id, active) {
    await req(`/api/admin/salons/${id}`, { method: "PATCH", body: JSON.stringify({ is_active: active }) });
  },
  async adminSetPaid(id, paid) {
    await req(`/api/admin/salons/${id}`, { method: "PATCH", body: JSON.stringify({ is_paid: paid }) });
  },
  async adminDeleteSalon(id) {
    await req(`/api/admin/salons/${id}`, { method: "DELETE" });
  },

  async adminListOwners(salonId) {
    const r = await req<{ owners: any[] }>(`/api/admin/owners?salon_id=${encodeURIComponent(salonId)}`);
    return r.owners;
  },

  async adminCreateOwner(salonId, email, password) {
    await req("/api/admin/owners", { method: "POST", body: JSON.stringify({ salon_id: salonId, email, password }) });
  },

  async adminResetOwnerPassword(userId, password) {
    await req("/api/admin/owners/reset", { method: "POST", body: JSON.stringify({ user_id: userId, password }) });
  },

  async adminRevokeOwner(rowId) {
    await req(`/api/admin/owners/${rowId}`, { method: "DELETE" });
  },

  async adminListServices(salonId) {
    const r = await req<{ services: any[] }>(`/api/admin/salons/${salonId}/services`);
    return r.services;
  },

  async adminAddService(salonId, s) {
    const r = await req<{ service: any }>(`/api/admin/salons/${salonId}/services`, { method: "POST", body: JSON.stringify(s) });
    return r.service;
  },

  async adminUpdateService(id, patch) {
    await req(`/api/admin/services/${id}`, { method: "PATCH", body: JSON.stringify(patch) });
  },

  async adminDeleteService(id) {
    await req(`/api/admin/services/${id}`, { method: "DELETE" });
  },
  async adminRecentBookings(salonId) {
    const q = salonId ? `?salon_id=${salonId}` : "";
    const r = await req<{ bookings: any[] }>(`/api/admin/bookings${q}`);
    return r.bookings;
  },
  async adminLogs() {
    const r = await req<{ logs: any[] }>("/api/admin/logs");
    return r.logs;
  },
};
