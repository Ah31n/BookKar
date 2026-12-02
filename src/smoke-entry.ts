// Headless smoke entry: imports the entire app module graph (pages, data layer,
// components) WITHOUT touching the DOM. Executed by scripts/smoke.mjs via Vite's
// module runner — catches module-load crashes (the "white page" class of bug).
import App from "./App";
import Landing from "./pages/Landing";
import Discover from "./pages/Discover";
import SalonPage from "./pages/SalonPage";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import OwnerLayout from "./pages/owner/OwnerLayout";
import OwnerToday from "./pages/owner/OwnerToday";
import OwnerBookings from "./pages/owner/OwnerBookings";
import OwnerServices from "./pages/owner/OwnerServices";
import OwnerSettings from "./pages/owner/OwnerSettings";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminHome from "./pages/admin/AdminHome";
import AdminSalons from "./pages/admin/AdminSalons";
import AdminAddSalon from "./pages/admin/AdminAddSalon";
import ErrorBoundary from "./components/ErrorBoundary";
import { dataApi, backendMode } from "./lib/data";
import { slotsFor, todayK } from "./lib/time";
import { pkr, msgBookingRequest } from "./lib/format";

export const manifest = {
  pages: [App, Landing, Discover, SalonPage, Login, NotFound, OwnerLayout, OwnerToday, OwnerBookings, OwnerServices, OwnerSettings, AdminLayout, AdminHome, AdminSalons, AdminAddSalon],
  errorBoundary: ErrorBoundary,
  backendMode,
  dataApiOk: typeof dataApi.listSalons === "function",
  slotsOk: slotsFor("10:00 AM", "08:00 PM").length > 0,
  todayOk: /^\d{4}-\d{2}-\d{2}$/.test(todayK()),
  formatOk: pkr(2500) === "2,500 PKR",
  waMsgOk: msgBookingRequest("Test Salon", "Haircut", "2026-01-01", "02:00 PM", "Test User", "0300-1234567").includes("Hi Test Salon"),
};
