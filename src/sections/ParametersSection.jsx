import { memo } from "react";
import { ArrowDownRight } from "lucide-react";
import NotebookPage, { Row, SubHeading } from "../components/NotebookPage.jsx";
import MarginalNote from "../components/MarginalNote.jsx";
import ExperimentalPresets from "../components/ExperimentalPreset.jsx";
import ParameterEntry from "../components/ParameterEntry.jsx";
import Tex from "../components/Tex.jsx";
import { MODES, PARAM_ORDER, CASE_LABELS } from "../utils/presets.js";
import { sig, texSig, texComplex } from "../utils/format.js";

function Diagnostics({ model, pending }) {
  const a = model?.analysis;
  if (!a) return null;
  const cells = [
    { k: "Response", v: <span className="font-display text-[1.35rem] leading-none">{CASE_LABELS[a.damping_case]}</span> },
    { k: "Discriminant", v: <Tex tex={`D=${texSig(a.discriminant, 4)}`} /> },
    { k: "Natural frequency", v: <Tex tex={`\\omega_0=${sig(a.natural_frequency, 4)}`} /> },
    { k: "Damping ratio", v: a.damping_ratio === null ? <span className="mono text-[0.8rem]">undefined (k = 0)</span> : <Tex tex={`\\zeta=${sig(a.damping_ratio, 4)}`} /> },
    {
      k: "Roots",
      v: (
        <div className="space-y-0.5 leading-tight">
          {a.roots.map((r, i) => <Tex key={i} tex={`r_{${i + 1}}=${texComplex(r)}`} />)}
        </div>
      ),
    },
  ];
  return (
    <dl className="grid grid-cols-2 border border-[var(--rule)] bg-[rgba(250,247,238,0.5)] lg:grid-cols-5" aria-label="Diagnostics from the solver" style={{ opacity: pending ? 0.55 : 1, transition: "opacity .25s" }}>
      {cells.map((c, i) => (
        <div key={c.k} className={`min-w-0 px-3 py-2.5 ${i ? "lg:border-l border-[var(--rule)]" : ""} ${i % 2 ? "border-l border-[var(--rule)] lg:border-l" : ""} ${i > 1 ? "border-t border-[var(--rule)] lg:border-t-0" : ""}`}>
          <dt className="eyebrow">{c.k}</dt>
          <dd className="mt-1 min-w-0 text-[1.05rem] leading-tight">{c.v}</dd>
        </div>
      ))}
    </dl>
  );
}

function ParametersSection({ mode, params, setParam, applyPreset, solution, page }) {
  const m = MODES[mode];
  const pending = solution.status === "loading";
  return (
    <NotebookPage
      id="parameters"
      number={2}
      page={page}
      title="Parameters"
      subtitle="Enter the measurements. Every change is sent to the solver."
      footnotes={[
        "The preset curves are not drawings: each one is the backend's solution for that row's parameters.",
        mode === "rlc"
          ? "The circuit requires 1/C > 0, so it always has a restoring term; free motion is not available."
          : "With k = 0 the backend switches to its zero-stiffness and free-motion cases.",
      ]}
    >
      <Row
        margin={
          <>
            <MarginalNote variant="hand">Each sketch is the solver's own curve.</MarginalNote>
            <MarginalNote
              variant="note"
              title={mode === "rlc" ? "Critical resistance" : "Critical damping"}
            >
              The boundary where {mode === "rlc" ? "R² = 4L/C" : "c² = 4mk"} — the fastest non-oscillatory return {mode === "rlc" ? "of charge to zero" : "of displacement to equilibrium"}.
            </MarginalNote>
          </>
        }
      >
        <SubHeading number="2.1" aside="Select to load">Experimental conditions</SubHeading>
        <div className="mt-5">
          <ExperimentalPresets mode={mode} params={params} onSelect={applyPreset} />
          <p className="small-caption mt-2 max-w-[48rem]" role="note">
            On a static copy, only the recorded presets can be solved; custom values need the local Python solver (<code className="mono">python app.py</code>).
          </p>
        </div>
      </Row>

      <Row
        margin={
          <>
            <MarginalNote variant="definition" title="Damping ratio" tex={mode === "rlc" ? "\\zeta=\\frac{R}{2}\\sqrt{\\frac{C}{L}}" : "\\zeta=\\frac{c}{2\\sqrt{mk}}"}>ζ &lt; 1 oscillates, ζ = 1 is critical, ζ &gt; 1 is overdamped.</MarginalNote>
            <MarginalNote variant="hand" tilt={-1.6}>
              Change <Tex tex={m.params.c.tex} /> first and watch ζ.
            </MarginalNote>
          </>
        }
      >
        <SubHeading number="2.2" aside={m.short}>Table of parameters</SubHeading>
        <div className="mt-2" role="group" aria-label="Parameter table">
          {PARAM_ORDER.map((key) => (
            <ParameterEntry key={key + mode} id={`p-${key}`} name={key} def={m.params[key]} mode={mode} value={params[key]} onCommit={(v) => setParam(key, v)} />
          ))}
        </div>

        {solution.status === "error" && (
          <p role="alert" className="pencil mt-4 text-[1.3rem]" style={{ color: "var(--vermilion)" }}>
            ✎ {solution.unavailable
              ? "Custom values cannot be solved from this static copy. Start the local Flask solver with python app.py; diagnostics and plot still show the last solved case."
              : solution.error}
          </p>
        )}

        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between">
            <p className="eyebrow">Diagnostics</p>
            <p className="mono text-[0.75rem] font-medium text-[var(--ink-soft)]" role="status">{pending ? "recomputing…" : "up to date"}</p>
          </div>
          <Diagnostics model={solution.model} pending={pending} />
        </div>

        <p className="mt-5">
          <a href="#experiment" className="pen-button no-underline">
            Go to the experiment <ArrowDownRight size={13} aria-hidden="true" />
          </a>
        </p>
      </Row>
    </NotebookPage>
  );
}

export default memo(ParametersSection);
