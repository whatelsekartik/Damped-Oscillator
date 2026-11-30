import { useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import MechanicalDiagram from "./MechanicalDiagram.jsx";
import CircuitDiagram from "./CircuitDiagram.jsx";
import { MODES } from "../utils/presets.js";

const PLATES = [
  { id: "mechanical", fig: "Plate A", sub: "Mass · spring · damper", caption: "A mass on a frictionless rail, joined to a fixed support by a spring and a viscous damper in parallel." },
  { id: "rlc", fig: "Plate B", sub: "Inductor · resistor · capacitor", caption: "A source-free series loop; initial charge and current are specified independently. The same current flows through all three elements." },
];

/** Two drafted plates; choosing one switches the whole notebook. */
export default function SystemSelector({ mode, onChange }) {
  const reduce = useReducedMotion();
  const refs = useRef([]);
  const onKey = (e, index) => {
    if (["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      const next = (index + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) + PLATES.length) % PLATES.length;
      onChange(PLATES[next].id);
      refs.current[next]?.focus();
    }
  };
  return (
    <div role="radiogroup" aria-label="Physical system" className="grid gap-5 md:grid-cols-2">
      {PLATES.map((p, index) => {
        const selected = mode === p.id;
        return (
          <motion.button
            key={p.id}
            ref={(el) => (refs.current[index] = el)}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(p.id)}
            onKeyDown={(e) => onKey(e, index)}
            animate={{ y: selected ? -3 : 0, opacity: selected ? 1 : 0.68 }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 28 }}
            whileHover={reduce ? undefined : { opacity: 1 }}
            className="relative cursor-pointer text-left"
            style={{
              boxShadow: selected ? "0 10px 18px -12px rgba(40,30,10,.5), 0 0 0 1px var(--ink)" : "0 0 0 1px var(--rule)",
              background: "rgba(250,247,238,0.55)",
              transition: "box-shadow .3s",
            }}
          >
            <div className="graphpaper !shadow-none border-b border-[var(--rule)] px-2 py-2">
              {p.id === "mechanical" ? (
                <MechanicalDiagram y={0.45} v={0} yMax={1} vMax={1} units={false} detail={false} title="Mass, spring and damper" />
              ) : (
                <CircuitDiagram q={0} i={0} q0={0} qMax={1} iMax={1} units={false} detail={false} title="Inductor, resistor and capacitor in series" />
              )}
            </div>
            <div className="px-4 pb-4 pt-3">
              <div className="flex items-center justify-between">
                <span className="eyebrow !text-[0.62rem]" style={{ color: selected ? "var(--vermilion)" : undefined }}>
                  {p.fig} · {MODES[p.id].short}
                </span>
                <span className="mono text-[0.75rem] font-medium text-[var(--ink-soft)]">{selected ? "● selected" : "○"}</span>
              </div>
              <p className="font-display mt-1 text-[1.5rem] leading-tight font-medium">{p.sub}</p>
              <p className="small-caption mt-1 !text-[0.84rem]">{p.caption}</p>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}
