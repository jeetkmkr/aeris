"use client";

import { Pause, Play } from "lucide-react";

import { useSimulationStore } from "@/providers/simulation-provider";

type Section = "Simulator" | "Analytics" | "Compare" | "Engineering" | "About";

interface NavbarProps {
  demo: () => void;
  activeSection: Section;
  onSectionChange: (section: Section) => void;
}

const sections: Section[] = ["Simulator", "Analytics", "Compare", "Engineering", "About"];

export default function Navbar({ activeSection, onSectionChange, demo }: NavbarProps) {
  const playing = useSimulationStore((s) => s.playback.isPlaying);

  return (
    <header className="relative z-30 flex min-h-16 flex-wrap items-center justify-between gap-4 px-6">
      <div className="flex items-center gap-10">
        <div className="flex items-center gap-3">
          <div aria-hidden="true" className="relative h-8 w-9">
            <span className="absolute bottom-0 left-2 h-8 w-1.5 rotate-[28deg] rounded-sm bg-white" />
            <span className="absolute right-2 bottom-0 h-8 w-1.5 -rotate-[28deg] rounded-sm bg-white" />
          </div>

          <span className="text-xl font-semibold tracking-[0.2em] text-white">AERIS</span>
        </div>

        <nav className="flex items-center gap-3 xl:gap-6">
          {sections.map((section) => (
            <button
              key={section}
              onClick={() => {
                onSectionChange(section);
                if (section === activeSection && section === "Simulator")
                  document.getElementById("run-panel")?.scrollIntoView({ block: "nearest" });
              }}
              aria-pressed={activeSection === section}
              className={`relative flex h-16 items-center text-sm font-medium transition-colors ${
                activeSection === section ? "text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              {section}

              {activeSection === section && (
                <span className="absolute right-0 bottom-0 left-0 h-[3px] rounded-t-full bg-blue-500" />
              )}
            </button>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-3">
        <button className="text-sm text-zinc-200 underline-offset-4 hover:underline" onClick={demo}>
          Guided demo
        </button>
        <button
          className="flex items-center gap-2 rounded-full border border-emerald-200/30 bg-emerald-200/10 px-4 py-2 text-sm text-emerald-200"
          onClick={() => {
            if (activeSection !== "Simulator") {
              onSectionChange("Simulator");
              return;
            }
            document.getElementById("play-control")?.click();
          }}
        >
          {playing ? <Pause size={14} /> : <Play size={14} />}
          {activeSection !== "Simulator" ? "Return to room" : playing ? "Pause" : "Run simulation"}
        </button>
      </div>
    </header>
  );
}
