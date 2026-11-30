import { memo, useMemo } from "react";
import { CheckCircle2, CircleAlert, CircleSlash, GitCompareArrows } from "lucide-react";
import NotebookPage, { Row, SubHeading } from "./NotebookPage.jsx";
import MarginalNote from "./MarginalNote.jsx";
import PlotCanvas, { axisStyle, INK, VERMILION, PRUSSIAN } from "./PlotCanvas.jsx";
import Tex from "./Tex.jsx";
import BackendText from "./BackendText.jsx";
import { MODES } from "../utils/presets.js";
import { sig, texNumber, texComplex, MINUS } from "../utils/format.js";

const STATUS = {
  verified: { label: "Verified", Icon: CheckCircle2, color: "var(--moss)" },
  comparison: { label: "Comparison available", Icon: GitCompareArrows, color: "var(--prussian)" },
  skipped: { label: "Verification skipped", Icon: CircleSlash, color: "var(--graphite)" },
  error: { label: "Error", Icon: CircleAlert, color: "var(--vermilion)" },
};

/** Status strictly from backend data. Without the structured block we never claim "verified". */
function resolveStatus(model) {
  const a = model.analysis;
  if (a && STATUS[a.status]) return a.status;
  const text = model.steps[7]?.result || "";
  if (/Numerical check skipped/i.test(text)) return "skipped";
  if (/Maximum absolute difference/i.test(text)) return "comparison";
  return "error";
}

const fmt = (x) => sig(x, 4);

function Sci({ value }) {
  if (value === null || value === undefined || !Number.isFinite(value)) return <span>—</span>;
  const abs = Math.abs(value);
  if (value !== 0 && (abs < 1e-3 || abs >= 1e5)) {
    const [m, e] = value.toExponential(3).split("e");
    return (
      <span>
        {m.replace("-", MINUS)}×10<sup>{e.replace("+", "").replace("-", MINUS)}</sup>
      </span>
    );
  }
  return <span>{fmt(value)}</span>;
}

function Check({ ok }) {
  return <span className="mono text-[0.75rem] font-semibold tracking-wider uppercase" style={{ color: ok ? "var(--moss)" : "var(--vermilion)" }}>{ok ? "✓ yes" : "✗ no"}</span>;
}

