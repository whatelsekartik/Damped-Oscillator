import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import SvgDefs from "./components/SvgDefs.jsx";
import NotebookCover from "./components/NotebookCover.jsx";
import NotebookNavigation, { IndexTabs, SECTIONS } from "./components/NotebookNavigation.jsx";
import DerivationPage from "./components/DerivationPage.jsx";
import VerificationSection from "./components/VerificationSection.jsx";
import PhysicalInterpretation from "./components/PhysicalInterpretation.jsx";
import SystemSection from "./sections/SystemSection.jsx";
import ParametersSection from "./sections/ParametersSection.jsx";
import ExperimentSection from "./sections/ExperimentSection.jsx";
import ResponseSection from "./sections/ResponseSection.jsx";
import { ClockProvider, useClockControls } from "./state/ClockContext.jsx";
import { useSolution } from "./state/useSolution.js";
import { DEFAULT_PARAMS } from "./utils/presets.js";

/** A new solution always restarts the experiment at t = 0. */
function ClockSync({ resetKey }) {
  const { reset } = useClockControls();
  useEffect(() => {
    // A fresh model must be inspected from its initial conditions, never from
    // the time reached by the previous solution. Reset also pauses playback.
    reset();
  }, [resetKey, reset]);
  return null;
}

function useActiveSection(enabled, deps) {
  const [active, setActive] = useState(SECTIONS[0].id);
  useEffect(() => {
    if (!enabled || typeof IntersectionObserver === "undefined") return undefined;
    const els = SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean);
    if (!els.length) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: "-30% 0px -60% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);
  return active;
}

function Placeholder({ solution }) {
  const failed = solution.status === "error";
  return (
    <div className="sheet mx-auto w-full">
      <div className="sheet-shade" aria-hidden="true" />
      <div className="relative z-[1] px-8 py-24 text-center">
        <p className="eyebrow">{failed ? "The solver could not be reached" : "Consulting the solver"}</p>
        <p className="font-display mt-3 text-[2rem] italic">{failed ? "No solution on the page yet." : "Working through the characteristic equation…"}</p>
        {failed && <p className="pencil mx-auto mt-4 max-w-md text-[1.3rem]" style={{ color: "var(--vermilion)" }} role="alert">✎ {solution.error}</p>}
      </div>
    </div>
  );
}

export default function NotebookApp() {
  const [opened, setOpened] = useState(false);
  const [mode, setModeState] = useState("mechanical");
  const [params, setParams] = useState(DEFAULT_PARAMS);
  const solution = useSolution(mode, params);
  const { model } = solution;

  const setMode = useCallback((next) => {
    setModeState(next);
    // RLC mode needs 1/C > 0
    setParams((p) => (next === "rlc" && p.k <= 0 ? { ...p, k: 1 } : p));
  }, []);
  const setParam = useCallback((key, value) => setParams((p) => (p[key] === value ? p : { ...p, [key]: value })), []);
  const applyPreset = useCallback((preset) => setParams({ ...preset.values }), []);

  const active = useActiveSection(opened && !!model, [model?.id]);

  const status = useMemo(() => {
    if (solution.status === "loading" && !model) return { label: "Solving…", color: "#b99a3e", title: "Waiting for the solver" };
    if (solution.status === "error" && solution.unavailable) {
      return { label: "Local solver needed", color: "var(--vermilion)", title: "Custom values require the local Python solver; the page is still showing the last solved response." };
    }
    if (solution.status === "error") return { label: "Solver error", color: "var(--vermilion)", title: solution.error || "" };
    if (model?.source === "archive") return { label: "Archive · solver offline", color: "#b99a3e", title: "Showing recorded backend responses; start the Flask server to solve arbitrary parameters." };
    if (solution.status === "loading") return { label: "Solving…", color: "#b99a3e", title: "Waiting for the solver" };
    return { label: "Solver connected", color: "var(--moss)", title: "Responses come from POST /api/solve" };
  }, [solution, model]);

  const returnToCover = useCallback(() => {
    setOpened(false);
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <SvgDefs />
      <a href="#system" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[200] focus:bg-[var(--paper)] focus:px-3 focus:py-2" onClick={(e) => { e.preventDefault(); setOpened(true); setTimeout(() => document.getElementById("system")?.focus(), 50); }}>
        Skip to the notebook
      </a>

      <div className="desk" aria-hidden={!opened ? true : undefined} inert={!opened ? true : undefined}>
        <NotebookNavigation active={active} onCover={returnToCover} status={status} />
        <div className="mx-auto flex max-w-[1320px] items-start px-3 pt-8 pb-16 sm:px-6 lg:pt-12">
          <main id="notebook" className="min-w-0 flex-1">
            {model ? (
              <ClockProvider duration={model.params.end}>
                <ClockSync resetKey={`${mode}:${JSON.stringify(params)}:${model.id}`} />
                <div className="space-y-10 lg:space-y-14">
                  <SystemSection mode={mode} onMode={setMode} page={2} />
                  <ParametersSection mode={mode} params={params} setParam={setParam} applyPreset={applyPreset} solution={solution} page={3} />
                  <ExperimentSection model={model} page={4} />
                  <ResponseSection model={model} page={5} />
                  <DerivationPage model={model} page={6} />
                  <VerificationSection model={model} page={7} />
                  <PhysicalInterpretation model={model} page={8} />
                </div>
              </ClockProvider>
            ) : (
              <Placeholder solution={solution} />
            )}

            <motion.footer className="mt-12 text-center" initial={false}>
              <p className="font-display text-[1.2rem] italic text-[var(--ink-soft)]">End of Notebook 001</p>
              <p className="small-caption mt-1">
                Mathematics by the Python engine · typeset with KaTeX · plotted with Plotly ·{" "}
                <button type="button" className="underline decoration-[var(--rule)] underline-offset-2 hover:text-[var(--ink)]" onClick={returnToCover}>
                  return to the cover
                </button>
              </p>
            </motion.footer>
          </main>
          <IndexTabs active={active} />
        </div>
      </div>

      <AnimatePresence>{!opened && <NotebookCover key="cover" onOpen={() => setOpened(true)} />}</AnimatePresence>
    </MotionConfig>
  );
}
