import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, ListChecks, RotateCcw } from "lucide-react";
import Tex from "./Tex.jsx";
import { texNumber } from "../utils/format.js";
import { texify } from "../utils/texify.js";

/** TeX for an augmented 2×3 matrix. Changed rows are inked in vermilion. */
function augmentedTex(matrix, changed = []) {
  const rows = matrix.map((row, r) => {
    const cells = row.map((x) => texNumber(Number.isInteger(x) ? x : x));
    const body = cells.join(" & ");
    return changed.includes(r) ? `\\color{#a5432f}{${cells.map((c) => `{${c}}`).join("} & \\color{#a5432f}{")}}` : body;
  });
  return `\\left[\\begin{array}{cc|c}${rows.join("\\\\[4pt]")}\\end{array}\\right]`;
}

function changedRows(prev, next) {
  const out = [];
  for (let r = 0; r < next.length; r++) {
    if (next[r].some((x, c) => Math.abs(x - prev[r][c]) > 1e-15)) out.push(r);
  }
  return out;
}

/**
 * Gaussian elimination, exactly as returned by the backend: the augmented
 * matrix, each recorded row operation with its resulting matrix, and the
 * final constants.  Nothing is recomputed or reconstructed here.
 */
export default function MatrixVisualization({ data }) {
  const reduce = useReducedMotion();
  const ops = data.row_operations;
  const total = ops.length;
  const [shown, setShown] = useState(total);
  const timer = useRef(null);

  useEffect(() => {
    setShown(total);
  }, [total, data]);
  useEffect(() => () => clearInterval(timer.current), []);

  const replay = () => {
    clearInterval(timer.current);
    setShown(0);
    let n = 0;
    timer.current = setInterval(() => {
      n += 1;
      setShown(n);
      if (n >= total) clearInterval(timer.current);
    }, reduce ? 150 : 1100);
  };
  const stop = () => clearInterval(timer.current);

  const stages = [
    { key: "start", op: null, matrix: data.initial_augmented_matrix, changed: [] },
    ...ops.map((o, i) => ({
      key: `op${i}`,
      op: o.operation,
      matrix: o.resulting_matrix,
      changed: changedRows(i === 0 ? data.initial_augmented_matrix : ops[i - 1].resulting_matrix, o.resulting_matrix),
    })),
  ];
  const { C1, C2 } = data.constants;
  const done = shown >= total;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2" role="toolbar" aria-label="Elimination controls">
        <button type="button" className="pen-button" onClick={() => { stop(); setShown((s) => Math.max(0, s - 1)); }} disabled={shown === 0} aria-label="Previous row operation">
          <ChevronLeft size={13} aria-hidden="true" /> Back
        </button>
        <button type="button" className="pen-button" onClick={() => { stop(); setShown((s) => Math.min(total, s + 1)); }} disabled={done} aria-label="Next row operation">
          Next <ChevronRight size={13} aria-hidden="true" />
        </button>
        <button type="button" className="pen-button" onClick={() => { stop(); setShown(total); }}>
          <ListChecks size={13} aria-hidden="true" /> Show all
        </button>
        <button type="button" className="pen-button" onClick={replay}>
          <RotateCcw size={13} aria-hidden="true" /> Replay
        </button>
        <span className="mono ml-auto text-[0.72rem] text-[var(--graphite)]" role="status">
          {total === 0 ? "no row operations needed" : `operation ${shown} of ${total}`}
        </span>
      </div>

      <ol className="relative m-0 list-none p-0" aria-label="Row reduction worksheet">
        <AnimatePresence initial={false}>
          {stages.slice(0, shown + 1).map((stage, index) => (
            <motion.li
              key={stage.key}
              layout={false}
              initial={reduce ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
              className="relative grid items-center gap-x-6 gap-y-1 border-l border-[var(--rule)] py-3 pl-6 md:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]"
            >
              <span aria-hidden="true" className="mono absolute top-1/2 -left-[9px] flex h-[18px] w-[18px] -translate-y-1/2 items-center justify-center rounded-full border border-[var(--ink)] bg-[var(--paper)] text-[0.75rem] font-medium">
                {index}
              </span>
              <div>
                <p className="eyebrow !text-[0.58rem]">{stage.op ? `Row operation ${index}` : "Augmented matrix"}</p>
                {stage.op ? (
                  <Tex tex={texify(stage.op)} className="text-[1.15rem]" />
                ) : (
                  <p className="small-caption !text-[0.8rem]">Columns: C₁, C₂ | right-hand side</p>
                )}
              </div>
              <div className="tex-scroll text-[1.35rem]">
                <Tex tex={augmentedTex(stage.matrix, stage.changed)} display />
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>

      <AnimatePresence>
        {done && (
          <motion.div
            key="constants"
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-3 flex flex-wrap items-baseline gap-x-6 gap-y-1 border-y-2 border-double border-[var(--ink)] py-2.5"
          >
            <span className="eyebrow">Reading off the constants</span>
            <Tex tex={`C_1 = ${texNumber(C1)}`} className="text-[1.5rem]" />
            <Tex tex={`C_2 = ${texNumber(C2)}`} className="text-[1.5rem]" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
