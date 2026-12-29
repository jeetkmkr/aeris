"use client";
import {useLayoutEffect} from "react";
import {useSimulationStore} from "@/providers/simulation-provider";
import Dashboard from "@/components/dashboard/dashboard";

export default function Home() {
  const select=useSimulationStore(s=>s.selectPreset);
  useLayoutEffect(()=>{
    if(new URLSearchParams(location.search).has("lab"))select(null);
  },[select]);
  return <Dashboard />;
}
