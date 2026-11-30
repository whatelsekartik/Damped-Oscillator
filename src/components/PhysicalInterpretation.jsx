import { memo } from "react";
import NotebookPage, { Row, SubHeading } from "./NotebookPage.jsx";
import MarginalNote from "./MarginalNote.jsx";
import BackendText from "./BackendText.jsx";
import Tex from "./Tex.jsx";
import { MODES, CASE_LABELS } from "../utils/presets.js";
import { getCaseNote } from "../utils/marginalia.js";
import { texComplex } from "../utils/format.js";

function Fact({ q, a, basis }) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 border-b border-[var(--rule-soft)] py-2">
      <div>
        <p className="font-display text-[1.2rem] leading-tight">{q}</p>
        <p className="small-caption !text-[0.76rem]">{basis}</p>
      </div>
      <p className="mono text-[0.8rem] tracking-wider uppercase" style={{ color: a ? "var(--moss)" : "var(--graphite)" }}>{a ? "yes" : "no"}</p>
    </div>
  );
}

/** Section 07 — the discussion. Text comes from the backend's explanations. */
function PhysicalInterpretation({ model, page }) {
  const { steps, analysis: a, mode, params } = model;
  const mechanical = mode === "mechanical";
  const m = MODES[mode];
  const roots = a?.roots;
  const complex = roots ? Math.abs(roots[0].im) > 1e-12 : null;
  const decays = roots ? roots.every((r) => r.re < -1e-12) : null;
  const dissipates = params.c > 0;
  const other = mechanical ? "series RLC circuit" : "mass–spring–damper";
  const caseNote = getCaseNote(mode, a?.damping_case);
  const energyNote = mechanical
    ? "Mechanical energy leaves the oscillator through viscous damping when c > 0; with c = 0 there is no loss to the damper."
    : "The resistor converts electrical energy to heat when R > 0; with R = 0 there is no resistive loss.";

  return (
    <NotebookPage
      id="interpretation"
      number={7}
      page={page}
      title="Physical Interpretation"
      subtitle={`What the roots say about ${m.quantity.name.toLowerCase()} and the response — and how this ${m.name.toLowerCase()} compares with the ${other}.`}
      footnotes={["Statements below are either the backend's own text (steps 04 and 10) or direct readings of the computed roots."]}
    >
      <Row margin={<MarginalNote variant="hand">{caseNote.physical || "Read the response physically."}</MarginalNote>}>
        <SubHeading number="7.1">The calculated roots</SubHeading>
        {roots && (
          <div className="mt-3 flex flex-wrap items-baseline gap-x-8">
            {roots.map((r, i) => (
              <Tex key={i} tex={`r_{${i + 1}}=${texComplex(r)}`} className="text-[1.6rem]" />
            ))}
            <span className="eyebrow">{CASE_LABELS[a.damping_case]}</span>
          </div>
        )}
        <p className="prose-body mt-3 max-w-[40rem]">{steps[3]?.explanation}</p>
      </Row>

      <Row margin={<MarginalNote variant="note" title="Energy">{energyNote}</MarginalNote>}>
        <SubHeading number="7.2">Does it oscillate? Does it dissipate?</SubHeading>
        <div className="mt-2 max-w-[40rem]">
          {roots && (
            <>
              <Fact q="Does the response oscillate?" a={complex} basis="Complex characteristic roots ⇒ oscillatory response." />
              <Fact q="Does the response envelope decay?" a={decays} basis="Every root has a negative real part." />
            </>
          )}
          <Fact q="Is energy dissipated?" a={dissipates} basis={mechanical ? "Viscous coefficient c > 0." : "Resistance R > 0."} />
        </div>
      </Row>

      <Row margin={<MarginalNote variant="figure" title="From the backend">Natural frequency, damping ratio, period and time constant are computed in oscillator/steps.py.</MarginalNote>}>
        <SubHeading number="7.3">{steps[9]?.title}</SubHeading>
        <p className="prose-body mt-3 max-w-[40rem]">{steps[9]?.explanation}</p>
        <div className="mt-2 max-w-[40rem] border-l-2 border-[var(--prussian)] bg-[rgba(250,247,238,0.5)] py-2 pl-4">
          <BackendText text={steps[9]?.result} />
        </div>
      </Row>

      <Row margin={<MarginalNote variant="hand" tilt={-0.8}>Same equation, different symbols.</MarginalNote>}>
        <SubHeading number="7.4">Two systems, one mathematics</SubHeading>
        <p className="prose-body mt-3 max-w-[40rem]">
          {mechanical
            ? "In the selected mass–spring–damper model, mass m supplies inertia, viscous coefficient c removes mechanical energy, and stiffness k restores displacement toward equilibrium. Its electrical counterpart uses inductance L, resistance R and reciprocal capacitance 1/C; displacement y and velocity y′ correspond to charge q and current i."
            : "In the selected series RLC circuit, inductance L opposes changes in current, resistance R converts electrical energy to heat, and capacitor voltage drives charge toward q = 0. Its mechanical counterpart uses mass m, damping coefficient c and stiffness k; charge q and current i correspond to displacement y and velocity y′."}
        </p>
        <div className="tex-scroll mt-4 max-w-[40rem]">
          <table className="w-full border-collapse text-center">
            <caption className="small-caption mb-1 text-left !text-[0.78rem]">Table 2 — Mechanical–electrical correspondence</caption>
            <thead>
              <tr className="border-y border-[var(--ink)]">
                <th scope="col" className="eyebrow py-1">Mass–spring</th>
                <th scope="col" aria-hidden="true" />
                <th scope="col" className="eyebrow py-1">Series RLC</th>
              </tr>
            </thead>
            <tbody>
              {[["m", "L"], ["c", "R"], ["k", "1/C"], ["y", "q"], ["y'", "i"], ["y_0", "q_0"], ["v_0", "i_0"]].map(([x, y]) => (
                <tr key={x} className="border-b border-[var(--rule-soft)]">
                  <td className="py-1"><Tex tex={x} /></td>
                  <td className="text-[var(--graphite)]" aria-label="corresponds to">↔</td>
                  <td className="py-1"><Tex tex={y} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Row>
    </NotebookPage>
  );
}

export default memo(PhysicalInterpretation);
