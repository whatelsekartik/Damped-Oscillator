import { memo, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BookOpen, X } from "lucide-react";
import { pad2 } from "../utils/format.js";

export const SECTIONS = [
  { id: "system", n: 1, name: "The System", short: "System", page: 2, tab: "#e8dfc7", blurb: "The equation and its two physical readings" },
  { id: "parameters", n: 2, name: "Parameters", short: "Parameters", page: 3, tab: "#dfe2cf", blurb: "Measurements and experimental conditions" },
  { id: "experiment", n: 3, name: "Experiment", short: "Experiment", page: 4, tab: "#d8dfe4", blurb: "The physical model in motion" },
  { id: "response", n: 4, name: "Response", short: "Response", page: 5, tab: "#e8d8d0", blurb: "The solution plotted on graph paper" },
  { id: "derivation", n: 5, name: "Derivation", short: "Derivation", page: 6, tab: "#e6e1cd", blurb: "Ten steps, with Gaussian elimination in full" },
  { id: "verification", n: 6, name: "Verification", short: "Verification", page: 7, tab: "#d9dde3", blurb: "Residual and RK4 cross-check" },
  { id: "interpretation", n: 7, name: "Interpretation", short: "Interpretation", page: 8, tab: "#e5dccf", blurb: "What the result means physically" },
];

export function jumpTo(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  el.setAttribute("tabindex", "-1");
  el.focus({ preventScroll: true });
}

/** Readable paper index tabs on wide screens. */
export function IndexTabs({ active }) {
  const reduce = useReducedMotion();
  return (
    <nav aria-label="Notebook index tabs" className="sticky top-[4.2rem] hidden h-fit w-[10.5rem] shrink-0 xl:block">
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0 pt-6">
        {SECTIONS.map((s) => {
          const on = active === s.id;
          return (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  jumpTo(s.id);
                }}
                aria-current={on ? "location" : undefined}
                aria-label={`${pad2(s.n)} — ${s.name}`}
                className="paper-tab flex min-h-[2.9rem] w-full items-center gap-2.5 px-3 py-2 no-underline"
                style={{
                  background: on ? "var(--paper)" : s.tab,
                  marginLeft: "-1px",
                  transform: `translateX(${on ? 7 : 0}px)`,
                  boxShadow: on ? "2px 3px 5px rgba(50,40,20,.28)" : undefined,
                  transition: reduce ? "none" : undefined,
                }}
              >
                <span className="mono shrink-0 text-[0.75rem] font-semibold" style={{ color: on ? "var(--vermilion)" : "var(--ink)" }}>{pad2(s.n)}</span>
                <span className="whitespace-nowrap text-[0.75rem] font-bold tracking-[0.06em] text-[var(--ink-soft)] uppercase">{s.short}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Slim running header: where am I, the index, and backend state. */
function NotebookNavigation({ active, onCover, status }) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const btn = useRef(null);
  const compactNav = useRef(null);
  const activeCompactLink = useRef(null);
  const current = SECTIONS.find((s) => s.id === active) || SECTIONS[0];

  useEffect(() => {
    const nav = compactNav.current;
    const link = activeCompactLink.current;
    if (!nav || !link) return;
    const navRect = nav.getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();
    if (linkRect.left < navRect.left) nav.scrollLeft -= navRect.left - linkRect.left;
    else if (linkRect.right > navRect.right) nav.scrollLeft += linkRect.right - navRect.right;
  }, [active]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-[rgba(60,48,22,0.3)] bg-[rgba(233,228,214,0.97)]" style={{ boxShadow: "0 6px 14px -10px rgba(40,30,10,.5)" }}>
      <div className="mx-auto flex h-[2.9rem] max-w-[1320px] items-center gap-3 px-3 sm:px-6">
        <button type="button" onClick={onCover} className="eyebrow !tracking-[0.2em] hover:text-[var(--ink)]" aria-label="Close the notebook and return to the cover">
          <span className="hidden sm:inline">Notebook 001 · </span>
          <span className="font-display text-[1.05rem] tracking-[0.04em] normal-case italic text-[var(--ink)]">Damped Oscillator</span>
        </button>

        <p className="mono ml-auto hidden text-[0.75rem] text-[var(--ink-soft)] sm:block" aria-live="polite">
          <span className="text-[var(--vermilion)]">{pad2(current.n)}</span> — {current.name}
          <span className="ml-3 text-[var(--graphite)]">p. {pad2(current.page)}</span>
        </p>

        <span className="mono hidden items-center gap-1.5 text-[0.75rem] font-semibold tracking-wider text-[var(--ink-soft)] uppercase md:flex" title={status.title}>
          <span className="inline-block h-[7px] w-[7px] rounded-full" style={{ background: status.color }} aria-hidden="true" />
          {status.label}
        </span>

        <button
          ref={btn}
          type="button"
          className="pen-button ml-auto sm:ml-0"
          aria-expanded={open}
          aria-controls="notebook-index"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X size={13} aria-hidden="true" /> : <BookOpen size={13} aria-hidden="true" />} Index
        </button>
      </div>

      {/* compact section strip for narrower screens */}
      <nav aria-label="Sections" className="border-t border-[rgba(60,48,22,0.18)] xl:hidden">
        <ul ref={compactNav} className="m-0 flex list-none gap-0 overflow-x-auto p-0 px-2">
          {SECTIONS.map((s) => {
            const on = active === s.id;
            return (
              <li key={s.id} className="shrink-0">
                <a
                  ref={on ? activeCompactLink : undefined}
                  href={`#${s.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    jumpTo(s.id);
                  }}
                  aria-current={on ? "location" : undefined}
                  className="mono inline-flex items-center gap-1.5 whitespace-nowrap px-2.5 py-2 text-[0.75rem] no-underline"
                  style={{
                    color: on ? "var(--ink)" : "var(--ink-soft)",
                    borderBottom: `2px solid ${on ? "var(--vermilion)" : "transparent"}`,
                    fontWeight: on ? 700 : 500,
                  }}
                >
                  <span>{pad2(s.n)}</span>
                  <span className="font-sans text-[0.75rem] font-semibold tracking-[0.06em] uppercase">{s.short}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            id="notebook-index"
            role="dialog"
            aria-label="Index"
            initial={reduce ? false : { opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="sheet absolute top-full right-2 left-2 mx-auto mt-2 max-w-[34rem] px-6 py-5 sm:right-6 sm:left-auto"
          >
            <div className="relative z-[1]">
              <p className="eyebrow">Index</p>
              <div className="rule mt-1" />
              <ol className="m-0 list-none p-0">
                {SECTIONS.map((s) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        setOpen(false);
                        jumpTo(s.id);
                      }}
                      className="group flex items-baseline gap-2 py-1.5 no-underline"
                    >
                      <span className="mono text-[0.75rem] font-medium text-[var(--vermilion)]">{pad2(s.n)}</span>
                      <span className="font-display text-[1.35rem] leading-none text-[var(--ink)] group-hover:italic">{s.name}</span>
                      <span className="mx-1 flex-1 translate-y-[-3px] border-b border-dotted border-[var(--rule)]" aria-hidden="true" />
                      <span className="mono text-[0.75rem] text-[var(--ink-soft)]">{s.page}</span>
                    </a>
                    <p className="small-caption pl-7">{s.blurb}</p>
                  </li>
                ))}
              </ol>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

export default memo(NotebookNavigation);
