import { useEffect, useRef } from "react";
import Plotly from "plotly.js-basic-dist-min";

export const INK = "#1b2231";
export const PRUSSIAN = "#26466d";
export const VERMILION = "#a5432f";
export const GRAPHITE = "#66645d";

/** Shared axis style: fine technical-pen axes over graph-paper grid. */
export function axisStyle(extra = {}) {
  return {
    showline: true,
    linecolor: INK,
    linewidth: 1,
    mirror: false,
    zeroline: false,
    ticks: "outside",
    ticklen: 5,
    tickwidth: 1,
    tickcolor: INK,
    tickfont: { family: "IBM Plex Mono, monospace", size: 12, color: "#3a4254" },
    gridcolor: "rgba(70,98,132,0.2)",
    gridwidth: 1,
    minor: { showgrid: true, gridcolor: "rgba(70,98,132,0.045)", gridwidth: 1, ticks: "outside", ticklen: 2, tickcolor: "rgba(27,34,49,0.3)" },
    automargin: true,
    title: { font: { family: "Cormorant Garamond, Georgia, serif", size: 17, color: INK }, standoff: 8 },
    ...extra,
  };
}

export const baseLayout = {
  paper_bgcolor: "rgba(0,0,0,0)",
  plot_bgcolor: "rgba(0,0,0,0)",
  font: { family: "IBM Plex Mono, monospace", size: 11, color: INK },
  margin: { l: 62, r: 18, t: 14, b: 54 },
  hoverlabel: {
    bgcolor: "#f7f4ea",
    bordercolor: INK,
    font: { family: "IBM Plex Mono, monospace", size: 12, color: INK },
    align: "left",
  },
  showlegend: false,
};

const config = {
  displayModeBar: false,
  responsive: true,
  doubleClick: "reset",
  scrollZoom: false,
  displaylogo: false,
};

/** Thin lifecycle wrapper around Plotly.react. */
export default function PlotCanvas({ data, layout, revision, height = 380, onGraph, label }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancelled = false;
    Plotly.react(el, data, { ...baseLayout, ...layout, uirevision: revision }, config).then(() => {
      if (!cancelled && onGraph) onGraph(el);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, layout, revision]);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (el.data) Plotly.Plots.resize(el);
      });
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    return () => {
      if (el) Plotly.purge(el);
    };
  }, []);

  return <div ref={ref} role="img" aria-label={label} style={{ height, width: "100%" }} />;
}

export { Plotly };
