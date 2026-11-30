import { useEffect, useState } from "react";
import { solve } from "../services/api.js";
import { MODES, PRESETS, matchPreset } from "../utils/presets.js";
import { fixed } from "../utils/format.js";
import Tex from "./Tex.jsx";

const cache = new Map();

/** Real solver output for each preset, requested from the backend (small sample count). */
function usePresetCurves(mode) {
  const [curves, setCurves] = useState(() => cache.get(mode) || null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (cache.has(mode)) {
      setCurves(cache.get(mode));
      return undefined;
    }
    let live = true;
    setFailed(false);
    Promise.all(PRESETS.map((p) => solve(mode, p.values, { samples: 120 })))
      .then((results) => {
        const out = {};
        results.forEach((r, i) => {
          out[PRESETS[i].id] = { points: r.data.plot.points, damping: r.data.analysis?.damping_case, source: r.source };
        });
        cache.set(mode, out);
        if (live) setCurves(out);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [mode]);
  return { curves, failed };
}

function Thumbnail({ points, end }) {
  const W = 168;
  const H = 96;
  const padX = 8;
  const padY = 8;
  const maxAbs = Math.max(...points.map((p) => Math.abs(p.y)), 1e-9);
  const sx = (t) => padX + (t / end) * (W - 2 * padX);
  const sy = (y) => H / 2 - (y / maxAbs) * (H / 2 - padY);
  const d = points.map((p, i) => `${i ? "L" : "M"}${sx(p.t).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="graphpaper block w-full" role="img" aria-label="Response curve from the solver" preserveAspectRatio="xMidYMid meet" style={{ backgroundSize: "24px 24px, 24px 24px, 6px 6px, 6px 6px" }}>
      <line x1={padX} y1={H / 2} x2={W - padX} y2={H / 2} stroke="var(--prussian)" strokeWidth="0.8" strokeDasharray="4 3" />
      <line x1={padX} y1="4" x2={padX} y2={H - 4} stroke="var(--ink)" strokeWidth="0.8" />
      <path d={d} fill="none" stroke="var(--ink)" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** "Experimental conditions": four real parameter sets, each pictured by its own solution. */
export default function ExperimentalPresets({ mode, params, onSelect }) {
  const { curves, failed } = usePresetCurves(mode);
  const active = matchPreset(params);
  return (
    <div role="radiogroup" aria-label="Experimental conditions" className="grid gap-px border border-[var(--rule)] bg-[var(--rule)] sm:grid-cols-2 xl:grid-cols-4">
      {PRESETS.map((p) => {
        const on = active?.id === p.id;
        const curve = curves?.[p.id];
        return (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onSelect(p)}
            className="cursor-pointer p-3 text-left transition-colors"
            style={{ background: on ? "#faf7ee" : "var(--paper)", boxShadow: on ? "inset 0 0 0 1.5px var(--ink)" : undefined }}
          >
            <div className="min-h-[5.8rem]">
              {curve ? (
                <Thumbnail points={curve.points} end={p.values.end} />
              ) : (
                <div className="graphpaper flex h-[5.8rem] items-center justify-center small-caption">{failed ? "solver unavailable" : "solving…"}</div>
              )}
            </div>
            <div className="mt-2">
              <span className="font-display text-[1.35rem] leading-tight font-medium">{p.name}</span>
              <Tex tex={p.texByMode?.[mode] ?? p.tex} className="block text-[0.85rem] text-[var(--graphite)]" />
            </div>
            <p className="small-caption mt-0.5 !text-[0.78rem]">{p.behaviourByMode?.[mode] ?? p.behaviour}</p>
            <p className="mono mt-1.5 text-[0.75rem] text-[var(--ink-soft)]">
              {MODES[mode].params.c.tex} = {fixed(p.values.c, 1)} · {MODES[mode].params.k.tex} = {fixed(p.values.k, 1)}
              {curve?.damping && <span className="ml-1.5" style={{ color: "var(--moss)" }}>· {curve.damping}</span>}
            </p>
          </button>
        );
      })}
    </div>
  );
}
