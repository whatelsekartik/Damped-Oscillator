import { motion, useReducedMotion } from "framer-motion";
import { pad2 } from "../utils/format.js";

/** One row of the editorial grid: main content + a narrow marginal column. */
export function Row({ children, margin, className = "", marginClassName = "" }) {
  return (
    <div className={`grid grid-cols-1 gap-x-12 gap-y-3 lg:grid-cols-[minmax(0,1fr)_14.5rem] ${className}`}>
      <div className="min-w-0">{children}</div>
      {margin ? (
        <div className={`min-w-0 lg:pt-1 ${marginClassName}`}>
          <div className="space-y-4 border-t border-dashed border-[var(--rule-soft)] pt-3 lg:border-0 lg:pt-0">{margin}</div>
        </div>
      ) : (
        <div className="hidden lg:block" />
      )}
    </div>
  );
}

/** A numbered sub-heading with a fine rule, used inside pages. */
export function SubHeading({ number, children, id, aside }) {
  return (
    <div className="mt-12 first:mt-0">
      <div className="flex items-baseline gap-3">
        {number && <span className="mono text-[0.75rem] font-medium tracking-wider text-[var(--vermilion)]">{number}</span>}
        <h3 id={id} className="font-display text-[1.75rem] font-medium leading-tight tracking-[0.005em] text-[var(--ink)]">
          {children}
        </h3>
        {aside && <span className="ml-auto eyebrow hidden sm:block">{aside}</span>}
      </div>
      <div className="rule mt-2" />
    </div>
  );
}

/** Equation with right-aligned number. */
export function Numbered({ number, children }) {
  return (
    <div className="relative my-4 flex items-center gap-3">
      <div className="min-w-0 flex-1 overflow-x-auto">{children}</div>
      <span className="mono shrink-0 text-[0.8rem] text-[var(--graphite)]" aria-label={`Equation ${number}`}>
        ({number})
      </span>
    </div>
  );
}

/**
 * A sheet of the notebook.
 * number: section number (1–7); page: printed page number.
 */
export default function NotebookPage({ id, number, page, title, subtitle, children, footnotes = [], tint }) {
  const reduce = useReducedMotion();
  return (
    <motion.section
      id={id}
      aria-labelledby={`${id}-title`}
      data-section={number}
      className="sheet mx-auto w-full"
      initial={reduce ? false : { opacity: 0, y: 34 }}
      whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ duration: 0.75, ease: [0.2, 0.7, 0.2, 1] }}
    >
      <div className="sheet-shade" aria-hidden="true" />
      <div className="relative z-[1] px-5 pb-8 pt-6 sm:px-10 lg:px-16 lg:pb-10 lg:pt-8">
        {/* running head */}
        <div className="flex items-center justify-between gap-4 text-[0.75rem] font-semibold tracking-[0.15em] text-[var(--ink-soft)] uppercase">
          <span className="font-semibold">The Damped Oscillator</span>
          <span className="mono !tracking-[0.12em]">Notebook 001 · p. {pad2(page)}</span>
        </div>
        <div className="rule mt-2" />

        <header className="mt-9 mb-9 lg:mb-11">
          <div className="flex items-end gap-5">
            <span
              aria-hidden="true"
              className="font-display text-[4.2rem] leading-[0.8] font-medium text-transparent sm:text-[5.6rem] lg:text-[6.6rem]"
              style={{ WebkitTextStroke: "1px rgba(38,70,109,0.55)" }}
            >
              {pad2(number)}
            </span>
            <div className="min-w-0 pb-1">
              <p className="eyebrow">Section {pad2(number)}{tint ? ` · ${tint}` : ""}</p>
              <h2
                id={`${id}-title`}
                className="font-display text-[2.55rem] leading-[0.98] font-medium tracking-[-0.005em] text-[var(--ink)] sm:text-[3.4rem] lg:text-[4rem]"
              >
                {title}
              </h2>
            </div>
          </div>
          {subtitle && <p className="prose-body mt-4 max-w-2xl !text-[1.28rem] italic">{subtitle}</p>}
          <motion.div
            className="rule-double mt-5"
            style={{ transformOrigin: "left" }}
            initial={reduce ? false : { scaleX: 0 }}
            whileInView={reduce ? undefined : { scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.1, ease: [0.2, 0.7, 0.2, 1], delay: 0.15 }}
          />
        </header>

        <div className="space-y-10">{children}</div>

        {/* footnotes and folio */}
        <footer className="mt-14">
          {footnotes.length > 0 && (
            <div className="max-w-[40rem]">
              <div className="rule w-24" />
              <ol className="mt-2.5 space-y-1">
                {footnotes.map((note, index) => (
                  <li key={index} className="small-caption !text-[0.76rem]">
                    <sup className="mono mr-1 text-[var(--vermilion)]">{index + 1}</sup>
                    {note}
                  </li>
                ))}
              </ol>
            </div>
          )}
          <p className="mono mt-6 text-center text-[0.75rem] tracking-[0.3em] text-[var(--ink-soft)]">— {page} —</p>
        </footer>
      </div>
    </motion.section>
  );
}
