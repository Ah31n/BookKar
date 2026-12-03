import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Pencil, BadgeDollarSign, Pause, Play, Trash2, Plus, Users, Scissors, Check } from "lucide-react";
import { Card, Skeleton, Input, Select, Label, Button } from "@/components/ui/core";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogClose } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { FadeUp, Tape } from "@/components/bits";
import { useToast } from "@/components/Toast";
import { dataApi, type OwnerAccount, type SalonRow, type Service } from "@/lib/data";
import { CATEGORIES, HOUR_OPTS } from "@/lib/time";
import { pkr, phoneMask, slugify } from "@/lib/format";
import { AREAS, humanDate, todayK } from "@/lib/time";
import { cn } from "@/lib/utils";

const ACCENTS = ["#FF5400", "#034102", "#D9FF3D", "#FFC2D1", "#111111"];

function PaymentCell({ s }: { s: SalonRow }) {
  const overdue = s.paid_until ? s.paid_until < todayK() : !s.is_paid;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-1.5">
        {s.is_paid ? (
          <span className="pill bg-lime text-ink">Paid</span>
        ) : (
          <span className="pill bg-ink/10 text-ink">Unpaid</span>
        )}
        {overdue && <span className="pill bg-[#FF8A80] text-ink" style={{ transform: "rotate(-2deg)" }}>Overdue</span>}
      </div>
      {s.paid_until && <span className="num text-[11px] font-bold text-ink/65">until {humanDate(s.paid_until)}</span>}
    </div>
  );
}

