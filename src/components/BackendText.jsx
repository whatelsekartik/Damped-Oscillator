import Tex from "./Tex.jsx";
import { classifyLine, texify } from "../utils/texify.js";

/** Renders the backend's multi-line text (formula/result) as typeset mathematics. */
export default function BackendText({ text, display = true, className = "" }) {
  if (!text) return null;
  const lines = String(text).split("\n");
  const out = [];
  let rows = [];
  const flushRows = (key) => {
    if (!rows.length) return;
    const [head, ...body] = rows;
    out.push(
      <div key={`t${key}`} className="tex-scroll my-1">
        <table className="mono w-full border-collapse text-[0.82rem]">
          <thead>
            <tr>
              {head.map((cell, i) => (
                <th key={i} scope="col" className="border-b border-[var(--ink)] px-2.5 py-1 text-right font-normal">
                  <Tex tex={texify(cell)} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {body.map((row, r) => (
              <tr key={r} className="border-b border-[var(--rule-soft)]">
                {row.map((cell, i) => (
                  <td key={i} className="px-2.5 py-1 text-right">
                    <Tex tex={texify(cell)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
    rows = [];
  };

  lines.forEach((raw, index) => {
    const line = classifyLine(raw);
    if (line.type === "row") {
      rows.push(line.cells);
      return;
    }
    flushRows(index);
    switch (line.type) {
      case "blank":
        out.push(<div key={index} className="h-2" />);
        break;
      case "heading":
        out.push(
          <p key={index} className="eyebrow !text-[0.6rem] mt-2">
            {line.text}
          </p>
        );
        break;
      case "check":
        out.push(
          <p key={index} className="small-caption flex items-baseline gap-2 !text-[0.86rem]">
            <span>{line.label}</span>
            <span className="mono text-[0.75rem] font-semibold tracking-wider uppercase" style={{ color: line.value ? "var(--moss)" : "var(--vermilion)" }}>
              {line.value ? "✓ yes" : "✗ no"}
            </span>
          </p>
        );
        break;
      case "kv":
        out.push(
          <div key={index} className="flex flex-wrap items-baseline gap-x-3">
            <span className="small-caption !text-[0.86rem]">{line.label}</span>
            <Tex tex={line.tex} className="text-[1.05rem]" />
          </div>
        );
        break;
      case "labelled":
        out.push(
          <div key={index} className="flex flex-wrap items-baseline gap-x-3">
            <span className="small-caption !text-[0.86rem]">{line.label}</span>
            <Tex tex={line.tex} className="text-[1.1rem]" />
          </div>
        );
        break;
      case "math":
        out.push(
          <div key={index} className="tex-scroll text-[1.1rem]">
            <Tex tex={line.tex} display={display} />
          </div>
        );
        break;
      default:
        out.push(
          <p key={index} className="small-caption !text-[0.9rem]">
            {line.text}
          </p>
        );
    }
  });
  flushRows("end");
  return <div className={`space-y-1 ${className}`}>{out}</div>;
}
