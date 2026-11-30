import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Tex from "./Tex.jsx";
import { Numbered } from "./NotebookPage.jsx";

const TERMS = {
  mechanical: [
    { id: "inertia", tex: "m\\,y''", word: "inertia", color: "var(--prussian)",
      title: "Inertia — m y″",
      body: "Mass times acceleration. A larger m resists changes of velocity, so the system responds more slowly and, if it oscillates, does so at a lower frequency." },
    { id: "dissipation", tex: "c\\,y'", word: "dissipation", color: "var(--vermilion)",
      title: "Dissipation — c y′",
      body: "A force proportional to velocity that always opposes motion. It is the only term that removes energy from the system; with c = 0 the motion never decays." },
    { id: "restoring", tex: "k\\,y", word: "restoring force", color: "var(--moss)",
      title: "Restoring force — k y",
      body: "The spring pulls the mass back toward y = 0 with a force proportional to displacement. It is what makes oscillation possible." },
  ],
  rlc: [
    { id: "inertia", tex: "L\\,q''", word: "inductive voltage", color: "var(--prussian)",
      title: "Inductive voltage — L q″ = L i′",
      body: "The inductor voltage. Inductance opposes changes in current, analogous to how mass opposes changes in velocity." },
    { id: "dissipation", tex: "R\\,q'", word: "resistive drop", color: "var(--vermilion)",
      title: "Resistive loss — R q′ = R i",
      body: "The voltage drop across the resistor. It converts electrical energy into heat; with R = 0 there is no resistive loss." },
    { id: "restoring", tex: "\\tfrac{1}{C}\\,q", word: "capacitor voltage", color: "var(--moss)",
      title: "Capacitor voltage — q / C",
      body: "The capacitor voltage drives charge back toward q = 0 — the circuit counterpart of a spring's restoring force." },
  ],
};

function Brace({ color }) {
  return (
    <svg viewBox="0 0 100 14" preserveAspectRatio="none" className="block h-[11px] w-full" aria-hidden="true">
      <path d="M1 1 Q1 7 11 7 H44 Q50 7 50 13 Q50 7 56 7 H89 Q99 7 99 1" fill="none" stroke={color} strokeWidth="1.1" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** The governing equation, each term an interactive annotation. */
export default function EquationBlock({ mode }) {
  const [active, setActive] = useState("inertia");
  const reduce = useReducedMotion();
  const terms = TERMS[mode];
  const current = terms.find((t) => t.id === active) || terms[0];

  return (
    <div>
      <Numbered number="1">
        <div className="flex flex-wrap items-end justify-center gap-x-1.5 gap-y-5 px-1 py-4 sm:gap-x-3" role="group" aria-label="Terms of the governing equation. Select a term to read its meaning.">
          {terms.map((term, index) => (
            <div key={term.id} className="flex items-end gap-1.5 sm:gap-3">
              {index > 0 && <Tex tex="+" className="mb-[1.55rem] text-[1.8rem] sm:text-[2.4rem]" />}
              <button
                type="button"
                onClick={() => setActive(term.id)}
                onMouseEnter={() => setActive(term.id)}
                onFocus={() => setActive(term.id)}
                aria-pressed={active === term.id}
                aria-label={`${term.word}: ${term.title}`}
                className="group cursor-pointer text-center focus-visible:outline-offset-4"
              >
                <span className="block text-[1.9rem] sm:text-[2.9rem] lg:text-[3.3rem]" style={{ opacity: active === term.id ? 1 : 0.62, transition: "opacity .25s" }}>
                  <Tex tex={term.tex} />
                </span>
                <span className="mt-1 block" style={{ opacity: active === term.id ? 1 : 0.45, transition: "opacity .25s" }}>
                  <Brace color={term.color} />
                </span>
                <span className="pencil mt-0.5 block text-[1.05rem] sm:text-[1.2rem]" style={{ color: term.color, transform: "rotate(-1deg)" }}>
                  {term.word}
                </span>
              </button>
            </div>
          ))}
          <Tex tex="=\,0" className="mb-[1.55rem] text-[1.8rem] sm:text-[2.9rem] lg:text-[3.3rem]" />
        </div>
      </Numbered>

      <div className="min-h-[5.6rem] border-t border-[var(--rule-soft)] pt-3" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={current.id + mode}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <p className="eyebrow normal-case" style={{ color: current.color }}>
              {current.title}
            </p>
            <p className="prose-body mt-1 max-w-[40rem] !text-[1.15rem]">{current.body}</p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
