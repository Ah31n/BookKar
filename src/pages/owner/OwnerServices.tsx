import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Trash2, Pencil, Check, X, Scissors } from "lucide-react";
import { Card, Input, Select, Skeleton, Label, Button } from "@/components/ui/core";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogClose } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { CategoryBadge, EmptyState, FadeUp, Tape, MarkerSwipe } from "@/components/bits";
import { useToast } from "@/components/Toast";
import { dataApi, type Service } from "@/lib/data";
import { pkr } from "@/lib/format";
import { CATEGORIES } from "@/lib/time";
import { useOwner } from "./OwnerLayout";
import { cn } from "@/lib/utils";

export default function OwnerServices() {
  const { reload } = useOwner();
  const { toast } = useToast();
  const [services, setServices] = useState<Service[] | null>(null);
  const [editingPrice, setEditingPrice] = useState<{ id: string; value: string } | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [toDelete, setToDelete] = useState<Service | null>(null);
  const [form, setForm] = useState({ name: "", price_pkr: "", duration_mins: "30", category: "Hair" });

  const load = useCallback(() => {
    dataApi
      .listOwnerServices()
      .then(setServices)
      .catch(() => setServices([]));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const savePrice = async (s: Service) => {
    if (!editingPrice) return;
    const n = Number(editingPrice.value.replace(/\D/g, ""));
    if (!Number.isInteger(n) || n < 0) {
      toast("Price must be a number", "error");
      return;
    }
    try {
      await dataApi.updateService(s.id, { price_pkr: n });
      toast("Saved ✓");
      setEditingPrice(null);
      load();
    } catch (e: any) {
      toast(e?.message || "Failed", "error");
    }
  };

  const toggleActive = async (s: Service) => {
    try {
      await dataApi.updateService(s.id, { is_active: !s.is_active });
      toast(s.is_active ? "Service hidden" : "Service live ✓");
      load();
    } catch (e: any) {
      toast(e?.message || "Failed", "error");
    }
  };

  const addService = async () => {
    const price = Number(String(form.price_pkr).replace(/\D/g, ""));
    const mins = Number(String(form.duration_mins).replace(/\D/g, ""));
    if (!form.name.trim()) return toast("Service name is required", "error");
    if (!Number.isInteger(price) || price <= 0) return toast("Enter a valid price in PKR", "error");
    if (!Number.isInteger(mins) || mins <= 0) return toast("Enter valid duration in minutes", "error");
    try {
      await dataApi.addService({ name: form.name.trim(), price_pkr: price, duration_mins: mins, category: form.category });
      toast("Saved ✓");
      setShowAdd(false);
      setForm({ name: "", price_pkr: "", duration_mins: "30", category: "Hair" });
      load();
    } catch (e: any) {
      toast(e?.message || "Failed", "error");
    }
  };

  const deleteService = async () => {
    if (!toDelete) return;
    try {
      await dataApi.deleteService(toDelete.id);
      toast("Service deleted");
      setToDelete(null);
      load();
    } catch (e: any) {
      toast(e?.message || "Failed", "error");
    }
  };

  return (
    <div className="space-y-6">
      <FadeUp>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="headline text-3xl md:text-4xl">Services</h1>
            <p className="text-[13px] font-semibold text-ink/70">Tap a price to edit it — changes are live in 30 seconds.</p>
          </div>
          <button onClick={() => setShowAdd(true)} className="btn-primary btn-sm">
            <Plus size={15} strokeWidth={3} /> Add Service
          </button>
        </div>
      </FadeUp>

      <div data-tour="tour-services">
      {services === null ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : services.length === 0 ? (
        <EmptyState
          icon={<Scissors size={26} strokeWidth={2.5} />}
          title="No services yet"
          sub="Add your first service — it appears on your public page instantly."
          action={
            <button onClick={() => setShowAdd(true)} className="btn-primary btn-sm">
              <Plus size={15} strokeWidth={3} /> Add Service
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {services.map((s, svcIdx) => (
              <motion.div key={s.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.18 }}>
                <Card className={cn(["-rotate-[1.2deg]", "rotate-[0.9deg]", "-rotate-[0.6deg]"][svcIdx % 3], !s.is_active && "opacity-70")}>
                  <Tape tone={svcIdx % 2 ? "tape-lime" : ""} className="-top-3 left-8" rot={svcIdx % 2 ? 3 : -4} />
                  <div className="flex flex-col gap-3 p-4 pt-5 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <CategoryBadge category={s.category} />
                        {!s.is_active && <span className="pill bg-ink/10 text-ink">Hidden</span>}
                      </div>
                      <h3 className={cn("mt-1.5 text-[16px] font-extrabold", !s.is_active && "line-through")}>{s.name}</h3>
                      <p className="num text-[13px] font-semibold text-ink/60">{s.duration_mins} mins</p>
                    </div>

                    {/* inline editable price */}
                    <div className="shrink-0 sm:w-[150px]">
                      {editingPrice?.id === s.id ? (
                        <div className="flex items-center gap-1.5">
                          <Input
                            className="num h-11 min-h-0 w-[100px] py-1"
                            inputMode="numeric"
                            autoFocus
                            value={editingPrice.value}
                            onChange={(e) => setEditingPrice({ id: s.id, value: e.target.value })}
                            onKeyDown={(e) => e.key === "Enter" && savePrice(s)}
                            aria-label="New price"
                          />
                          <button onClick={() => savePrice(s)} className="icon-btn bg-lime" aria-label="Save price">
                            <Check size={15} strokeWidth={3} />
                          </button>
                          <button onClick={() => setEditingPrice(null)} className="icon-btn" aria-label="Cancel edit">
                            <X size={15} strokeWidth={3} />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setEditingPrice({ id: s.id, value: String(s.price_pkr) })}
                          className="group flex items-center gap-2 rounded-xl border-2 border-dashed border-ink/40 px-3 py-2 transition-colors hover:border-brand hover:bg-paper"
                          title="Tap to edit price"
                        >
                          {/* marker-highlighted price, like a real price tag swipe */}
                          <MarkerSwipe>
                            <span className="num font-display text-xl">{pkr(s.price_pkr)}</span>
                          </MarkerSwipe>
                          <Pencil size={14} className="text-ink/65 transition-colors group-hover:text-brand" />
                        </button>
                      )}
                    </div>

                    {/* active toggle */}
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="text-[11px] font-extrabold uppercase tracking-widest text-ink/65">{s.is_active ? "Live" : "Hidden"}</span>
                      <Switch checked={s.is_active} onCheckedChange={() => toggleActive(s)} aria-label={`Toggle ${s.name}`} />
                    </div>

                    <div className="shrink-0">
                      <button onClick={() => setToDelete(s)} className="icon-btn hover:bg-softpink" aria-label={`Delete ${s.name}`} title="Delete">
                        <Trash2 size={15} strokeWidth={2.5} className="text-[#B3261E]" />
                      </button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
      </div>

      {/* Add service dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogTitle>Add Service</DialogTitle>
          <DialogDescription>Appears on your public page immediately.</DialogDescription>
          <div className="mt-4 space-y-4">
            <div>
              <Label htmlFor="svc-name">Service name</Label>
              <Input id="svc-name" placeholder="e.g. Keratin Treatment" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="svc-price">Price (PKR)</Label>
                <Input id="svc-price" className="num" inputMode="numeric" placeholder="2500" value={form.price_pkr} onChange={(e) => setForm({ ...form, price_pkr: e.target.value.replace(/\D/g, "") })} />
              </div>
              <div>
                <Label htmlFor="svc-dur">Duration (mins)</Label>
                <Input id="svc-dur" className="num" inputMode="numeric" placeholder="45" value={form.duration_mins} onChange={(e) => setForm({ ...form, duration_mins: e.target.value.replace(/\D/g, "") })} />
              </div>
            </div>
            <div>
              <Label htmlFor="svc-cat">Category</Label>
              <Select id="svc-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </div>
            <Button className="w-full" onClick={addService}>
              <Check size={16} strokeWidth={3} /> Save Service
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirm dialog */}
      <Dialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <DialogContent>
          <DialogTitle>Delete "{toDelete?.name}"?</DialogTitle>
          <DialogDescription>Past bookings keep their history. This service disappears from your public page.</DialogDescription>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <DialogClose asChild>
              <Button variant="secondary">Keep it</Button>
            </DialogClose>
            <Button onClick={deleteService} className="bg-[#B3261E]">
              <Trash2 size={15} /> Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
