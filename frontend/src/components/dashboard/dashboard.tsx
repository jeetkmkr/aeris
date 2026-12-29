"use client";

import { useSimulationStore } from "@/providers/simulation-provider";
import { useState } from "react";

import Welcome from "@/components/welcome";
import Navbar from "@/components/layout/navbar";
import RoomControls from "@/components/controls/room-controls";
import Viewport from "@/components/simulation/viewport";
import LivePanel from "@/components/analytics/live-panel";
import { env } from "@/config/env";
import AnalyticsPanel from "@/components/analytics/analytics-panel";

type Section = "Simulator" | "Analytics" | "Compare" | "Engineering" | "About";

const tour = [
  [
    "Start with a bedroom",
    "Launch a West Bengal afternoon with a west-facing window and AC set to 24°C. This replaces your current run.",
  ],
  [
    "Watch the room change",
    "The clock advances ten minutes per sample. Watch temperature and electricity. This demo pauses after 20 simulated minutes.",
  ],
  [
    "Review the cooling plan",
    "Read the suggested change and comfort estimate. Use Apply recommendation in the right panel to change the room, or leave the baseline intact.",
  ],
  [
    "Explore the day",
    "Choose a replay length. Follow indoor and outdoor temperatures, electricity, humidity and sunlight on the same timeline.",
  ],
  [
    "Try another decision",
    "Choose AC off or another alternative. Compare comfort minutes and kWh for the same weather without changing the live room.",
  ],
  [
    "Verify a forecast",
    "Engineering compares 30-minute forecasts with replay and a simple baseline. Resume the room to collect more results. Download the run or inspect the physics checks below.",
  ],
  [
    "Inspect the evidence",
    "Scroll to the model evaluation for baseline errors, model accuracy and limitations. The credits and repository follow.",
  ],
];
export default function Dashboard() {
  const [step, setStep] = useState(-1);
  const [demoId, setDemoId] = useState(0);
  const store = useSimulationStore((s) => s);
  const update = useSimulationStore((s) => s.updatePlayback);
  const [activeSection, setActiveSection] = useState<Section>("Simulator");

  function openGuide() {
    update({ isPlaying: false });
    setActiveSection("Simulator");
    setStep(0);
  }

  return (
    <div className="aeris-shell flex min-h-dvh flex-col">
      <Welcome onGuide={openGuide} />
      <Navbar
        demo={openGuide}
        activeSection={activeSection}
        onSectionChange={(section) => {
          setStep(-1);
          if (section !== "Simulator") update({ isPlaying: false });
          setActiveSection(section);
        }}
      />

      <main
        className={activeSection === "Simulator" ? "aeris-stage" : "mx-auto w-full max-w-6xl p-5"}
      >
        <div className="aeris-aura" aria-hidden="true" />
        {activeSection === "Simulator" && <RoomControls />}

        {activeSection === "Simulator" && <Viewport />}

        {env.useMockData ? (
          <AnalyticsPanel />
        ) : (
          <LivePanel
            key={demoId}
            guided={step === 1}
            section={activeSection}
            back={() => setActiveSection("Simulator")}
          />
        )}
      </main>
      {step >= 0 && (
        <section aria-label="Guided demo" className="tour-box">
          <div className="flex items-center justify-between gap-3">
            <strong className="text-emerald-200">
              {step + 1} / 7 · {tour[step][0]}
            </strong>
            <button className="text-xs text-zinc-300" onClick={() => setStep(-1)}>
              Exit guide
            </button>
          </div>
          <p className="my-2 text-xs leading-relaxed text-zinc-200">{tour[step][1]}</p>
          <button
            className="rounded-full bg-emerald-200 px-4 py-1.5 text-xs font-semibold text-zinc-950 disabled:opacity-50"
            disabled={step === 1 && store.dataSource !== "backend"}
            onClick={() => {
              if (step === 0) {
                if (store.lab) store.selectPreset({ length: 4.8, width: 4.2, height: 3 });
                store.resetSimulation();
                setDemoId((v) => v + 1);
              }
              if (step >= 1) update({ isPlaying: false });
              if (step === 2) setActiveSection("Analytics");
              if (step === 3) setActiveSection("Compare");
              if (step === 4) setActiveSection("Engineering");
              if (step === 5) setActiveSection("About");
              if (step === 6) setActiveSection("Simulator");
              setStep(step === 6 ? -1 : step + 1);
            }}
          >
            {
              [
                "Launch demo",
                "Review recommendation",
                "See Analytics",
                "Compare actions",
                "Open Engineering",
                "See ML metrics",
                "Finish demo",
              ][step]
            }{" "}
            →
          </button>
        </section>
      )}
    </div>
  );
}
