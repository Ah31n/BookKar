import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { LayoutDashboard, Store, PlusCircle, LogOut, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/bits";
import { Skeleton } from "@/components/ui/core";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/admin", end: true, label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/salons", label: "Salons", icon: Store },
  { to: "/admin/add-salon", label: "Add Salon", icon: PlusCircle },
];

export default function AdminLayout() {
  const { signOut } = useAuth();
  const nav = useNavigate();

  const logout = async () => {
    await signOut();
    nav("/login");
  };

  return (
    <div className="min-h-screen bg-paper">
      <header className="halftone-paper sticky top-0 z-40 border-b-2 border-ink bg-deepgreen text-paper">
        <div className="container-bk flex h-16 items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link to="/" aria-label="BookKar home">
              <Logo light size="text-lg" />
            </Link>
            <span className="pill bg-brand text-white" style={{ transform: "rotate(-2deg)" }}>
              <ShieldCheck size={11} strokeWidth={3} /> Admin
            </span>
          </div>
          <button onClick={logout} className="icon-btn border-paper/40 bg-paper/10 text-paper hover:bg-paper/20" aria-label="Logout" title="Logout">
            <LogOut size={16} />
          </button>
        </div>
        <nav className="no-scrollbar flex gap-2 overflow-x-auto border-t border-paper/20 px-4 pb-2 pt-2 sm:justify-center">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                cn(
                  "inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl border-2 px-4 py-1.5 text-[13px] font-extrabold uppercase tracking-wider transition-all",
                  isActive ? "border-ink bg-lime text-ink" : "border-paper/30 bg-paper/10 text-paper hover:bg-paper/20"
                )
              }
            >
              <n.icon size={14} strokeWidth={2.5} /> {n.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="container-bk py-6 lg:py-8">
        <Outlet />
      </main>
    </div>
  );
}

export function AdminSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-56" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}