export default function AdminSalons() {
  const { toast } = useToast();
  const [salons, setSalons] = useState<SalonRow[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editSalon, setEditSalon] = useState<SalonRow | null>(null);
  const [deleteSalon, setDeleteSalon] = useState<SalonRow | null>(null);
  const [editForm, setEditForm] = useState<Record<string, string>>({});

  // owner accounts per salon
  const [loginsSalon, setLoginsSalon] = useState<SalonRow | null>(null);
  const [owners, setOwners] = useState<OwnerAccount[] | null>(null);
  const [owEmail, setOwEmail] = useState("");
  const [owPass, setOwPass] = useState("");
  const [resetFor, setResetFor] = useState<string | null>(null);
  const [resetVal, setResetVal] = useState("");
  const [armRevoke, setArmRevoke] = useState<string | null>(null);

  // full services control per salon
  const [svcSalon, setSvcSalon] = useState<SalonRow | null>(null);
  const [svcList, setSvcList] = useState<Service[] | null>(null);
  const [svcDrafts, setSvcDrafts] = useState<Record<string, Partial<Service>>>({});
  const [svcNew, setSvcNew] = useState({ name: "", price_pkr: "", duration_mins: "30", category: CATEGORIES[0] as string });

  const load = useCallback(() => {
    dataApi
      .adminListSalons()
      .then(setSalons)
      .catch(() => setSalons([]));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const withBusy = async (id: string, fn: () => Promise<void>, msg?: string) => {
    setBusyId(id);
    try {
      await fn();
      if (msg) toast(msg);
      load();
    } catch (e: any) {
      toast(e?.message || "Failed", "error");
    } finally {
      setBusyId(null);
    }
  };

  const toggleActive = (s: SalonRow, active: boolean) =>
    withBusy(s.id, () => dataApi.adminSetActive(s.id, active), active ? "Salon resumed ✓" : "Salon paused — public booking blocked");

  const markPaid = (s: SalonRow, paid: boolean) =>
    withBusy(s.id, () => dataApi.adminSetPaid(s.id, paid), paid ? "Marked paid until 1st of next month ✓" : "Marked unpaid");

  const saveEdit = async () => {
    if (!editSalon) return;
    await withBusy(
      editSalon.id,
      () =>
        dataApi.adminUpdateSalon(editSalon.id, {
          name: editForm.name,
          slug: editForm.slug,
          area: editForm.area,
          address: editForm.address,
          whatsapp_number: editForm.whatsapp_number,
          phone: editForm.phone,
          accent_color: editForm.accent_color,
          open_time: editForm.open_time,
          close_time: editForm.close_time,
        }),
      "Saved ✓"
    );
    setEditSalon(null);
  };

  const doDelete = async () => {
    if (!deleteSalon) return;
    await withBusy(deleteSalon.id, () => dataApi.adminDeleteSalon(deleteSalon.id), "Salon deleted");
    setDeleteSalon(null);
  };

  // ---------- owner logins ----------
  const loadOwners = async (salonId: string) => {
    setOwners(null);
    try {
      setOwners(await dataApi.adminListOwners(salonId));
    } catch (e: any) {
      toast(e?.message || "Could not load owner logins", "error");
      setOwners([]);
    }
  };

  const openLogins = (s: SalonRow) => {
    setLoginsSalon(s);
    setOwEmail("");
    setOwPass("");
    setResetFor(null);
    setArmRevoke(null);
    loadOwners(s.id);
  };

  const createOwner = async () => {
    if (!loginsSalon) return;
    if (!owEmail.trim()) return toast("Owner email is required", "error");
    if (owPass.length < 6) return toast("Password min 6 chars", "error");
    await withBusy(loginsSalon.id, () => dataApi.adminCreateOwner(loginsSalon.id, owEmail.trim(), owPass), "Owner login created ✓");
    setOwEmail("");
    setOwPass("");
    loadOwners(loginsSalon.id);
  };

  const resetOwner = async (u: OwnerAccount) => {
    if (resetVal.length < 6) return toast("New password min 6 chars", "error");
    await withBusy(u.id, () => dataApi.adminResetOwnerPassword(u.user_id, resetVal), `Password reset for ${u.email ?? "owner"} ✓`);
    setResetFor(null);
    setResetVal("");
  };

  const revokeOwner = async (u: OwnerAccount) => {
    if (armRevoke !== u.id) {
      setArmRevoke(u.id);
      return;
    }
    await withBusy(u.id, () => dataApi.adminRevokeOwner(u.id), "Owner access revoked");
    setArmRevoke(null);
    if (loginsSalon) loadOwners(loginsSalon.id);
  };

  // ---------- services control ----------
  const loadServices = async (salonId: string) => {
    setSvcList(null);
    try {
      setSvcList(await dataApi.adminListServices(salonId));
    } catch (e: any) {
      toast(e?.message || "Could not load services", "error");
      setSvcList([]);
    }
  };

  const openServices = (s: SalonRow) => {
    setSvcSalon(s);
    setSvcDrafts({});
    setSvcNew({ name: "", price_pkr: "", duration_mins: "30", category: CATEGORIES[0] as string });
    loadServices(s.id);
  };

  const setDraft = (id: string, patch: Partial<Service>) =>
    setSvcDrafts((d) => ({ ...d, [id]: { ...(d[id] || {}), ...patch } }));

  const saveDraft = async (s: Service) => {
    const d = svcDrafts[s.id];
    if (!d) return;
    await withBusy(s.id, () => dataApi.adminUpdateService(s.id, d), "Saved ✓");
    setSvcDrafts((dr) => {
      const n = { ...dr };
      delete n[s.id];
      return n;
    });
    if (svcSalon) loadServices(svcSalon.id);
  };

  const removeService = async (s: Service) => {
    await withBusy(s.id, () => dataApi.adminDeleteService(s.id), "Service deleted");
    if (svcSalon) loadServices(svcSalon.id);
  };

  const addService = async () => {
    if (!svcSalon) return;
    if (!svcNew.name.trim()) return toast("Service name is required", "error");
    if (!Number(svcNew.price_pkr) || Number(svcNew.price_pkr) < 0) return toast("Price is invalid", "error");
    if (!Number(svcNew.duration_mins) || Number(svcNew.duration_mins) <= 0) return toast("Duration is invalid", "error");
    await withBusy(
      svcSalon.id,
      async () => {
        await dataApi.adminAddService(svcSalon.id, { name: svcNew.name.trim(), price_pkr: Number(svcNew.price_pkr), duration_mins: Number(svcNew.duration_mins), category: svcNew.category });
      },
      "Service added ✓"
    );
    setSvcNew({ name: "", price_pkr: "", duration_mins: "30", category: CATEGORIES[0] as string });
    loadServices(svcSalon.id);
  };

  const openEdit = (s: SalonRow) => {
    setEditSalon(s);
    setEditForm({
      name: s.name,
      slug: s.slug,
      area: s.area,
      address: s.address,
      whatsapp_number: s.whatsapp_number,
      phone: s.phone,
      accent_color: s.accent_color,
      open_time: s.open_time,
      close_time: s.close_time,
    });
  };

  const actBtn = "btn-ghost btn-sm";

  return (
    <div className="space-y-6">
      <FadeUp>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="headline text-3xl md:text-4xl">All Salons</h1>
            <p className="text-[13px] font-semibold text-ink/70">Pause, mark paid, edit — takes effect on public pages instantly.</p>
          </div>
          <Link to="/admin/add-salon" className="btn-primary btn-sm">
            <Plus size={15} strokeWidth={3} /> Add Salon
          </Link>
        </div>
      </FadeUp>

      {salons === null ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : (
        <>
          {/* ---------- desktop table ---------- */}
          <FadeUp delay={0.05}>
            <Card className="hidden overflow-hidden md:block">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b-2 border-ink bg-paper text-[11px] font-extrabold uppercase tracking-widest text-ink/60">
                    <th className="px-4 py-3">Salon</th>
                    <th className="px-4 py-3">Area</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Bookings /mo</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {salons.map((s) => (
                    <tr key={s.id} className="border-b-2 border-ink/10 last:border-0 align-middle">
                      <td className="px-4 py-3">
                        <Link to={`/s/${s.slug}`} className="flex items-center gap-2.5 hover:underline" title="View public page">
                          <span className="h-7 w-7 shrink-0 rounded-lg border-2 border-ink" style={{ background: s.accent_color }} />
                          <span className="text-[14px] font-extrabold">{s.name}</span>
                        </Link>
                        <span className="num ml-9 text-[11px] text-ink/60">/s/{s.slug}</span>
                      </td>
                      <td className="px-4 py-3 text-[13px] font-bold">{s.area}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Switch checked={s.is_active} onCheckedChange={(v) => toggleActive(s, v)} disabled={busyId === s.id} aria-label={`Toggle ${s.name}`} />
                          <span className={cn("text-[12px] font-extrabold uppercase", s.is_active ? "text-deepgreen" : "text-[#B3261E]")}>
                            {s.is_active ? "Active" : "Paused"}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <PaymentCell s={s} />
                      </td>
                      <td className="num px-4 py-3 font-display text-lg">{s.bookings_this_month}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Link to={`/s/${s.slug}`} target="_blank" className={actBtn} title="View public page">
                            <ExternalLink size={13} /> View
                          </Link>
                          <button onClick={() => openEdit(s)} className={actBtn} title="Edit salon">
                            <Pencil size={13} /> Edit
                          </button>
                          <button onClick={() => openLogins(s)} className={actBtn} title="Owner logins">
                            <Users size={13} /> Logins
                          </button>
                          <button onClick={() => openServices(s)} className={actBtn} title="Manage services">
                            <Scissors size={13} /> Services
                          </button>
                          <button onClick={() => markPaid(s, !s.is_paid)} className={cn(actBtn, s.is_paid ? "" : "bg-lime")} title={s.is_paid ? "Mark unpaid" : "Mark paid"}>
                            <BadgeDollarSign size={13} /> {s.is_paid ? "Unmark" : "Mark Paid"}
                          </button>
                          <button onClick={() => toggleActive(s, !s.is_active)} className={actBtn} title={s.is_active ? "Pause salon" : "Resume salon"}>
                            {s.is_active ? <Pause size={13} /> : <Play size={13} />} {s.is_active ? "Pause" : "Resume"}
                          </button>
                          <button onClick={() => setDeleteSalon(s)} className={cn(actBtn, "border-[#B3261E] text-[#B3261E]")} title="Delete salon">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </FadeUp>

          {/* ---------- mobile cards ---------- */}
          <div className="space-y-5 md:hidden">
            {salons.map((s, i) => (
              <FadeUp key={s.id} delay={i * 0.04}>
                <Card className={cn(["tilt-a", "tilt-c", "tilt-b", "tilt-e", "tilt-d"][i % 5], "p-4 pt-6")}>
                  <Tape tone={i % 2 ? "tape-pink" : ""} className="-top-3 left-8" rot={i % 2 ? 3 : -4} />
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="h-6 w-6 shrink-0 rounded-lg border-2 border-ink" style={{ background: s.accent_color }} />
                        <Link to={`/s/${s.slug}`} className="truncate text-[16px] font-extrabold hover:underline">
                          {s.name}
                        </Link>
                      </div>
                      <p className="mt-0.5 text-[12px] font-bold text-ink/70">
                        {s.area} · <span className="num">/s/{s.slug}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <PaymentCell s={s} />
                      <span className="num text-[12px] font-extrabold text-ink/60">{s.bookings_this_month} bookings/mo</span>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between rounded-xl border-2 border-ink bg-paper px-3 py-2">
                    <span className={cn("text-[12px] font-extrabold uppercase", s.is_active ? "text-deepgreen" : "text-[#B3261E]")}>
                      {s.is_active ? "Active — booking open" : "Paused — booking blocked"}
                    </span>
                    <Switch checked={s.is_active} onCheckedChange={(v) => toggleActive(s, v)} disabled={busyId === s.id} aria-label={`Toggle ${s.name}`} />
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Link to={`/s/${s.slug}`} target="_blank" className={cn(actBtn, "justify-center")}>
                      <ExternalLink size={13} /> View Page
                    </Link>
                    <button onClick={() => openEdit(s)} className={cn(actBtn, "justify-center")}>
                      <Pencil size={13} /> Edit
                    </button>
                    <button onClick={() => openLogins(s)} className={cn(actBtn, "justify-center")}>
                      <Users size={13} /> Logins
                    </button>
                    <button onClick={() => openServices(s)} className={cn(actBtn, "justify-center")}>
                      <Scissors size={13} /> Services
                    </button>
                    <button onClick={() => markPaid(s, !s.is_paid)} className={cn(actBtn, "justify-center", !s.is_paid && "bg-lime")}>
                      <BadgeDollarSign size={13} /> {s.is_paid ? "Mark Unpaid" : "Mark Paid"}
                    </button>
                    <button onClick={() => setDeleteSalon(s)} className={cn(actBtn, "justify-center border-[#B3261E] text-[#B3261E]")}>
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </Card>
              </FadeUp>
            ))}
          </div>
        </>
      )}

      {/* Edit dialog */}
      <Dialog open={!!editSalon} onOpenChange={(o) => !o && setEditSalon(null)}>
        <DialogContent>
          <DialogTitle>Edit "{editSalon?.name}"</DialogTitle>
          <DialogDescription>Changes are live on the public page immediately.</DialogDescription>
          <div className="mt-4 space-y-3.5">
            <div>
              <Label htmlFor="ed-name">Name</Label>
              <Input id="ed-name" value={editForm.name || ""} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
            </div>
            <div>
              <Label htmlFor="ed-slug">Booking link (/s/…)</Label>
              <Input id="ed-slug" className="num" value={editForm.slug || ""} onChange={(e) => setEditForm({ ...editForm, slug: slugify(e.target.value) })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="ed-area">Area</Label>
                <Select id="ed-area" value={editForm.area || ""} onChange={(e) => setEditForm({ ...editForm, area: e.target.value })}>
                  {AREAS.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Accent color</Label>
                <div className="flex gap-2 pt-1" role="radiogroup" aria-label="Accent color">
                  {ACCENTS.map((c) => (
                    <button
                      key={c}
                      role="radio"
                      aria-checked={editForm.accent_color === c}
                      aria-label={c}
                      onClick={() => setEditForm({ ...editForm, accent_color: c })}
                      className={cn("h-10 w-10 rounded-xl border-2 border-ink active:scale-90", editForm.accent_color === c && "ring-2 ring-ink ring-offset-2")}
                      style={{ background: c }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div>
              <Label htmlFor="ed-address">Address</Label>
              <Input id="ed-address" value={editForm.address || ""} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="ed-wa">WhatsApp</Label>
                <Input id="ed-wa" className="num" inputMode="tel" value={phoneMask(editForm.whatsapp_number || "")} onChange={(e) => setEditForm({ ...editForm, whatsapp_number: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="ed-phone">Phone</Label>
                <Input id="ed-phone" className="num" inputMode="tel" value={phoneMask(editForm.phone || "")} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="ed-open">Open time</Label>
                <Select id="ed-open" className="num" value={editForm.open_time || ""} onChange={(e) => setEditForm({ ...editForm, open_time: e.target.value })}>
                  {HOUR_OPTS.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="ed-close">Close time</Label>
                <Select id="ed-close" className="num" value={editForm.close_time || ""} onChange={(e) => setEditForm({ ...editForm, close_time: e.target.value })}>
                  {HOUR_OPTS.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <DialogClose asChild>
                <Button variant="secondary">Cancel</Button>
              </DialogClose>
              <Button onClick={saveEdit}>Save</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <Dialog open={!!deleteSalon} onOpenChange={(o) => !o && setDeleteSalon(null)}>
        <DialogContent>
          <DialogTitle>Delete "{deleteSalon?.name}"?</DialogTitle>
          <DialogDescription>
            This permanently removes the salon, its services and all bookings. The public page /s/{deleteSalon?.slug} stops working. Cannot be undone.
          </DialogDescription>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <DialogClose asChild>
              <Button variant="secondary">Cancel</Button>
            </DialogClose>
            <Button onClick={doDelete} className="bg-[#B3261E]">
              <Trash2 size={15} /> Delete forever
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Owner logins */}
      <Dialog open={!!loginsSalon} onOpenChange={(o) => !o && setLoginsSalon(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogTitle>Owner logins — "{loginsSalon?.name}"</DialogTitle>
          <DialogDescription>
            Create the account this salon owner uses at /login. WhatsApp them the email + password — they change it after first login.
          </DialogDescription>

          <div className="mt-4 grid gap-2 sm:grid-cols-[1fr,170px,auto]">
            <Input placeholder="owner email" inputMode="email" value={owEmail} onChange={(e) => setOwEmail(e.target.value)} />
            <Input placeholder="password (min 6)" value={owPass} onChange={(e) => setOwPass(e.target.value)} />
            <Button onClick={createOwner} disabled={busyId === loginsSalon?.id}>
              <Plus size={14} /> Create login
            </Button>
          </div>

          <div className="mt-4 space-y-2">
            {owners === null ? (
              <Skeleton className="h-16" />
            ) : owners.length === 0 ? (
              <p className="rounded-xl border-2 border-dashed border-ink/30 bg-white/60 px-4 py-6 text-center text-[13px] font-semibold text-ink/60">
                No owner logins yet — create one above.
              </p>
            ) : (
              owners.map((u) => (
                <div key={u.id} className="rounded-xl border-2 border-ink bg-white p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="num min-w-0 truncate text-[14px] font-bold">{u.email}</p>
                    <div className="flex shrink-0 gap-1.5">
                      <button
                        onClick={() => {
                          setResetFor(resetFor === u.id ? null : u.id);
                          setResetVal("");
                        }}
                        className={actBtn}
                      >
                        <Pencil size={13} /> Reset
                      </button>
                      <button onClick={() => revokeOwner(u)} disabled={busyId === u.id} className={cn(actBtn, "border-[#B3261E] text-[#B3261E]")}>
                        {armRevoke === u.id ? "Sure?" : "Revoke"}
                      </button>
                    </div>
                  </div>
                  {resetFor === u.id && (
                    <div className="mt-2 flex gap-2">
                      <Input className="num" placeholder="new password (min 6)" value={resetVal} onChange={(e) => setResetVal(e.target.value)} />
                      <Button onClick={() => resetOwner(u)} disabled={busyId === u.id}>Save</Button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Services control */}
      <Dialog open={!!svcSalon} onOpenChange={(o) => !o && setSvcSalon(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogTitle>Services — "{svcSalon?.name}"</DialogTitle>
          <DialogDescription>Full control: edit names, prices, durations, categories — pause or delete. Changes hit the public page instantly.</DialogDescription>

          <div className="mt-4 grid gap-2 sm:grid-cols-[1fr,90px,70px,110px,auto]">
            <Input placeholder="Service name" value={svcNew.name} onChange={(e) => setSvcNew({ ...svcNew, name: e.target.value })} />
            <Input className="num" placeholder="PKR" inputMode="numeric" value={svcNew.price_pkr} onChange={(e) => setSvcNew({ ...svcNew, price_pkr: e.target.value.replace(/\D/g, "") })} />
            <Input className="num" placeholder="mins" inputMode="numeric" value={svcNew.duration_mins} onChange={(e) => setSvcNew({ ...svcNew, duration_mins: e.target.value.replace(/\D/g, "") })} />
            <Select value={svcNew.category} onChange={(e) => setSvcNew({ ...svcNew, category: e.target.value })} aria-label="Category">
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
            <Button onClick={addService} disabled={busyId === svcSalon?.id}>
              <Plus size={14} /> Add
            </Button>
          </div>

          <div className="mt-4 space-y-2">
            {svcList === null ? (
              <Skeleton className="h-16" />
            ) : svcList.length === 0 ? (
              <p className="rounded-xl border-2 border-dashed border-ink/30 bg-white/60 px-4 py-6 text-center text-[13px] font-semibold text-ink/60">
                No services yet — add the first one above.
              </p>
            ) : (
              svcList.map((s) => {
                const d = svcDrafts[s.id] || {};
                const cur = { ...s, ...d };
                const dirty = Object.keys(d).length > 0;
                return (
                  <div key={s.id} className={cn("rounded-xl border-2 border-ink bg-white p-3", !cur.is_active && "opacity-70")}>
                    <div className="grid gap-2 sm:grid-cols-[1fr,100px,80px,110px]">
                      <Input value={String(cur.name)} onChange={(e) => setDraft(s.id, { name: e.target.value })} aria-label="Service name" />
                      <Input className="num" inputMode="numeric" value={String(cur.price_pkr)} onChange={(e) => setDraft(s.id, { price_pkr: Number(e.target.value.replace(/\D/g, "")) || 0 })} aria-label="Price" />
                      <Input className="num" inputMode="numeric" value={String(cur.duration_mins)} onChange={(e) => setDraft(s.id, { duration_mins: Number(e.target.value.replace(/\D/g, "")) || 0 })} aria-label="Duration" />
                      <Select value={String(cur.category)} onChange={(e) => setDraft(s.id, { category: e.target.value })} aria-label="Category">
                        {CATEGORIES.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </Select>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <label className="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-wider text-ink/60">
                        <Switch checked={cur.is_active} onCheckedChange={(v) => setDraft(s.id, { is_active: v })} aria-label={`Toggle ${s.name}`} />
                        {cur.is_active ? "Active" : "Hidden from public page"}
                      </label>
                      <div className="flex gap-1.5">
                        {dirty && (
                          <button onClick={() => saveDraft(s)} disabled={busyId === s.id} className={cn(actBtn, "bg-lime")}>
                            <Check size={13} /> Save
                          </button>
                        )}
                        <button onClick={() => removeService(s)} disabled={busyId === s.id} className={cn(actBtn, "border-[#B3261E] text-[#B3261E]")} title="Delete service">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </DialogContent>
      </Dialog>

      <p className="num text-[12px] font-bold text-ink/60">Monthly fee {pkr(7000)} · Setup {pkr(10000)} one-time · Revenue = active paid salons × 7,000</p>
    </div>
  );
}