function Table({ caption, head, children }) {
  return (
    <div className="tex-scroll">
      <table className="mono w-full border-collapse text-[0.8rem]">
        <caption className="small-caption mb-1 text-left !text-[0.78rem]">{caption}</caption>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col" className="border-y border-[var(--ink)] px-2 py-1 text-right font-normal first:text-left">
                {typeof h === "string" ? h : h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function ComparisonPlot({ model }) {
  const q = MODES[model.mode].quantity;
  const tr = model.trajectory;
  const { data, layout, maxDifference } = useMemo(() => {
    const analytic = tr.series("y");
    const diff = model.rk4 ? model.rk4.y.map((y, i) => y - tr.Y[i]) : [];
    const maxDifference = diff.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
    const differenceLimit = maxDifference > 0
      ? maxDifference * 1.15
      : Math.max(1, tr.maxAbs("y")) * Number.EPSILON * 8;
    return {
      data: [
        { x: analytic.x, y: analytic.y, type: "scatter", mode: "lines", name: "Analytical", line: { color: INK, width: 1.6 }, xaxis: "x", yaxis: "y", hovertemplate: `t = %{x:.3f}<br>analytical = %{y:.6f}<extra></extra>` },
        { x: model.rk4.t, y: model.rk4.y, type: "scatter", mode: "lines", name: "RK4", line: { color: VERMILION, width: 1.1, dash: "dash" }, xaxis: "x", yaxis: "y", hovertemplate: `t = %{x:.3f}<br>RK4 = %{y:.6f}<extra></extra>` },
        { x: model.rk4.t, y: diff, type: "scatter", mode: "lines", name: "Difference", line: { color: PRUSSIAN, width: 1 }, xaxis: "x", yaxis: "y2", hovertemplate: `t = %{x:.3f}<br>RK4 − analytical = %{y:.3e}<extra></extra>` },
      ],
      layout: {
        height: 420,
        hovermode: "x",
        dragmode: "zoom",
        xaxis: axisStyle({ anchor: "y2", title: { text: "<i>t</i>  (s)", font: { family: "Cormorant Garamond, serif", size: 17, color: INK }, standoff: 6 } }),
        yaxis: axisStyle({ domain: [0.34, 1], title: { text: `<i>${q.symbol}</i>(<i>t</i>)`, font: { family: "Cormorant Garamond, serif", size: 17, color: INK }, standoff: 4 } }),
        yaxis2: axisStyle({ domain: [0, 0.22], range: [-differenceLimit, differenceLimit], autorange: false, exponentformat: "e", title: { text: "RK4 − analytical", font: { family: "Cormorant Garamond, serif", size: 14, color: PRUSSIAN }, standoff: 2 }, tickformat: ".1e", nticks: 4 }),
        margin: { l: 78, r: 18, t: 12, b: 54 },
      },
      maxDifference,
    };
  }, [model, tr, q.symbol]);
  return (
    <figure className="m-0">
      <div className="graphpaper">
        <PlotCanvas data={data} layout={layout} revision={`v${model.id}`} height={420} label="Analytical solution and RK4 numerical solution on the same axes, with their difference below" />
      </div>
      <figcaption className="small-caption mt-2 flex flex-wrap gap-x-5 gap-y-1">
        <span><span className="inline-block h-px w-6 translate-y-[-3px] bg-[var(--ink)]" /> Analytical (closed form)</span>
        <span><span className="inline-block w-6 translate-y-[-3px] border-t border-dashed border-[var(--vermilion)]" /> RK4 (independent integration)</span>
        <span><span className="inline-block h-px w-6 translate-y-[-3px] bg-[var(--prussian)]" /> Difference, lower panel</span>
        <span className="mono font-semibold text-[var(--ink)]">max |Δ| = <Sci value={maxDifference} /></span>
      </figcaption>
    </figure>
  );
}

/** Section 06 — everything displayed here was returned by the backend. */
function VerificationSection({ model, page }) {
  const a = model.analysis;
  const v = a?.verification;
  const status = resolveStatus(model);
  const S = STATUS[status];
  const q = MODES[model.mode].quantity;
  const mechanical = model.mode === "mechanical";
  const residualFormula = mechanical ? "m y″ + c y′ + k y" : "L q″ + R q′ + (1/C)q";
  const residualScale = mechanical ? "|m y″| + |c y′| + |k y|" : "|L q″| + |R q′| + |(1/C)q|";
  const rk4 = v?.rk4;

  const fullRk4 = !!rk4?.trajectory;
  const checkedDifference = rk4?.max_trajectory_difference ?? rk4?.max_difference_at_checks;
  const agreementLimit = v?.agreement_tolerance * Math.max(1, a?.max_abs_response ?? 1);

  let explanation;
  if (status === "verified") {
    explanation = fullRk4
      ? `The closed-form ${q.name.toLowerCase()} reproduces the initial data, satisfies the differential equation at the sampled times, and agrees with the full RK4 trajectory (max |Δ| = ${sig(rk4.max_trajectory_difference, 3)}).`
      : `The closed-form ${q.name.toLowerCase()} passes the initial-data and residual checks and agrees with the RK4 spot checks at t = 1 and 2. A full trajectory was not run: ${rk4?.reason || "the backend did not return one"}`;
  } else if (status === "comparison") {
    const differenceNote = checkedDifference != null && checkedDifference > agreementLimit
      ? ` The largest computed difference was ${sig(checkedDifference, 3)}, above the agreement limit ${sig(agreementLimit, 3)}.`
      : " At least one verification criterion fell outside its tolerance.";
    explanation = fullRk4
      ? `The full RK4 trajectory was computed, but the response is not declared verified.${differenceNote}`
      : `Only RK4 spot checks at t = 1 and 2 were completed; the full trajectory is partial or unavailable. ${rk4?.reason || "The backend did not return a full RK4 trajectory."}${differenceNote}`;
  } else if (status === "skipped") {
    explanation = `${rk4?.reason || model.steps[7]?.result.split("\n").find((l) => /skipped/i.test(l)) || "The RK4 comparison was skipped."} No independent RK4 check was run; the residual substitution is still reported.`;
  } else {
    explanation = a?.message || "The backend did not return verification data for this request.";
  }

  return (
    <NotebookPage
      id="verification"
      number={6}
      page={page}
      title="Independent Verification"
      subtitle="The closed form is checked against the differential equation and against a separate numerical solver."
      footnotes={[
        "RK4: classical fourth-order Runge–Kutta, step h = min(10⁻³, 0.5/|λ|max), as chosen by oscillator/verification.py.",
        `Residual tolerance: |r| ≤ 10⁻⁹(${residualScale}) + 10⁻¹²; RK4 agreement: max|Δ| ≤ 10⁻⁶·max(1, max|${q.symbol}|).`,
      ]}
    >
      <Row margin={<MarginalNote variant="hand">Never claim more than was computed.</MarginalNote>}>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-y-2 border-double py-3" style={{ borderColor: S.color }} role="status" aria-label={`Verification status: ${S.label}`}>
          <S.Icon size={26} strokeWidth={1.4} style={{ color: S.color }} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="eyebrow !text-[0.66rem] !tracking-[0.28em]" style={{ color: S.color }}>{S.label}</p>
            <p className="prose-body mt-1 !text-[1.08rem]">{explanation}</p>
          </div>
        </div>
        {model.source === "archive" && (
          <p className="small-caption mt-2 !text-[0.78rem]">
            Source: recorded backend response (archive). Every value was produced by the Python engine; the live server is not connected.
          </p>
        )}
      </Row>

      {v && (
        <>
          <Row margin={
            <MarginalNote variant="note" title="Residual">
              Substituting the {mechanical ? "displacement" : "charge"} solution into {residualFormula} should leave nothing but rounding error.
            </MarginalNote>
          }>
            <SubHeading number="6.1">Does it satisfy the equation?</SubHeading>
            <div className="mt-4 grid gap-6 xl:grid-cols-2">
              <Table caption="Initial data reproduced at t = 0" head={["", "computed", "input", "match"]}>
                {[["position", q.symbol + "(0)", q.symbol === "y" ? "y₀" : "q₀"], ["rate", q.rate + "(0)", q.symbol === "y" ? "v₀" : "i₀"]].map(([k, name, src]) => (
                  <tr key={k} className="border-b border-[var(--rule-soft)]">
                    <td className="px-2 py-1 text-left">{name}</td>
                    <td className="px-2 py-1 text-right"><Sci value={v.initial[k].computed} /></td>
                    <td className="px-2 py-1 text-right">{src} = <Sci value={v.initial[k].input} /></td>
                    <td className="px-2 py-1 text-right"><Check ok={v.initial[k].match} /></td>
                  </tr>
                ))}
              </Table>
              <Table caption={`Closed-form substitution · residual ≈ 0: ${v.residual.ok ? "yes" : "no"}`} head={["t", q.symbol, q.rate, q.rate + "′", "residual", "ok"]}>
                {v.residual.rows.map((r) => (
                  <tr key={r.t} className="border-b border-[var(--rule-soft)]">
                    <td className="px-2 py-1 text-left">{r.t}</td>
                    <td className="px-2 py-1 text-right"><Sci value={r.y} /></td>
                    <td className="px-2 py-1 text-right"><Sci value={r.v} /></td>
                    <td className="px-2 py-1 text-right"><Sci value={r.a} /></td>
                    <td className="px-2 py-1 text-right"><Sci value={r.residual} /></td>
                    <td className="px-2 py-1 text-right"><Check ok={r.ok} /></td>
                  </tr>
                ))}
              </Table>
            </div>
            <p className="small-caption mt-3 !text-[0.8rem]">
              Largest relative residual over the plotted window: <span className="mono"><Sci value={v.residual.max_relative_over_window} /></span>
            </p>
          </Row>

          <Row margin={<MarginalNote variant="figure" title="Fig. 6">Solid ink: closed form. Dashed red: RK4. They should lie on top of one another.</MarginalNote>}>
            <SubHeading number="6.2">Analytical against numerical</SubHeading>
            <div className="mt-4">
              {rk4?.trajectory ? (
                <ComparisonPlot model={model} />
              ) : (
                <div className="graphpaper flex min-h-[9rem] items-center justify-center p-6 text-center">
                  <p className="small-caption max-w-md !text-[0.9rem]">
                    {rk4?.performed
                      ? rk4.reason
                      : rk4?.reason || "No RK4 curve is available for this response."}
                  </p>
                </div>
              )}
            </div>
            {rk4 && (
              <dl className="mono mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-[0.8rem] sm:grid-cols-4">
                <div><dt className="eyebrow !text-[0.56rem]">RK4 step h</dt><dd><Sci value={rk4.step_size} /></dd></div>
                <div><dt className="eyebrow !text-[0.56rem]">max |Δ| at t = 1, 2</dt><dd><Sci value={rk4.max_difference_at_checks} /></dd></div>
                <div><dt className="eyebrow !text-[0.56rem]">max |Δ| over window</dt><dd><Sci value={rk4.max_trajectory_difference} /></dd></div>
                <div><dt className="eyebrow !text-[0.56rem]">tolerance</dt><dd>≤ <Sci value={v.agreement_tolerance} /> · max(1, max|y|)</dd></div>
              </dl>
            )}
          </Row>

          <Row margin={<MarginalNote variant="definition" title="Eigenvalues" tex="\det(A-\lambda I)=0">They must coincide with the characteristic roots found in step 03.</MarginalNote>}>
            <SubHeading number="6.3">State matrix, eigenvalues and Wronskian</SubHeading>
            <div className="mt-4 grid gap-6 md:grid-cols-2">
              <div>
                <p className="eyebrow !text-[0.6rem]">State matrix</p>
                <div className="tex-scroll text-[1.3rem]">
                  <Tex display tex={`A=\\begin{bmatrix}${a.state_matrix.map((row) => row.map((x) => texNumber(x)).join(" & ")).join("\\\\[3pt]")}\\end{bmatrix}`} />
                </div>
                <p className="eyebrow mt-2 !text-[0.6rem]">Eigenvalues</p>
                <div className="tex-scroll text-[1.15rem]">
                  <Tex display tex={a.eigenvalues.map((z, i) => `\\lambda_{${i + 1}}=${texComplex(z)}`).join(",\\;\\;")} />
                </div>
                <p className="small-caption mt-1 !text-[0.84rem]">Match the characteristic roots: <Check ok={a.eigenvalues_match_roots} /></p>
              </div>
              <div>
                <p className="eyebrow !text-[0.6rem]">Wronskian</p>
                <div className="tex-scroll text-[1.15rem]">
                  <Tex display tex={`W(0)=${texNumber(a.wronskian.at_zero)}`} />
                  <Tex display tex={`\\det\\!\\begin{bmatrix}\\cdot\\end{bmatrix}_{t=0}=${texNumber(a.wronskian.determinant)}`} />
                </div>
                <p className="small-caption mt-1 !text-[0.84rem]">Equal: <Check ok={a.wronskian.equal} /> &nbsp; Linearly independent: <Check ok={a.wronskian.independent} /></p>
              </div>
            </div>
          </Row>
        </>
      )}

      <Row>
        <SubHeading number="6.4" aside="From the backend, as written">Recorded verification text</SubHeading>
        <div className="mt-3 max-w-[44rem]">
          <BackendText text={model.steps[7]?.result} display={false} />
        </div>
      </Row>
    </NotebookPage>
  );
}

export default memo(VerificationSection);
