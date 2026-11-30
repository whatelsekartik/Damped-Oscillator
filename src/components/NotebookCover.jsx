import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Tex from "./Tex.jsx";
import MechanicalDiagram from "./MechanicalDiagram.jsx";
import CircuitDiagram from "./CircuitDiagram.jsx";
import { PencilArrow } from "./MarginalNote.jsx";

const META = [
  ["Subject", "Damped oscillations"],
  ["Method", "Characteristic equation"],
  ["Systems", "Mechanical / Electrical"],
  ["Status", "Ready for investigation"],
];

/** The notebook's cover leaf. Opening lifts the sheet away to reveal the first page. */
export default function NotebookCover({ onOpen }) {
  const reduce = useReducedMotion();
  const openButtonRef = useRef(null);

  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    openButtonRef.current?.focus({ preventScroll: true });
    return () => {
      html.style.overflow = prev;
    };
  }, []);

  const rise = (delay) => ({
    initial: reduce ? false : { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.9, delay, ease: [0.2, 0.7, 0.2, 1] },
  });

  return (
    <motion.div
      className="fixed inset-0 z-[100] overflow-y-auto overflow-x-hidden"
      initial={false}
      exit={reduce ? { opacity: 0, transition: { duration: 0.25 } } : { y: "-104%", transition: { duration: 1.05, ease: [0.65, 0, 0.25, 1] } }}
      style={{ boxShadow: "0 30px 60px rgba(30,22,8,.45)" }}
    >
      <div className="desk flex min-h-full items-start justify-center px-3 py-4 sm:px-8 sm:py-8">
        <div className="sheet w-full max-w-[1120px]">
          <div className="sheet-shade" aria-hidden="true" />
          <div className="relative z-[1] px-6 pb-8 pt-6 sm:px-12 sm:pb-10 sm:pt-8 lg:px-20">
            <motion.div {...rise(0.05)} className="flex items-center justify-between gap-4 text-[0.75rem] font-semibold tracking-[0.15em] text-[var(--ink-soft)] uppercase">
              <span className="font-semibold">Physics / Mathematical Systems</span>
              <span className="mono !tracking-[0.18em]">Notebook 001</span>
            </motion.div>
            <div className="rule mt-2" />
            <div className="rule mt-[3px] opacity-50" />

            <header className="mt-10 text-center sm:mt-14">
              <motion.h1 {...rise(0.15)} className="font-display text-[3.2rem] leading-[0.92] font-medium tracking-[0.04em] text-[var(--ink)] sm:text-[5.6rem] lg:text-[7.6rem]">
                THE DAMPED
                <br />
                OSCILLATOR
              </motion.h1>
              <motion.p {...rise(0.3)} className="font-display mx-auto mt-5 text-[1.35rem] leading-snug italic text-[var(--ink-soft)] sm:text-[1.9rem]">
                Two physical systems.
                <br className="sm:hidden" /> One mathematical framework.
              </motion.p>
            </header>

            <motion.div {...rise(0.45)} className="relative mx-auto mt-9 flex max-w-[44rem] items-center justify-center">
              <div className="border-y border-[var(--rule)] px-4 py-3 text-[1.9rem] sm:px-10 sm:text-[3rem]" aria-label="The equation m y double prime plus c y prime plus k y equals zero">
                <Tex display tex="m\,y''+c\,y'+k\,y=0" />
              </div>
              <div className="absolute -right-2 top-[108%] hidden w-48 sm:block lg:-right-24">
                <PencilArrow className="rotate-[200deg] scale-y-[-1]" width={52} />
                <p className="pencil -mt-1 text-[1.35rem]" style={{ transform: "rotate(-3deg)" }}>One equation.<br />Two interpretations.</p>
              </div>
            </motion.div>
            <p className="pencil mt-3 text-center text-[1.3rem] sm:hidden" style={{ transform: "rotate(-1.5deg)" }}>One equation. Two interpretations.</p>

            <motion.p {...rise(0.55)} className="eyebrow mt-8 text-center !tracking-[0.3em]">
              Mechanical dynamics <span className="mx-2 text-[var(--vermilion)]">/</span> Electrical dynamics
            </motion.p>

            <motion.div {...rise(0.65)} className="mx-auto mt-4 grid max-w-[52rem] items-end gap-x-8 gap-y-3 sm:grid-cols-2">
              <figure className="m-0">
                <MechanicalDiagram y={0.55} v={0} yMax={1} vMax={1} units={false} detail={false} title="Mass, spring and damper" />
                <figcaption className="small-caption text-center !text-[0.8rem]"><span className="eyebrow">Plate A</span> · mass, spring, damper</figcaption>
              </figure>
              <figure className="m-0">
                <CircuitDiagram q={0.6} i={0} q0={0} qMax={1} iMax={1} units={false} detail={false} title="Inductor, resistor and capacitor in series" />
                <figcaption className="small-caption text-center !text-[0.8rem]"><span className="eyebrow">Plate B</span> · inductor, resistor, capacitor</figcaption>
              </figure>
            </motion.div>

            <motion.div {...rise(0.8)} className="mt-9 grid items-end gap-6 border-t border-[var(--rule)] pt-5 md:grid-cols-[1fr_auto]">
              <dl className="mono grid grid-cols-1 gap-x-8 gap-y-1 text-[0.75rem] font-medium tracking-[0.06em] text-[var(--ink-soft)] sm:grid-cols-2">
                {META.map(([k, v]) => (
                  <div key={k} className="flex gap-2">
                    <dt className="w-[5.2rem] shrink-0 text-[var(--graphite)] uppercase">{k}:</dt>
                    <dd className="m-0 uppercase">{v}</dd>
                  </div>
                ))}
              </dl>
              <button ref={openButtonRef} type="button" className="ink-button justify-center" onClick={onOpen}>
                Open notebook <ArrowRight size={14} aria-hidden="true" />
              </button>
            </motion.div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
