import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Lock, Sparkles } from "lucide-react";
import { Logo } from "@/components/bits";
import { Card, Input, Label, Button } from "@/components/ui/core";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/Toast";

export default function Login() {
  const { session, loading, signIn } = useAuth();
  const { toast } = useToast();
  const nav = useNavigate();
  const loc = useLocation() as { state?: { next?: string } };
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!loading && session) {
      nav(loc.state?.next || (session.role === "admin" ? "/admin" : "/owner"), { replace: true });
    }
  }, [loading, session, nav, loc.state?.next]);

  if (!loading && session) return <Navigate to={session.role === "admin" ? "/admin" : "/owner"} replace />;

  const doLogin = async (e?: FormEvent, override?: { email: string; password: string }) => {
    e?.preventDefault();
    const em = override?.email ?? email;
    const pw = override?.password ?? password;
    if (!em || !pw) {
      setError("Email aur password dono chahiye");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const s = await signIn(em, pw);
      toast("Welcome back ✓");
      nav(loc.state?.next || (s.role === "admin" ? "/admin" : "/owner"), { replace: true });
    } catch (err: any) {
      setError(err?.message || "Login failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 py-10">
      <Link to="/" aria-label="BookKar home" className="mb-8">
        <Logo size="text-3xl" />
      </Link>
      <Card className="w-full max-w-md p-7">
        <h1 className="headline text-3xl">Salon Login</h1>
        <p className="mt-1 text-[14px] text-ink/60">Owner dashboard ya admin control room — dono yahin se.</p>

        <form className="mt-6 space-y-4" onSubmit={(e) => doLogin(e)} noValidate>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" placeholder="you@bookkar.pk" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {error && (
            <p className="flex items-center gap-2 rounded-xl border-2 border-ink bg-softpink px-3 py-2.5 text-[13px] font-bold">
              <Lock size={14} strokeWidth={3} /> {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Logging in…" : "Login"}
          </Button>
        </form>

        <div className="mt-6 border-t-2 border-dashed border-ink/20 pt-5">
          <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-ink/50">
            <Sparkles size={12} /> Demo accounts (password: demo1234)
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => doLogin(undefined, { email: "glow@bookkar.pk", password: "demo1234" })}
              className="btn-secondary btn-sm"
              disabled={busy}
            >
              Glow Salon (owner)
            </button>
            <button
              type="button"
              onClick={() => doLogin(undefined, { email: "admin@bookkar.pk", password: "demo1234" })}
              className="btn-dark btn-sm"
              disabled={busy}
            >
              Admin
            </button>
          </div>
        </div>
      </Card>
      <Link to="/salons" className="mt-6 text-[13px] font-bold uppercase tracking-wider text-ink/60 hover:text-brand">
        ← Just browsing? Find salons
      </Link>
    </div>
  );
}
