"use client";
import Welcome from "@/components/welcome";
import dynamic from "next/dynamic";
import {Wind} from "lucide-react";
const Scene=dynamic(()=>import("./journey"),{ssr:false});
export default function Home(){
return <div style={{height:"340dvh"}}><main style={{position:"sticky",top:0}} className="relative isolate flex h-dvh min-h-[480px] flex-col overflow-hidden bg-black text-white">
<div className="aeris-stage" style={{position:"absolute",inset:0,height:"100%",zIndex:-1,pointerEvents:"none"}} aria-hidden="true"><div className="aeris-aura"/></div>
<header style={{zIndex:30}} className="flex items-center justify-between px-[6vw] py-[3vh] text-sm">
<span className="text-lg tracking-[.32em]">Λ AERIS</span>
<a href="/simulator" className="hover:text-emerald-300">Simulator ↗</a>
</header>
<section id="intro" className="z-10 text-center">
<h1 className="text-[min(10vw,8vh)] leading-[.99] font-medium tracking-[-.055em]">
<span className="text-zinc-400">One room.</span><br/>
Every variable.<Wind aria-hidden className="ml-2 inline size-[.78em] text-emerald-300" strokeWidth={1.3}/>
</h1>
<p className="my-[2vh] px-4 text-sm text-zinc-400">Explore how air, light and people shape indoor comfort.</p>
<a href="#desk" onClick={e=>{e.preventDefault();window.scrollTo({top:document.documentElement.scrollHeight,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"})}} className="inline-block rounded-lg border border-emerald-300/60 bg-black px-7 py-2 text-sm shadow-[0_0_22px_#57ffc533] transition hover:bg-emerald-300 hover:text-black">Enter room ↓</a>
</section>
<Welcome/><Scene/>
</main><div id="desk"/></div>}
