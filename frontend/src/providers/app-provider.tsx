"use client";

import type { ReactNode } from "react";

import { QueryProvider } from "@/providers/query-provider";
import { SimulationProvider } from "@/providers/simulation-provider";

interface AppProviderProps {
  children: ReactNode;
}

export function AppProvider({ children }: AppProviderProps) {
  return (
    <QueryProvider>
      <SimulationProvider>{children}</SimulationProvider>
    </QueryProvider>
  );
}
