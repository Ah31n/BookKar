import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { Logo, EmptyState } from "@/components/bits";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 text-center">
      <Logo size="text-2xl" />
      <div className="mt-8 w-full max-w-md">
        <EmptyState
          icon={<Compass size={26} strokeWidth={2.5} />}
          title="Page not found"
          sub="Ye page exists nahi karta. Chalo wapis chalte hain."
          action={
            <Link to="/" className="btn-primary">
              Back home
            </Link>
          }
        />
      </div>
    </div>
  );
}
