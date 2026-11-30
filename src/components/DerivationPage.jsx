import { memo, useEffect, useRef, useState } from "react";
import NotebookPage, { Row } from "./NotebookPage.jsx";
import DerivationSection from "./DerivationSection.jsx";
import MatrixVisualization from "./MatrixVisualization.jsx";
import MarginalNote from "./MarginalNote.jsx";
import Tex from "./Tex.jsx";
import { getCaseNote } from "../utils/marginalia.js";
import { pad2 } from "../utils/format.js";

function workings(mode) {
  const s = mode === "rlc" ? { y: "q", m: "L", c: "R", k: "\\tfrac{1}{C}" } : { y: "y", m: "m", c: "c", k: "k" };
  return {
    1: (
      <div className="space-y-1 text-[1.02rem]">
        <p className="small-caption">Try an exponential: every derivative is a multiple of the function itself.</p>
        <Tex display tex={`${s.y}=e^{rt},\\qquad ${s.y}'=r\\,e^{rt},\\qquad ${s.y}''=r^{2}e^{rt}`} />
        <Tex display tex={`${s.m}\\,r^{2}e^{rt}+${s.c}\\,r\\,e^{rt}+${s.k}\\,e^{rt}=0`} />
        <Tex display tex={`\\left(${s.m}\\,r^{2}+${s.c}\\,r+${s.k}\\right)e^{rt}=0\\;\\Longrightarrow\\;${s.m}\\,r^{2}+${s.c}\\,r+${s.k}=0\\quad(e^{rt}\\neq0)`} />
      </div>
    ),
    2: (
      <div className="text-[1.02rem]">
        <p className="small-caption">The sign of the discriminant decides the form of the roots.</p>
        <Tex display tex={`D=${s.c}^{2}-4${s.m}${s.k}\\;\\begin{cases}>0 & \\text{two distinct real roots (overdamped)}\\\\ =0 & \\text{one repeated real root (critical)}\\\\ <0 & \\text{complex conjugate roots (oscillatory)}\\end{cases}`} />
      </div>
    ),
    3: (
      <div className="text-[1.02rem]">
        <p className="small-caption">Complete the square, or apply the quadratic formula to {mode === "rlc" ? "L r² + R r + 1/C = 0" : "m r² + c r + k = 0"}.</p>
        <Tex display tex={`r_{1,2}=\\dfrac{-${s.c}\\pm\\sqrt{${s.c}^{2}-4${s.m}${s.k}}}{2${s.m}}`} />
      </div>
    ),
  };
}

