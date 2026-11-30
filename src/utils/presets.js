// Parameter vocabulary and experimental conditions.  Each preset is a set of
// real input values; its diagram is drawn from the backend's solution of it.

export const MODES = {
  mechanical: {
    id: "mechanical",
    name: "Mass–spring–damper",
    short: "Mechanical",
    plate: "A",
    quantity: { symbol: "y", rate: "y'", tex: "y", rateTex: "y'", name: "Displacement", rateName: "Velocity", unit: "m", rateUnit: "m/s" },
    params: {
      m: { tex: "m", name: "Mass", unit: "kg", note: "Inertia of the moving body.", min: 0.1, max: 10, step: 0.05, decimals: 3 },
      c: { tex: "c", name: "Damping coefficient", unit: "N·s/m", note: "Dissipation: force proportional to velocity.", min: 0, max: 10, step: 0.05, decimals: 3 },
      k: { tex: "k", name: "Spring constant", unit: "N/m", note: "Restoring force per unit displacement.", min: 0, max: 50, step: 0.1, decimals: 3 },
      y0: { tex: "y_0", name: "Initial displacement", unit: "m", note: "Position at t = 0, from equilibrium.", min: -3, max: 3, step: 0.05, decimals: 3 },
      v0: { tex: "v_0", name: "Initial velocity", unit: "m/s", note: "Velocity at t = 0.", min: -6, max: 6, step: 0.05, decimals: 3 },
      end: { tex: "T", name: "Observation window", unit: "s", note: "Experiment runs from t = 0 to T.", min: 1, max: 60, step: 0.5, decimals: 2 },
    },
  },
  rlc: {
    id: "rlc",
    name: "Series RLC circuit",
    short: "Electrical",
    plate: "B",
    quantity: { symbol: "q", rate: "i", tex: "q", rateTex: "i", name: "Charge", rateName: "Current", unit: "C", rateUnit: "A" },
    params: {
      m: { tex: "L", name: "Inductance", unit: "H", note: "Opposes changes in current (inertia).", min: 0.1, max: 10, step: 0.05, decimals: 3 },
      c: { tex: "R", name: "Resistance", unit: "Ω", note: "Dissipates energy as heat.", min: 0, max: 10, step: 0.05, decimals: 3 },
      k: { tex: "1/C", name: "Reciprocal capacitance", unit: "F⁻¹", note: "Restoring term; must be greater than zero.", min: 0.01, max: 50, step: 0.1, decimals: 3 },
      y0: { tex: "q_0", name: "Initial charge", unit: "C", note: "Charge on the capacitor at t = 0.", min: -3, max: 3, step: 0.05, decimals: 3 },
      v0: { tex: "i_0", name: "Initial current", unit: "A", note: "Current at t = 0.", min: -6, max: 6, step: 0.05, decimals: 3 },
      end: { tex: "T", name: "Observation window", unit: "s", note: "Experiment runs from t = 0 to T.", min: 1, max: 60, step: 0.5, decimals: 2 },
    },
  },
};

export const PARAM_ORDER = ["m", "c", "k", "y0", "v0", "end"];

export const DEFAULT_PARAMS = { m: 1, c: 0.4, k: 4, y0: 1, v0: 0, end: 20 };

export const PRESETS = [
  {
    id: "overdamped",
    name: "Overdamped",
    values: { m: 1, c: 5, k: 4, y0: 1, v0: 0, end: 8 },
    behaviour: "Slow return to equilibrium, no oscillation.",
    behaviourByMode: {
      rlc: "Charge returns slowly to zero without oscillating.",
    },
    tex: "c^2 > 4mk",
    texByMode: { rlc: "R^2 > 4L/C" },
  },
  {
    id: "critical",
    name: "Critically damped",
    values: { m: 1, c: 4, k: 4, y0: 1, v0: 0, end: 8 },
    behaviour: "Fastest return to equilibrium without oscillating.",
    behaviourByMode: {
      rlc: "Fastest non-oscillatory return of charge to zero.",
    },
    tex: "c^2 = 4mk",
    texByMode: { rlc: "R^2 = 4L/C" },
  },
  {
    id: "underdamped",
    name: "Underdamped",
    values: { m: 1, c: 0.4, k: 4, y0: 1, v0: 0, end: 20 },
    behaviour: "Oscillation inside a decaying envelope.",
    behaviourByMode: {
      rlc: "Charge oscillates inside a decaying envelope.",
    },
    tex: "c^2 < 4mk",
    texByMode: { rlc: "R^2 < 4L/C" },
  },
  {
    id: "undamped",
    name: "Undamped",
    values: { m: 1, c: 0, k: 4, y0: 1, v0: 0, end: 12 },
    behaviour: "Sustained oscillation of constant amplitude.",
    behaviourByMode: {
      rlc: "Charge oscillates with constant amplitude when R = 0.",
    },
    tex: "c = 0,\\; k>0",
    texByMode: { rlc: "R = 0,\\; 1/C>0" },
  },
];

export function matchPreset(params) {
  return (
    PRESETS.find((p) => Object.keys(p.values).every((key) => Math.abs(p.values[key] - params[key]) < 1e-9)) ||
    null
  );
}

export const CASE_LABELS = {
  overdamped: "Overdamped",
  critical: "Critically damped",
  underdamped: "Underdamped",
  undamped: "Undamped",
  zero_stiffness: "Zero stiffness",
  free_motion: "Free motion",
};

export const RLC_CASE_LABELS = {
  ...CASE_LABELS,
};
