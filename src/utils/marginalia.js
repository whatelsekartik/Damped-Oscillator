// Case-specific notes use the vocabulary of the currently selected model.
const NOTES = {
  mechanical: {
    underdamped: {
      roots: "Complex roots produce oscillatory displacement.",
      physical: "Oscillation survives inside a shrinking displacement envelope.",
    },
    overdamped: {
      roots: "Two distinct real roots: displacement is a sum of two decaying exponentials.",
      physical: "Strong damping gives a slow, non-oscillatory return to equilibrium.",
    },
    critical: {
      roots: "A repeated root needs the extra solution t·e^{rt}.",
      physical: "Critical damping returns the mass to equilibrium without oscillation.",
    },
    undamped: {
      roots: "Purely imaginary roots: oscillation without decay.",
      physical: "With c = 0, mechanical energy is not lost through damping.",
    },
    zero_stiffness: {
      roots: "One root is zero: displacement levels off at a constant.",
      physical: "With k = 0, no spring force restores the mass to y = 0.",
    },
    free_motion: {
      roots: "A double zero root: motion at constant velocity.",
      physical: "With c = k = 0, no force changes the mass's velocity.",
    },
  },
  rlc: {
    underdamped: {
      roots: "Complex roots produce oscillatory charge and current.",
      physical: "Charge oscillates inside a shrinking envelope.",
    },
    overdamped: {
      roots: "Two distinct real roots: charge is a sum of two decaying exponentials.",
      physical: "Strong resistance gives a slow, non-oscillatory return of charge to zero.",
    },
    critical: {
      roots: "A repeated root needs the extra solution t·e^{rt}.",
      physical: "Critical resistance returns charge to zero without oscillation.",
    },
    undamped: {
      roots: "Purely imaginary roots: charge oscillates without decay.",
      physical: "With R = 0, electrical energy is exchanged without resistive loss.",
    },
  },
};

export function getCaseNote(mode, caseId) {
  return NOTES[mode]?.[caseId] || NOTES.mechanical[caseId] || {};
}

// Backwards-compatible mechanical alias for any non-mode-specific callers.
export const CASE_NOTES = NOTES.mechanical;