/** Section 05: ten numbered steps, rendered from the backend's walkthrough. */
function DerivationPage({ model, page }) {
  const [active, setActive] = useState(1);
  const refs = useRef({});
  const { steps, analysis, mode } = model;
  const caseId = analysis?.damping_case;
  const note = getCaseNote(mode, caseId);
  const work = workings(mode);
  const sym = mode === "rlc" ? { y: "q", D: "D = R^2 - 4L/C" } : { y: "y", D: "D = c^2 - 4mk" };

  useEffect(() => {
    const els = Object.values(refs.current).filter(Boolean);
    if (!els.length || typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(Number(visible[0].target.dataset.step));
      },
      { rootMargin: "-18% 0px -62% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [model.id]);

  const margins = {
    1: (
      <MarginalNote variant="hand">
        Try <Tex tex={`${sym.y}=e^{rt}`} />. Every derivative stays proportional to <Tex tex={sym.y} />.
      </MarginalNote>
    ),
    2: (
      <>
        <MarginalNote variant="hand">Observe the sign of the discriminant.</MarginalNote>
        <MarginalNote variant="definition" title="Discriminant" tex={sym.D}>It decides whether the roots are real, repeated or complex.</MarginalNote>
      </>
    ),
    3: <MarginalNote variant="note" title="Reading the roots">{note.roots || "The roots set the exponents of the solution."}</MarginalNote>,
    4: <MarginalNote variant="definition" title="General solution" tex="C_1,\ C_2">Two arbitrary constants for a second-order equation; the initial conditions will fix them.</MarginalNote>,
    5: <MarginalNote variant="note" title="Why check?">W ≠ 0 means the two fundamental solutions are linearly independent, so no solution is missed.</MarginalNote>,
    6: <MarginalNote variant="hand">This is just Gaussian elimination — worked in full.</MarginalNote>,
    7: <MarginalNote variant="figure" title="See Fig. 4">The solid curve in §04 is this expression, sampled by the solver.</MarginalNote>,
    8: <MarginalNote variant="figure" title="See §06">Independent verification repeats these checks against RK4.</MarginalNote>,
    9: <MarginalNote variant="definition" title="State matrix" tex={"X=\\begin{bmatrix}" + sym.y + "\\\\ " + sym.y + "'\\end{bmatrix}"}>Eigenvalues of A must equal the characteristic roots.</MarginalNote>,
    10: <MarginalNote variant="hand">{note.physical || "Read the response physically."}</MarginalNote>,
  };

  return (
    <NotebookPage
      id="derivation"
      number={5}
      page={page}
      title="Derivation"
      subtitle="Each step is read from the backend walkthrough, with your numbers substituted."
      footnotes={[
        "Step text and formulae are produced by the Python engine (oscillator/steps.py); this page typesets them.",
        "Row operations in step 06 are the exact trace recorded by Gaussian elimination.",
      ]}
    >
      {/* progress ruler */}
      <nav aria-label="Derivation progress" className="sticky top-[5rem] xl:top-[3.1rem] z-20 -mx-2 border-y border-[var(--rule)] bg-[rgba(244,240,229,0.97)] px-2 py-1.5">
        <ol className="m-0 flex list-none items-center gap-0.5 p-0">
          {steps.map((s, i) => {
            const n = i + 1;
            return (
              <li key={n} className="flex-1">
                <a
                  href={`#step-${n}`}
                  aria-current={active === n ? "step" : undefined}
                  aria-label={`Step ${n}: ${s.title}`}
                  className="group block text-center no-underline"
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById(`step-${n}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                >
                  <span className="mono block text-[0.75rem] font-medium" style={{ color: active === n ? "var(--vermilion)" : n < active ? "var(--ink)" : "var(--graphite)", fontWeight: active === n ? 600 : 400 }}>
                    {pad2(n)}
                  </span>
                  <span className="mt-0.5 block h-[3px]" style={{ background: n <= active ? "var(--ink)" : "var(--rule-soft)", transition: "background .3s", opacity: n === active ? 1 : 0.7 }} />
                </a>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="space-y-14">
        {steps.map((step, i) => {
          const n = i + 1;
          const common = {
            number: n,
            step,
            active: active === n,
            margin: margins[n],
            ref: (el) => (refs.current[n] = el),
          };
          if (n === 6) {
            return (
              <DerivationSection key={`${model.id}-${n}`} {...common} resultLabel="">
                <div className="mt-4">
                  <MatrixVisualization data={step.result} />
                </div>
              </DerivationSection>
            );
          }
          if (n === 7) return <DerivationSection key={`${model.id}-${n}`} {...common} resultLabel="Particular solution" />;
          if (n === 8)
            return (
              <DerivationSection
                key={`${model.id}-${n}`}
                {...common}
                resultLabel="Checks performed by the backend"
              />
            );
          return <DerivationSection key={`${model.id}-${n}`} {...common} resultLabel={n === 4 ? "With the computed roots" : "With these values"} working={work[n]} />;
        })}
      </div>

      <Row>
        <p className="small-caption border-t border-[var(--rule)] pt-3 text-center !text-[0.8rem]">
          <span className="font-display text-[1.05rem] italic">Q.E.D.</span> — continue to §06 for the independent check, or §07 for the physical reading.
        </p>
      </Row>
    </NotebookPage>
  );
}

export default memo(DerivationPage);
