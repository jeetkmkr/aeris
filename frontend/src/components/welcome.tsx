"use client";

import { useEffect, useRef, useEffectEvent } from "react";
import { Compass, ArrowRight, X } from "lucide-react";

const primary =
  "mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-200 p-3 text-sm font-semibold text-zinc-950 hover:bg-emerald-100";
const key = "aeris.welcome.v1";

export default function Welcome({ onGuide }: { onGuide?: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const openGuide = useEffectEvent(() => onGuide?.());
  const simulator = Boolean(onGuide);

  useEffect(() => {
    if (simulator && location.hash === "#guide") {
      history.replaceState(history.state, "", location.pathname + location.search);
      openGuide();
      return;
    }
    try {
      if (localStorage.getItem(key)) return;
    } catch {
      // Private browsing can restrict persistent storage.
    }
    dialog.current?.showModal();
  }, [simulator]);

  function dismiss() {
    try {
      localStorage.setItem(key, "seen");
    } catch {
      // Keep both choices available even when storage is blocked.
    }
    dialog.current?.close();
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="welcome-title"
      aria-describedby="welcome-copy"
      onCancel={dismiss}
      className="fixed inset-0 m-auto w-[min(92vw,440px)] rounded-3xl border border-white/15 bg-[#101918] p-7 text-white shadow-2xl backdrop:bg-black/65 backdrop:backdrop-blur-sm"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs tracking-[.2em] text-emerald-200">
          <Compass size={20} aria-hidden /> AERIS
        </div>
        <button
          onClick={dismiss}
          aria-label="Close welcome"
          className="cursor-pointer rounded-full p-2 text-zinc-400 hover:bg-white/10 hover:text-white"
        >
          <X size={18} />
        </button>
      </div>
      <h2 id="welcome-title" className="mt-5 text-3xl font-semibold tracking-tight">
        First time here?
      </h2>
      <p id="welcome-copy" className="mt-3 text-sm leading-relaxed text-zinc-300">
        Take a guided tour of a simulated bedroom. Watch the temperature change, try a cooling
        recommendation and compare its energy use with your original settings.
      </p>
      {onGuide ? (
        <button
          className={primary}
          onClick={() => {
            dismiss();
            onGuide();
          }}
        >
          Start guided demo <ArrowRight size={16} aria-hidden />
        </button>
      ) : (
        <a className={primary} href="/simulator#guide" onClick={dismiss}>
          Start guided demo <ArrowRight size={16} aria-hidden />
        </a>
      )}
      <button
        className="mt-2 w-full cursor-pointer rounded-xl py-2 text-sm text-zinc-200 hover:bg-white/5"
        onClick={dismiss}
      >
        Explore on my own
      </button>
      <p className="mt-3 text-center text-xs text-zinc-400">
        You can always find Guided demo in the simulator header.
      </p>
    </dialog>
  );
}
