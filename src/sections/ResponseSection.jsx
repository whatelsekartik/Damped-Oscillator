import { memo } from "react";
import NotebookPage, { Row } from "../components/NotebookPage.jsx";
import MarginalNote from "../components/MarginalNote.jsx";
import ResponseGraph from "../components/ResponseGraph.jsx";
import PlaybackControls from "../components/PlaybackControls.jsx";
import { MODES } from "../utils/presets.js";

function ResponseSection({ model, page }) {
  const m = MODES[model.mode];
  return (
    <NotebookPage
      id="response"
      number={4}
      page={page}
      title="Response"
      subtitle={`${m.quantity.name} against time, plotted from the solver's ${model.trajectory.n} samples.`}
      footnotes={[
        `Curve: ${model.trajectory.n} backend samples from t = 0 to T, joined by a smooth spline; the cursor and marker use cubic Hermite interpolation of ${m.quantity.symbol} and its rate ${m.quantity.rate}.`,
      ]}
    >
      <Row
        margin={
          <>
            <MarginalNote variant="hand">Drag the cursor on the timeline and watch the marker follow.</MarginalNote>
            <MarginalNote variant="note" title="Tools">Zoom: drag a box. Pan: switch tool, then drag. Double-click resets the axes.</MarginalNote>
            <MarginalNote variant="figure" title="Fig. 4">
              The dashed line marks {m.quantity.symbol === "y" ? "equilibrium" : "zero charge"}, {m.quantity.symbol} = 0.
            </MarginalNote>
          </>
        }
      >
        <ResponseGraph model={model} />
        <div className="mt-4">
          <PlaybackControls label="Response playback" />
        </div>
      </Row>
    </NotebookPage>
  );
}

export default memo(ResponseSection);
