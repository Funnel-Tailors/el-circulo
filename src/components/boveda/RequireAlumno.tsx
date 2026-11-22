import { Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useBoveda } from "@/hooks/useBoveda";

/** Sin sesión → /boveda/entrar. Mientras carga, spinner. */
export const RequireAlumno = ({ children }: { children: React.ReactNode }) => {
  const { ready, signedIn } = useBoveda();
  if (!ready) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center" style={{ background: "hsl(0 0% 5%)" }}>
        <Loader2 className="h-6 w-6 animate-spin text-foreground/40" />
      </div>
    );
  }
  if (!signedIn) return <Navigate to="/boveda/entrar" replace />;
  return <>{children}</>;
};
