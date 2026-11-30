// Numerical formatting utilities.  Display only: no mathematics is solved here.

export const MINUS = "\u2212";

/** Fixed-decimal measurement with a typographic minus sign. */
export function fixed(x, digits = 3, { plus = false } = {}) {
  if (x === null || x === undefined || !Number.isFinite(x)) return "—";
  let s = Math.abs(x) < 0.5 * 10 ** -digits ? (0).toFixed(digits) : x.toFixed(digits);
  if (s.startsWith("-")) s = MINUS + s.slice(1);
  else if (plus && x !== 0) s = "+" + s;
  else if (plus) s = "+" + s;
  return s;
}

/** Significant-figure display that switches to scientific notation when needed. */
export function sig(x, digits = 4) {
  if (x === null || x === undefined || !Number.isFinite(x)) return "—";
  if (x === 0) return "0";
  const a = Math.abs(x);
  let s;
  if (a < 1e-3 || a >= 1e6) {
    s = x.toExponential(digits - 1).replace("e+", "e");
  } else {
    s = String(Number(x.toPrecision(digits)));
  }
  return s.replace("-", MINUS);
}

/** Significant-figure value as TeX, always decimal/scientific (never a fraction). */
export function texSig(value, digits = 4) {
  const valueText = sig(value, digits);
  const match = valueText.match(/^([−-]?[0-9.]+)e([−-]?\d+)$/i);
  if (match) {
    const mantissa = match[1].replace(MINUS, "-");
    const exponent = match[2].replace(MINUS, "-");
    return `${mantissa}\\times 10^{${exponent}}`;
  }
  return valueText.replace(MINUS, "-");
}

/** Closest fraction with denominator <= maxDen (continued fractions). */
export function limitDenominator(x, maxDen = 100) {
  const sign = x < 0 ? -1 : 1;
  let b = Math.abs(x);
  let h0 = 0, h1 = 1, k0 = 1, k1 = 0;
  for (let i = 0; i < 40; i++) {
    const a = Math.floor(b);
    const h2 = a * h1 + h0;
    const k2 = a * k1 + k0;
    if (k2 > maxDen) break;
    h0 = h1; h1 = h2; k0 = k1; k1 = k2;
    const frac = b - a;
    if (frac < 1e-12) break;
    b = 1 / frac;
  }
  return { n: sign * h1, d: k1 || 1 };
}

/** TeX for a TeX-friendly sci-notation string. */
export function sciTex(x, digits = 6) {
  const [m, e] = x.toExponential(digits - 1).split("e");
  const mantissa = String(Number(m));
  const exp = Number(e);
  return `${mantissa === "1" ? "" : mantissa + "\\times "}10^{${exp}}`;
}

/** Mirrors the backend's display rule (simple fractions, 4 s.f., sci for tiny) as TeX. */
export function texNumber(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return String(value);
  if (value === 0) return "0";
  if (Math.abs(value) < 1e-6) return (value < 0 ? "-" : "") + sciTex(Math.abs(value));
  const { n, d } = limitDenominator(value, 100);
  if (Math.abs(n / d - value) <= 1e-9) {
    if (d === 1) return String(n);
    return `${n < 0 ? "-" : ""}\\frac{${Math.abs(n)}}{${d}}`;
  }
  return String(Number(value.toPrecision(4)));
}

/** Complex {re, im} to TeX using the same display rule. */
export function texComplex(z) {
  if (!z) return "";
  // Roots and eigenvalues use one consistent decimal style. Fractions remain
  // useful in derivations and matrices, but should not be mixed with decimals
  // in a single root such as −1/5 + 1.99i.
  if (Math.abs(z.im) < 1e-12) return texSig(z.re);
  const re = Math.abs(z.re) < 1e-12 ? "" : texSig(z.re);
  const imAbs = texSig(Math.abs(z.im));
  const imTerm = imAbs === "1" ? "i" : `${imAbs}\\,i`;
  const sign = z.im < 0 ? "-" : "+";
  if (!re) return `${z.im < 0 ? "-" : ""}${imTerm}`;
  return `${re} ${sign} ${imTerm}`;
}

export function clamp(x, lo, hi) {
  return Math.min(hi, Math.max(lo, x));
}

export function pad2(n) {
  return String(n).padStart(2, "0");
}
