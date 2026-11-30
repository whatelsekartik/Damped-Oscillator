import { memo, useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import NotebookPage, { Row } from "../components/NotebookPage.jsx";
import MarginalNote from "../components/MarginalNote.jsx";
import SimulationStage from "../components/SimulationStage.jsx";
import Readouts from "../components/Readouts.jsx";
import PlaybackControls from "../components/PlaybackControls.jsx";
import { useClockControls, useClockTime } from "../state/ClockContext.jsx";
import { fixed } from "../utils/format.js";
import { MODES } from "../utils/presets.js";

function ClockCaption({ model }) {
  const t = useClockTime();
  const m = MODES[model.mode];
  return (
    <figcaption className="small-caption mt-2">
      <span className="eyebrow" style={{ color: "var(--vermilion)" }}>Fig. 3</span> — Plate {m.plate}, {m.name.toLowerCase()}, at <span className="mono">t = {fixed(t, 3)} s</span>. The drawn state is the solver's {m.quantity.name.toLowerCase()} interpolated at this instant.
    </figcaption>
  );
}

function ExperimentSection({ model, page }) {
  const reduce = useReducedMotion();
  const clock = useClockControls();
  const ref = useRef(null);
  const started = useRef(false);
  const m = MODES[model.mode];

  // the experiment begins by itself the first time it comes into view
  useEffect(() => {
    const el = ref.current;
    if (!el || reduce || typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && !started.current) {
          started.current = true;
          clock.play();
        }
      },
      { threshold: 0.45 }
    );
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce]);

  const mech = model.mode === "mechanical";
  return (
    <NotebookPage
      id="experiment"
      number={3}
      page={page}
      title="Experiment"
      subtitle={mech
        ? "A mass moves from its specified initial position and velocity under the computed solution."
        : "A source-free series RLC circuit evolves from its specified initial charge and current."}
      footnotes={[
        mech
          ? "The drawn displacement is scaled so the largest excursion of y(t) in the window fills the drawing; the spring and damper stretch with it."
          : "Carriers advance by the charge that has passed, q(t) − q(0), scaled to the drawing. Charge is conserved around a series loop, so this is exact.",
        "One playback clock drives the drawing, the readouts and the graph cursor in §04.",
      ]}
    >
      <Row
        margin={
          <>
            <MarginalNote variant="hand">The graph and the {mech ? "mass" : "current"} share one clock.</MarginalNote>
            {mech ? (
              <MarginalNote variant="note" title="Reading the drawing">Dashed line: equilibrium. Red arrow: displacement y. Blue arrow: velocity y′.</MarginalNote>
            ) : (
              <MarginalNote variant="note" title="Reading the drawing">Dots: charge carriers. Blue arrow: current i. Plate signs show the sign of q.</MarginalNote>
            )}
          </>
        }
      >
        <div ref={ref}>
          <figure className="m-0">
            <SimulationStage model={model} />
            <ClockCaption model={model} />
          </figure>
          <div className="mt-5 space-y-4">
            <Readouts model={model} />
            <PlaybackControls label="Experiment playback" />
          </div>
        </div>
      </Row>
    </NotebookPage>
  );
}

export default memo(ExperimentSection);
