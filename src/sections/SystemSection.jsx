import { memo } from "react";
import NotebookPage, { Row, SubHeading } from "../components/NotebookPage.jsx";
import MarginalNote from "../components/MarginalNote.jsx";
import EquationBlock from "../components/EquationBlock.jsx";
import SystemSelector from "../components/SystemSelector.jsx";
import Tex from "../components/Tex.jsx";
import { MODES } from "../utils/presets.js";

function SystemSection({ mode, onMode, page }) {
  const m = MODES[mode];
  return (
    <NotebookPage
      id="system"
      number={1}
      page={page}
      title="The System"
      subtitle="One homogeneous, second-order, linear differential equation — two physical readings."
      footnotes={[
        "Homogeneous: there is no external forcing term. The response is determined only by the initial conditions.",
        mode === "rlc"
          ? "Here q is the capacitor charge and i = q′ is the current in the series loop."
          : "Here y is the displacement from equilibrium and y′ is the mass's velocity.",
      ]}
    >
      <Row
        margin={
          <>
            <MarginalNote variant="hand">One equation. Two interpretations.</MarginalNote>
            <MarginalNote variant="definition" title="Order" tex={mode === "rlc" ? "q''" : "y''"}>Highest derivative present. Integrating twice introduces two constants.</MarginalNote>
          </>
        }
      >
        <p className="prose-body max-w-[40rem] first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-[4.4rem] first-letter:leading-[0.8] first-letter:text-[var(--prussian)]">
          {mode === "mechanical"
            ? "Set the mass to its specified displacement and velocity. Inertia, viscous damping and the spring's restoring force act together; the initial state determines the response."
            : "Set the source-free circuit to its specified charge and current. Inductance, resistance and capacitor voltage act together; the initial state determines the response."}
        </p>
        <div className="mt-6">
          <EquationBlock mode={mode} />
        </div>
      </Row>

      <Row
        margin={
          <>
            <MarginalNote variant="figure" title="Plates A & B">Choose the reading. The mathematics below does not change — only the vocabulary does.</MarginalNote>
            <MarginalNote variant="note" title="Keyboard">Arrow keys move between plates.</MarginalNote>
          </>
        }
      >
        <SubHeading number="1.1" aside="Select a system">Two readings of the equation</SubHeading>
        <div className="mt-5">
          <SystemSelector mode={mode} onChange={onMode} />
        </div>
        <p className="small-caption mt-4 max-w-[40rem]">
          Currently reading: <strong className="font-semibold text-[var(--ink)]">{m.name}</strong> —{" "}
          {mode === "mechanical" ? (
            <>
              the unknown is the displacement <Tex tex="y(t)" /> from equilibrium; velocity is <Tex tex="y'(t)" />.
            </>
          ) : (
            <>
              the unknown is the capacitor charge <Tex tex="q(t)" />; the current is <Tex tex="i(t)=q'(t)" />.
            </>
          )}
        </p>
      </Row>
    </NotebookPage>
  );
}

export default memo(SystemSection);
