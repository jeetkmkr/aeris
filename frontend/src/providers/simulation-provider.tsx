"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import { useStore } from "zustand";

import { createSimulationStore, type SimulationStore } from "@/store/simulation-store";

type SimulationStoreApi = ReturnType<typeof createSimulationStore>;

const SimulationContext = createContext<SimulationStoreApi | null>(null);

interface SimulationProviderProps {
  children: ReactNode;
}

export function SimulationProvider({ children }: SimulationProviderProps) {
  const [store] = useState(() => createSimulationStore());

  return <SimulationContext.Provider value={store}>{children}</SimulationContext.Provider>;
}

export function useSimulationStore<T>(selector: (state: SimulationStore) => T): T {
  const store = useContext(SimulationContext);

  if (!store) {
    throw new Error("useSimulationStore must be used inside SimulationProvider");
  }

  return useStore(store, selector);
}

export function useSimulationApi() {
  const api = useContext(SimulationContext);
  if (!api) throw new Error("Missing simulation provider");
  return api;
}
