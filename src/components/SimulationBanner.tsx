"use client";

import { useSession } from "next-auth/react";
import { FlaskConical } from "lucide-react";

// Bandeau toujours visible pour les comptes « simulation » : ils savent
// qu'ils sont sur une copie et que rien ne touche le vrai site.
export default function SimulationBanner() {
  const { data } = useSession();
  const sim = (data?.user as { sim?: boolean } | undefined)?.sim;
  if (!sim) return null;
  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[9999] pointer-events-none">
      <div className="flex items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-medium text-amber-950 bg-amber-300/95 shadow-[0_10px_30px_-10px_rgba(0,0,0,.6)] border border-amber-200">
        <FlaskConical size={15} />
        Mode simulation — tu peux tout tester, rien ne touche le vrai site
      </div>
    </div>
  );
}
