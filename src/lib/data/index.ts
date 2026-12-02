import type { DataApi } from "./types";
import { localImpl } from "./local";
import { supabaseImpl } from "./supabase";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

const useSupabase = Boolean(url && key);

export const backendMode: "supabase" | "local" = useSupabase ? "supabase" : "local";

// Production (Vercel): Supabase PostgreSQL + Auth + RLS.
// Local dev/preview: bundled PGlite API server (same schema, same rules).
export const dataApi: DataApi = useSupabase ? supabaseImpl : localImpl;

export * from "./types";
