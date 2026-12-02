import { useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { Skeleton } from "@/components/ui/core";
import Landing from "@/pages/Landing";
import Discover from "@/pages/Discover";
import SalonPage from "@/pages/SalonPage";
import Login from "@/pages/Login";
import NotFound from "@/pages/NotFound";
import OwnerLayout from "@/pages/owner/OwnerLayout";
import OwnerToday from "@/pages/owner/OwnerToday";
import OwnerBookings from "@/pages/owner/OwnerBookings";
import OwnerServices from "@/pages/owner/OwnerServices";
import OwnerSettings from "@/pages/owner/OwnerSettings";
import AdminLayout from "@/pages/admin/AdminLayout";
import AdminHome from "@/pages/admin/AdminHome";
import AdminSalons from "@/pages/admin/AdminSalons";
import AdminAddSalon from "@/pages/admin/AdminAddSalon";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
  return null;
}

function Full() {
  return (
    <div className="container-bk py-20">
      <div className="mx-auto flex max-w-md flex-col gap-4">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
    </div>
  );
}

function RequireRole({ role, children }: { role: "owner" | "admin"; children: JSX.Element }) {
  const { session, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Full />;
  if (!session) return <Navigate to="/login" state={{ next: loc.pathname }} replace />;
  if (role === "owner" && session.role === "admin") return <Navigate to="/admin" replace />;
  if (role === "admin" && session.role !== "admin") return <Navigate to="/owner" replace />;
  return children;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/salons" element={<Discover />} />
        <Route path="/s/:slug" element={<SalonPage />} />
        <Route path="/login" element={<Login />} />

        <Route
          path="/owner"
          element={
            <RequireRole role="owner">
              <OwnerLayout />
            </RequireRole>
          }
        >
          <Route index element={<OwnerToday />} />
          <Route path="bookings" element={<OwnerBookings />} />
          <Route path="services" element={<OwnerServices />} />
          <Route path="settings" element={<OwnerSettings />} />
        </Route>

        <Route
          path="/admin"
          element={
            <RequireRole role="admin">
              <AdminLayout />
            </RequireRole>
          }
        >
          <Route index element={<AdminHome />} />
          <Route path="salons" element={<AdminSalons />} />
          <Route path="add-salon" element={<AdminAddSalon />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
