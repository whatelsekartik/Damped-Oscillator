import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Move, RotateCcw, Search, Waves } from "lucide-react";
import PlotCanvas, { axisStyle, INK, PRUSSIAN, VERMILION, GRAPHITE, Plotly } from "./PlotCanvas.jsx";
import { useClockFrame } from "../state/ClockContext.jsx";
import { MODES } from "../utils/presets.js";

/**
 * The response plotted on graph paper.  Data are the backend's samples.
 * The time cursor is an overlay driven by the central clock, so the graph can
 * never disagree with the physical model.
 */
export default function ResponseGraph({ model }) {
  // No per-frame React re-render: the cursor is placed imperatively from the
  // clock's rAF loop via useClockFrame below.
  const q = MODES[model.mode].quantity;
  const referenceLabel = q.symbol === "y" ? "Equilibrium y = 0" : "Zero charge q = 0";
  const [showV, setShowV] = useState(false);
  const [dragmode, setDragmode] = useState("zoom");
  const graphRef = useRef(null);
  const lineRef = useRef(null);
  const dotRef = useRef(null);
  const tRef = useRef(0);
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const data = useMemo(() => {
    const y = model.trajectory.series("y");
    const v = model.trajectory.series("v");
    return [
      {
        x: y.x, y: y.y, type: "scatter", mode: "lines", name: q.name,
        line: { color: INK, width: 1.5, shape: "spline", smoothing: 0.4 },
        hovertemplate: `t = %{x:.3f} s<br>${q.symbol}(t) = %{y:.4f} ${q.unit}<extra></extra>`,
      },
      {
        x: v.x, y: v.y, type: "scatter", mode: "lines", name: q.rateName, visible: showV ? true : "legendonly",
        line: { color: GRAPHITE, width: 1.1, dash: "dot", shape: "spline", smoothing: 0.4 },
        hovertemplate: `t = %{x:.3f} s<br>${q.rate}(t) = %{y:.4f} ${q.rateUnit}<extra></extra>`,
      },
    ];
  }, [model, q, showV]);

  const layout = useMemo(
    () => ({
      height: narrow ? 300 : 420,
      dragmode,
      hovermode: "x",
      xaxis: axisStyle({ title: { text: "<i>t</i>  (s)", font: { family: "Cormorant Garamond, serif", size: 17, color: INK }, standoff: 8 }, range: [0, model.params.end] }),
      yaxis: axisStyle({ title: { text: `<i>${q.symbol}</i>(<i>t</i>)  (${q.unit}${showV ? `, ${q.rateUnit}` : ""})`, font: { family: "Cormorant Garamond, serif", size: 17, color: INK }, standoff: 6 } }),
      shapes: [
        { type: "line", xref: "paper", x0: 0, x1: 1, yref: "y", y0: 0, y1: 0, line: { color: PRUSSIAN, width: 1, dash: "dash" } },
      ],
      annotations: [],
    }),
    [model, q, showV, dragmode, narrow]
  );

  const place = useCallback(() => {
    const el = graphRef.current;
    const line = lineRef.current;
    const dot = dotRef.current;
    if (!el || !el._fullLayout || !line || !dot) return;
    const full = el._fullLayout;
    const xa = full.xaxis;
    const ya = full.yaxis;
    if (!xa || !ya || !xa._length) return;
    const tt = tRef.current;
    const [x0, x1] = xa.range;
    const inside = tt >= Math.min(x0, x1) && tt <= Math.max(x0, x1);
    const px = xa._offset + xa.l2p(tt);
    line.style.display = inside ? "block" : "none";
    line.style.transform = `translateX(${px}px)`;
    line.style.top = `${ya._offset}px`;
    line.style.height = `${ya._length}px`;
    const s = model.trajectory.at(tt);
    const py = ya._offset + ya.l2p(s.y);
    const [y0, y1] = ya.range;
    const yin = s.y >= Math.min(y0, y1) && s.y <= Math.max(y0, y1);
    dot.style.display = inside && yin ? "block" : "none";
    dot.style.transform = `translate(${px - 5}px, ${py - 5}px)`;
  }, [model]);

  const onGraph = useCallback(
    (el) => {
      graphRef.current = el;
      if (!el._nbBound) {
        el._nbBound = true;
        el.on("plotly_afterplot", () => place());
        el.on("plotly_relayout", () => place());
      }
      place();
    },
    [place]
  );
  useEffect(() => {
    // `place` closes over the current model; refresh after a model swap
    place();
  }, [place]);
  // Drive the cursor straight from the clock's rAF loop — zero re-renders.
  useClockFrame((t) => {
    tRef.current = t;
    place();
  });

  const reset = () => {
    if (graphRef.current) Plotly.relayout(graphRef.current, { "xaxis.autorange": false, "xaxis.range": [0, model.params.end], "yaxis.autorange": true });
  };

  return (
    <figure className="m-0">
      <div className="mb-2 flex flex-wrap items-center gap-2" role="toolbar" aria-label="Graph tools">
        <button type="button" className="pen-button" aria-pressed={dragmode === "zoom"} onClick={() => setDragmode("zoom")}>
          <Search size={13} aria-hidden="true" /> Zoom
        </button>
        <button type="button" className="pen-button" aria-pressed={dragmode === "pan"} onClick={() => setDragmode("pan")}>
          <Move size={13} aria-hidden="true" /> Pan
        </button>
        <button type="button" className="pen-button" onClick={reset}>
          <RotateCcw size={13} aria-hidden="true" /> Reset
        </button>
        <button type="button" className="pen-button sm:ml-auto" aria-pressed={showV} onClick={() => setShowV((s) => !s)}>
          <Waves size={13} aria-hidden="true" /> {q.rateName}
        </button>
      </div>

      <div className="graphpaper relative overflow-hidden">
        <PlotCanvas
          data={data}
          layout={layout}
          revision={`${model.id}`}
          height={layout.height}
          onGraph={onGraph}
          label={`Plot of ${q.name.toLowerCase()} against time, from the backend solution`}
        />
        {/* time cursor + marker: positioned from the central clock */}
        <div ref={lineRef} className="pointer-events-none absolute left-0 w-px" style={{ top: 0, height: 0, background: VERMILION, opacity: 0.85, display: "none" }} aria-hidden="true">
          <span className="absolute -top-[5px] -left-[4px] block h-0 w-0 border-x-[4.5px] border-t-[6px] border-x-transparent" style={{ borderTopColor: VERMILION }} />
        </div>
        <div ref={dotRef} className="pointer-events-none absolute top-0 left-0 h-[10px] w-[10px] rounded-full border-[1.5px]" style={{ borderColor: VERMILION, background: "rgba(247,244,234,0.9)", display: "none" }} aria-hidden="true" />
      </div>

      <figcaption className="small-caption mt-2 flex flex-wrap gap-x-5 gap-y-1">
        <span>
          <span className="inline-block h-px w-6 translate-y-[-3px] bg-[var(--ink)]" /> {q.name} <span className="mono">{q.symbol}(t)</span>
        </span>
        {showV && (
          <span>
            <span className="inline-block w-6 translate-y-[-3px] border-t border-dotted border-[var(--graphite)]" /> {q.rateName} <span className="mono">{q.rate}</span>
          </span>
        )}
        <span>
          <span className="inline-block w-6 translate-y-[-3px] border-t border-dashed border-[var(--prussian)]" /> {referenceLabel}
        </span>
        <span>
          <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full border border-[var(--ink)]" aria-hidden="true" />
          Hover marker · pointer readout
        </span>
        <span>
          <span className="mr-1 inline-block h-3 w-px translate-y-[1px] bg-[var(--vermilion)]" aria-hidden="true" />
          Playback marker · timeline position
        </span>
      </figcaption>
    </figure>
  );
}
