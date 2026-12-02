import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import { dataApi, type Session } from "./data";

interface AuthCtx {
  session: Session | null;
  loading: boolean;
  signIn(email: string, password: string): Promise<Session>;
  signOut(): Promise<void>;
}

const Ctx = createContext<AuthCtx>({
  session: null,
  loading: true,
  signIn: async () => ({ email: "", role: "owner", salonId: null }),
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dataApi
      .getSession()
      .then(setSession)
      .catch(() => setSession(null))
      .finally(() => setLoading(false));
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const s = await dataApi.signIn(email, password);
    setSession(s);
    return s;
  }, []);

  const signOut = useCallback(async () => {
    await dataApi.signOut();
    setSession(null);
  }, []);

  return <Ctx.Provider value={{ session, loading, signIn, signOut }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
