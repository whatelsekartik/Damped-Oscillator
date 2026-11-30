import { clamp } from "../utils/format.js";

function bound(value) {
  return Number.isInteger(Number(value)) ? String(value) : String(Number(Number(value).toPrecision(4)));
}

/** A fine instrument scale with its range visible at both ends. */
export default function ParameterSlider({ id, label, min, max, step, value, onChange }) {
  return (
    <div className="min-w-0">
      <input
        id={id}
        type="range"
        className="scale-slider"
        min={min}
        max={max}
        step={step}
        value={clamp(value, min, max)}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label}
        aria-valuetext={`${bound(value)}; range ${bound(min)} to ${bound(max)}`}
      />
      <div className="-mt-1 flex justify-between gap-2 mono text-[0.75rem] leading-tight text-[var(--ink-soft)]" aria-hidden="true">
        <span>min {bound(min)}</span>
        <span>max {bound(max)}</span>
      </div>
    </div>
  );
}
