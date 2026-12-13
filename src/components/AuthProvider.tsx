"use client";

import { SessionProvider } from "next-auth/react";
import { ReactNode } from "react";
import SimulationBanner from "@/components/SimulationBanner";

export default function AuthProvider({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      {children}
      <SimulationBanner />
    </SessionProvider>
  );
}
