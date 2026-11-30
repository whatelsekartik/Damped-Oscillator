import { useMemo } from "react";
import { fixed } from "../utils/format.js";

// Technical drawing of the mass–spring–damper (Plate A).
// The mass position is the backend's y(t); the spring and damper strokes are
// recomputed from that same position so nothing moves independently.

const WALL_X = 46;
const EQ_X = 440; // left face of the mass at y = 0
const MASS_W = 104;
const MASS_TOP = 104;
const MASS_H = 122;
const SPRING_Y = 132;
const DAMPER_Y = 198;
const GROUND_Y = 248;
const MAX_PX = 62; // largest drawn displacement, in drawing units
const ROD = 280; // piston-to-mass rod length

function springPath(x0, x1, y, teeth = 9, amp = 14, lead = 34) {
  const a = x0 + lead;
  const b = x1 - lead;
  const pts = [`M${x0} ${y}`, `L${a} ${y}`];
  const n = teeth * 2;
  for (let i = 1; i < n; i++) {
    const x = a + ((b - a) * i) / n;
    pts.push(`L${x.toFixed(2)} ${y + (i % 2 ? -amp : amp)}`);
  }
  pts.push(`L${b} ${y}`, `L${x1} ${y}`);
  return pts.join(" ");
}

export default function MechanicalDiagram({
  y = 0,
  v = 0,
  yMax = 1,
  vMax = 1,
  params,
  units = true,
  detail = true,
  title,
}) {
  const disp = yMax > 0 ? (y / yMax) * MAX_PX : 0;
  const xm = EQ_X + disp; // left face of mass
  const xp = xm - ROD; // piston plate
  const vLen = vMax > 0 ? (v / vMax) * 54 : 0;
  const cx = xm + MASS_W / 2;

  // Static furniture of the drawing: identical element references let React
  // bail out of reconciling these ~70 nodes every frame.
  const hatch = useMemo(() => {
    const out = [];
    for (let yy = 56; yy < GROUND_Y - 6; yy += 13) out.push(<line key={yy} x1={WALL_X} y1={yy} x2={WALL_X - 15} y2={yy + 11} className="draft-thin" />);
    return out;
  }, []);
  const ground = useMemo(() => {
    const out = [];
    for (let xx = 40; xx < 740; xx += 13) out.push(<line key={xx} x1={xx} y1={GROUND_Y} x2={xx - 10} y2={GROUND_Y + 11} className="draft-thin" />);
    return out;
  }, []);

  return (
    <svg viewBox="0 0 800 330" className="block h-auto w-full" role="img" aria-label={title || "Technical drawing of a mass, spring and damper attached to a fixed support"}>
      <title>{title || "Mass–spring–damper"}</title>

      {/* fixed support and ground */}
      <line x1={WALL_X} y1="50" x2={WALL_X} y2={GROUND_Y} className="draft" strokeWidth="2.2" />
      {hatch}
      <line x1="20" y1={GROUND_Y} x2="740" y2={GROUND_Y} className="draft" strokeWidth="2.2" />
      {ground}
      <text x={WALL_X + 8} y="62" className="draft-note svg-minor">Fixed support</text>

      {/* equilibrium datum */}
      <line x1={EQ_X} y1="62" x2={EQ_X} y2="306" className="draft-dash" />
      <text x={EQ_X} y="322" textAnchor="middle" className="draft-note svg-minor">
        Equilibrium · <tspan className="draft-math-label">y = 0</tspan>
      </text>

      {/* spring (upper) */}
      <path d={springPath(WALL_X, xm, SPRING_Y)} className="draft" />
      {/* damper (lower): cylinder, piston, rod */}
      <line x1={WALL_X} y1={DAMPER_Y} x2="96" y2={DAMPER_Y} className="draft" />
      <rect x="96" y={DAMPER_Y - 17} width={xp > 96 ? Math.min(xp - 96, 140) : 0} height="34" fill="rgba(38,70,109,0.1)" stroke="none" />
      <path d={`M236 ${DAMPER_Y - 17} H96 V${DAMPER_Y + 17} H236`} className="draft" />
      <line x1={xp} y1={DAMPER_Y - 12} x2={xp} y2={DAMPER_Y + 12} className="draft" strokeWidth="3.6" />
      <line x1={xp} y1={DAMPER_Y} x2={xm} y2={DAMPER_Y} className="draft" />

      {/* rails and wheels */}
      <circle cx={xm + 24} cy={GROUND_Y - 12} r="12" fill="var(--paper)" className="draft" />
      <circle cx={xm + MASS_W - 24} cy={GROUND_Y - 12} r="12" fill="var(--paper)" className="draft" />
      <circle cx={xm + 24} cy={GROUND_Y - 12} r="1.6" fill="var(--ink)" />
      <circle cx={xm + MASS_W - 24} cy={GROUND_Y - 12} r="1.6" fill="var(--ink)" />

      {/* mass */}
      <rect x={xm} y={MASS_TOP} width={MASS_W} height={MASS_H} fill="rgba(247,244,234,0.92)" className="draft" strokeWidth="2" />
      <path d={`M${xm + 8} ${MASS_TOP + 8} H${xm + MASS_W - 8}`} className="draft-thin" opacity="0.35" />
      <text x={cx} y={MASS_TOP + 58} textAnchor="middle" className="draft-label" fontSize="38">m</text>
      {units && params && (
        <text x={cx} y={MASS_TOP + 88} textAnchor="middle" className="draft-mono svg-values">
          {fixed(params.m, 3)} kg
        </text>
      )}


      {/* displacement dimension */}
      <line x1={xm} y1={MASS_TOP + MASS_H} x2={xm} y2="284" className="draft-thin" />
      {Math.abs(disp) > 3 && (
        <line x1={EQ_X} y1="278" x2={xm} y2="278" stroke="var(--vermilion)" strokeWidth="1.3" markerEnd="url(#arrow-red)" />
      )}
      <text x={Math.min(Math.max((EQ_X + xm) / 2, 120), 700)} y="268" textAnchor="middle" className="draft-label" fontSize="19" fill="var(--vermilion)" style={{ fill: "var(--vermilion)" }}>y</text>

      {/* velocity vector */}
      {detail && Math.abs(vLen) > 2 && (
        <g>
          <line x1={cx} y1="86" x2={cx + vLen} y2="86" stroke="var(--prussian)" strokeWidth="1.8" markerEnd="url(#arrow-blue)" />
          <text x={cx} y="74" textAnchor="middle" className="draft-label" fontSize="17" style={{ fill: "var(--prussian)" }}>v</text>
        </g>
      )}

      {/* positive direction */}
      <line x1="590" y1="66" x2="656" y2="66" className="draft-thin" markerEnd="url(#arrow-ink)" />
      <text x="662" y="70" className="draft-label" fontSize="18">+y</text>

      {/* component labels */}
      <text x="232" y="102" textAnchor="middle" className="draft-label" fontSize="28">k</text>
      <text x="150" y="172" textAnchor="middle" className="draft-label" fontSize="28">c</text>
      {units && params && (
        <>
          <text x="254" y="102" className="draft-mono svg-values">= {fixed(params.k, 3)} N/m</text>
          <text x="172" y="172" className="draft-mono svg-values">= {fixed(params.c, 3)} N·s/m</text>
        </>
      )}
    </svg>
  );
}
