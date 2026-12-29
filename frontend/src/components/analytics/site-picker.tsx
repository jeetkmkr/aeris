"use client";
import { useState } from "react";
import { Search } from "lucide-react";
import places from "@/config/places.json";
type Site = { id: string; state: string; lat: number; lon: number };
function place(id: string) {
  return places[id as keyof typeof places] as [string, number, string[]] | undefined;
}
export function nearby(id: string) {
  return place(id)?.[0] ?? id;
}
const field =
  "mt-1 block w-full min-w-0 rounded-lg border border-white/10 bg-zinc-900 px-2 py-2 text-sm text-white";
const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export default function SitePicker({
  sites,
  site,
  choose,
  hour,
  setHour,
}: {
  sites: Site[];
  site: string;
  choose: (v: string) => void;
  hour: string;
  setHour: (v: string) => void;
}) {
  const [query, setQuery] = useState("");
  const selected = sites.find((s) => s.id === site);
  const [state, setState] = useState(selected?.state ?? "West Bengal");
  const states = Array.from(new Set(sites.map((s) => s.state))).sort();
  function filter(region: string, q: string) {
    return sites
      .filter(
        (s) =>
          (!region || s.state === region) &&
          norm(
            [s.id, s.state, s.lat, s.lon, nearby(s.id), ...(place(s.id)?.[2] ?? [])].join(" "),
          ).includes(norm(q.trim())),
      )
      .sort((a, b) => nearby(a.id).localeCompare(nearby(b.id)));
  }
  const matches = filter(state, query);
  return (
    <div className="space-y-3 text-xs text-zinc-400">
      <label className="block">
        State or territory
        <select
          className={field}
          value={state}
          onChange={(e) => {
            const v = e.target.value;
            setState(v);
            setQuery("");
            choose(filter(v, "")[0]?.id ?? "");
          }}
        >
          <option value="">All India</option>
          {states.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <div className="flex items-end gap-1">
        <label className="block min-w-0 flex-1">
          Search across India
          <input
            className={field}
            type="search"
            value={query}
            placeholder="Town, grid ID or coordinate"
            onChange={(e) => {
              const q = e.target.value;
              setQuery(q);
              setState("");
              choose(filter("", q)[0]?.id ?? "");
            }}
          />
        </label>
        <button
          type="button"
          aria-label="Show matching places"
          className="rounded-lg border border-white/15 p-2.5 text-emerald-200"
          onClick={() => {
            const list = document.getElementById("site-list") as HTMLSelectElement;
            list.focus();
            if (matches.length && "showPicker" in list) list.showPicker();
          }}
        >
          <Search size={16} />
        </button>
      </div>
      <label className="block">
        Nearest town · {matches.length} grid {matches.length === 1 ? "point" : "points"}
        <select
          id="site-list"
          className={field}
          value={site}
          onChange={(e) => choose(e.target.value)}
        >
          {!matches.length && <option value="">No results</option>}
          {matches.map((s) => (
            <option key={s.id} value={s.id}>
              {nearby(s.id)} · {s.id} · {s.state}
            </option>
          ))}
        </select>
      </label>
      {selected && (
        <p>
          {selected.lat}° N, {selected.lon}° E · {place(site)?.[1]} km from {nearby(site)}
          <br />
          {selected.state} · {site}
        </p>
      )}
      <label className="block">
        Start date and hour · UTC
        <input
          type="datetime-local"
          step={3600}
          min="1996-01-01T05:00"
          max="2025-12-31T23:00"
          className={field}
          value={hour}
          onChange={(e) => setHour(e.target.value)}
        />
      </label>
      {hour && (
        <p>
          India time ·{" "}
          {new Date(hour + "Z").toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata",
            dateStyle: "medium",
            timeStyle: "short",
          })}
        </p>
      )}
    </div>
  );
}
