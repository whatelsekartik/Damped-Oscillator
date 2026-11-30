import { fixed } from "../utils/format.js";

// Technical drawing of the series RLC loop (Plate B).
// Conduction-electron-style markers are advanced by the *charge that has
// flowed past*, q(t) − q(0).  Charge is conserved around a series loop, so
// this is the exact displacement of the carriers, driven by the backend's q(t).
// Positive current i = q' is drawn clockwise (it charges the upper plate).

const L = 150;
const R = 610;
const TOP = 104;
const BOT = 278;
const SPACING = 26;
const PERIM = 2 * (R - L) + 2 * (BOT - TOP);

// [start, end] spans of the loop (measured clockwise from the top-left corner)
// that are occupied by component symbols, where carriers are not drawn.
const hidden = [
  [60, 180], // inductor: x 210–330
  [258, 342], // resistor: x 408–492
];
const capTop = (R - L) + (178 - TOP) - 6;
const capBottom = (R - L) + (200 - TOP) + 6;
hidden.push([capTop, capBottom]);

function pointAt(s) {
  s = ((s % PERIM) + PERIM) % PERIM;
  const w = R - L;
  const h = BOT - TOP;
  if (s < w) return { x: L + s, y: TOP, s };
  s -= w;
  if (s < h) return { x: R, y: TOP + s, s: s + w };
  s -= h;
  if (s < w) return { x: R - s, y: BOT, s: s + w + h };
  s -= w;
  return { x: L, y: BOT - s, s: s + 2 * w + h };
}

function isHidden(s) {
  return hidden.some(([a, b]) => s >= a && s <= b);
}

export default function CircuitDiagram({
  q = 0,
  i = 0,
  q0 = 0,
  qMax = 1,
  iMax = 1,
  params,
  units = true,
  detail = true,
  title,
}) {
  // inductor hump path
  const humps = "M210 104 a15 15 0 0 1 30 0 a15 15 0 0 1 30 0 a15 15 0 0 1 30 0 a15 15 0 0 1 30 0";
  const zig = [[408, 104], [415, 90], [429, 118], [443, 90], [457, 118], [471, 90], [485, 118], [492, 104]]
    .map((p, n) => `${n ? "L" : "M"}${p[0]} ${p[1]}`)
    .join(" ");

  const K = qMax > 0 ? 44 / qMax : 0;
  const shift = (q - q0) * K;
  const dots = [];
  const count = Math.floor(PERIM / SPACING);
  for (let n = 0; n < count; n++) {
    const p = pointAt(n * SPACING + shift);
    if (isHidden(p.s)) continue;
    dots.push(<circle key={n} cx={p.x} cy={p.y} r="2.5" fill="var(--prussian)" opacity="0.85" />);
  }

  const chargeStrength = qMax > 0 ? Math.min(1, Math.abs(q) / qMax) : 0;
  const upper = q >= 0 ? "+" : "\u2212";
  const lower = q >= 0 ? "\u2212" : "+";
  const arrowLen = iMax > 0 ? (i / iMax) * 56 : 0;
  const cxLoop = 369;

  return (
    <svg viewBox="0 0 800 330" className="block h-auto w-full" role="img" aria-label={title || "Technical drawing of a series RLC circuit with inductor, resistor and capacitor in one loop"}>
      <title>{title || "Series RLC circuit"}</title>

      {/* wires */}
      <path d={`M${L} ${BOT} V${TOP} H210`} className="draft" />
      <path d="M330 104 H408" className="draft" />
      <path d={`M492 104 H${R} V178`} className="draft" />
      <path d={`M${R} 200 V${BOT} H${L}`} className="draft" />
      {/* inductor L */}
      <path d={humps} className="draft" strokeWidth="1.8" />
      {/* resistor R */}
      <path d={zig} className="draft" strokeWidth="1.8" />
      {/* capacitor C */}
      <line x1={R - 30} y1="178" x2={R + 30} y2="178" className="draft" strokeWidth="3" />
      <line x1={R - 30} y1="200" x2={R + 30} y2="200" className="draft" strokeWidth="3" />
      <g className="draft-label" style={{ fontStyle: "normal", opacity: chargeStrength > 0.01 ? 0.2 + 0.8 * chargeStrength : 0 }}>
        {[-24, -12, 12, 24].map((dx) => (
          <g key={dx}>
            <text x={R + dx} y="171" textAnchor="middle" fontSize="15" fill="var(--vermilion)" style={{ fill: "var(--vermilion)" }}>
              {upper === "+" ? "+" : "\u2212"}
            </text>
            <text x={R + dx} y="219" textAnchor="middle" fontSize="15" fill="var(--prussian)" style={{ fill: "var(--prussian)" }}>
              {lower === "+" ? "+" : "\u2212"}
            </text>
          </g>
        ))}
      </g>

      {/* carriers */}
      <g>{dots}</g>

      {/* component labels */}
      <text x="244" y="76" textAnchor="middle" className="draft-label" fontSize="28">L</text>
      <text x="450" y="76" textAnchor="middle" className="draft-label" fontSize="28">R</text>
      <text x={R + 52} y="196" className="draft-label" fontSize="28">C</text>
      {units && params && (
        <>
          <text x="262" y="76" className="draft-mono svg-values">= {fixed(params.m, 3)} H</text>
          <text x="468" y="76" className="draft-mono svg-values">= {fixed(params.c, 3)} Ω</text>
          <text x={R + 52} y="220" className="draft-mono svg-values">1/C = {fixed(params.k, 3)} F⁻¹</text>
        </>
      )}

      {/* current: reference direction and instantaneous magnitude */}
      {detail && (
        <g>
          <line x1={cxLoop - 56} y1="140" x2={cxLoop + 56} y2="140" stroke="var(--rule-soft)" strokeWidth="0.8" strokeDasharray="2 3" />
          {Math.abs(arrowLen) > 2 && (
            <line x1={cxLoop} y1="140" x2={cxLoop + arrowLen} y2="140" stroke="var(--prussian)" strokeWidth="2" markerEnd="url(#arrow-blue)" />
          )}
          <text x={cxLoop} y="162" textAnchor="middle" className="draft-label" fontSize="20" style={{ fill: "var(--prussian)" }}>i</text>
          <text x={cxLoop} y="184" textAnchor="middle" className="draft-note svg-minor">
            Clockwise = +<tspan className="draft-math-label">i</tspan>
          </text>
        </g>
      )}

      {/* charge label on the capacitor's side */}
      <text x="540" y="196" textAnchor="end" className="draft-label" fontSize="22" style={{ fill: "var(--vermilion)" }}>q</text>
      <path d="M548 192 H566" stroke="var(--vermilion)" strokeWidth="1" markerEnd="url(#arrow-red)" opacity="0.8" />

      <text x={L - 10} y="40" className="draft-note svg-minor">Series loop · no source</text>
      <text x={(L + R) / 2} y="318" textAnchor="middle" className="draft-note svg-minor">Same current through L, R and C</text>
    </svg>
  );
}
