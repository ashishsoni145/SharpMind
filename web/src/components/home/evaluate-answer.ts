import type { AnswerSpec, LabLiveState } from './curriculum-types';

export interface LabTargetStatus {
  met: boolean;
  progressText: string;
}

export function evaluateLabTarget(
  checkKey: Extract<AnswerSpec, { type: 'lab_target' }>['checkKey'],
  state: LabLiveState
): LabTargetStatus {
  switch (checkKey) {
    case 'calc_slope_zero': {
      const slope = state.slope ?? 99;
      const met = Math.abs(slope) <= 0.25 && (state.dx ?? 0) <= 0.05;
      return {
        met,
        progressText: met
          ? 'Flat tangent locked at slope ≈ 0!'
          : `Current slope = ${slope.toFixed(2)} — find where it hits 0`,
      };
    }
    case 'calc_slope_four': {
      const slope = state.slope ?? 99;
      const met = Math.abs(slope - 4) <= 0.25 && (state.dx ?? 0) <= 0.05;
      return {
        met,
        progressText: met
          ? 'Exact tangent slope = 4.0 reached!'
          : `Current slope = ${slope.toFixed(2)} — aim for 4.0`,
      };
    }
    case 'calc_slope_neg_two': {
      const slope = state.slope ?? 99;
      const met = Math.abs(slope + 2) <= 0.25 && (state.dx ?? 0) <= 0.05;
      return {
        met,
        progressText: met
          ? 'Negative tangent slope = −2.0 found!'
          : `Current slope = ${slope.toFixed(2)} — aim for −2.0`,
      };
    }
    case 'calc_secant_close': {
      const dx = state.dx ?? 2;
      const met = dx <= 0.1;
      return {
        met,
        progressText: met
          ? 'Secant collapsed into the tangent line!'
          : `Current Δx = ${dx.toFixed(2)} — shrink Δx down to 0.10 or less`,
      };
    }
    case 'calc_cubic_peak': {
      const slope = state.slope ?? 99;
      const x = state.x ?? 0;
      const met = Math.abs(slope) <= 0.28 && x < -0.5;
      return {
        met,
        progressText: met
          ? `Local maximum found near x = ${x.toFixed(1)}!`
          : `x = ${x.toFixed(1)}, slope = ${slope.toFixed(2)} — find the LEFT peak where slope = 0`,
      };
    }
    case 'riemann_accurate_02': {
      const err = state.riemannError ?? 99;
      const met = err <= 0.2;
      return {
        met,
        progressText: met
          ? `Error shrunk to ${err.toFixed(2)}!`
          : `Current error = ${err.toFixed(2)} — reduce below 0.20 (try more rectangles or Midpoint)`,
      };
    }
    case 'riemann_accurate_01': {
      const err = state.riemannError ?? 99;
      const met = err <= 0.08;
      return {
        met,
        progressText: met
          ? `Precision reached (error = ${err.toFixed(2)})!`
          : `Current error = ${err.toFixed(2)} — reduce below 0.08`,
      };
    }
    case 'proj_hit_target': {
      const hit = Boolean(state.hitTarget);
      const launched = Boolean(state.launched);
      const range = state.range ?? 0;
      return {
        met: hit && launched,
        progressText:
          hit && launched
            ? `Direct hit at ${range.toFixed(1)} m!`
            : hit
            ? `Lined up (${range.toFixed(1)} m)! Press ▶ Launch to verify.`
            : `Landing at ${range.toFixed(1)} m — adjust angle or speed, then Launch.`,
      };
    }
    case 'proj_max_range_45': {
      const angle = state.angle ?? 0;
      const met = angle === 45 && Boolean(state.launched);
      return {
        met,
        progressText:
          angle === 45 && state.launched
            ? `Maximum range confirmed at 45° (${(state.range ?? 0).toFixed(1)} m)!`
            : angle === 45
            ? 'Angle is 45° — press ▶ Launch to confirm!'
            : `Angle is ${angle}° (range ${(state.range ?? 0).toFixed(1)} m) — find the optimal angle and Launch.`,
      };
    }
    case 'chem_balanced': {
      const ok = Boolean(state.isBalanced);
      return {
        met: ok,
        progressText: ok
          ? 'Every atom is conserved on both sides!'
          : 'Adjust molecule counts until left = right for every element.',
      };
    }
    case 'wave_match_target': {
      const ok = Boolean(state.waveMatched);
      return {
        met: ok,
        progressText: ok
          ? 'Amplitude and frequency match the target wave!'
          : `Current A = ${(state.amp ?? 0).toFixed(1)}, f = ${state.freq ?? 0} Hz — align with dashed curve.`,
      };
    }
    case 'unit_circle_sin_one': {
      const s = state.sin ?? 0;
      const met = Math.abs(s - 1) < 0.02;
      return {
        met,
        progressText: met
          ? `Peak reached at θ = ${state.deg}° (sin = 1.00)!`
          : `Current sin(θ) = ${s.toFixed(2)} — rotate to the top of the circle.`,
      };
    }
    case 'unit_circle_cos_neg_one': {
      const c = state.cos ?? 0;
      const met = Math.abs(c + 1) < 0.02;
      return {
        met,
        progressText: met
          ? `Leftmost point at θ = ${state.deg}° (cos = −1.00)!`
          : `Current cos(θ) = ${c.toFixed(2)} — rotate to where x is most negative.`,
      };
    }
    case 'unit_circle_equal_45': {
      const s = state.sin ?? 0;
      const c = state.cos ?? 1;
      const met = s > 0.5 && c > 0.5 && Math.abs(s - c) < 0.03;
      return {
        met,
        progressText: met
          ? `Matched at ${state.deg}°: sin = cos ≈ 0.71!`
          : `sin = ${s.toFixed(2)}, cos = ${c.toFixed(2)} — find where both are positive & equal.`,
      };
    }
    case 'force_net_five': {
      const n = state.netForce ?? 0;
      const met = Math.abs(n - 5) <= 0.08;
      return {
        met,
        progressText: met
          ? `Resultant F_net = ${n.toFixed(2)} N!`
          : `Current F_net = ${n.toFixed(2)} N — try a 3–4–5 right triangle (or 5, 0)!`,
      };
    }
    case 'force_net_ten': {
      const n = state.netForce ?? 0;
      const met = Math.abs(n - 10) <= 0.08;
      return {
        met,
        progressText: met
          ? `Resultant F_net = ${n.toFixed(2)} N (a = 5.0 m/s²)!`
          : `Current F_net = ${n.toFixed(2)} N — aim for 10.0 N (try 6 and 8).`,
      };
    }
    case 'force_zero_eq': {
      const n = state.netForce ?? 99;
      const met = n <= 0.05;
      return {
        met,
        progressText: met
          ? 'Equilibrium achieved! F_net = 0 N, a = 0 m/s².'
          : `Current F_net = ${n.toFixed(2)} N — cancel both components to zero.`,
      };
    }
    case 'energy_speed_ten': {
      const v = state.speedAtBottom ?? 0;
      const met = Math.abs(v - 10) <= 0.15;
      return {
        met,
        progressText: met
          ? `Bottom speed = ${v.toFixed(1)} m/s achieved (independent of mass!)`
          : `Current v_max = ${v.toFixed(1)} m/s — aim for 10.0 m/s at the bottom.`,
      };
    }
  }
}

export function evaluateNumericAnswer(
  spec: Extract<AnswerSpec, { type: 'numeric_input' }>,
  rawInput: string
): { ok: boolean; message?: string } {
  const cleaned = rawInput.trim().replace(',', '.');
  const num = Number(cleaned);
  if (cleaned === '' || Number.isNaN(num)) {
    return { ok: false, message: 'Enter a valid number (for example: 4 or 2.5).' };
  }
  const tol = spec.tolerance ?? 0.05;
  if (Math.abs(num - spec.answer) <= tol) {
    return { ok: true };
  }
  if (spec.commonMistakes) {
    for (const m of spec.commonMistakes) {
      if (Math.abs(num - m.value) <= (m.tolerance ?? 0.15)) {
        return { ok: false, message: m.message };
      }
    }
  }
  return {
    ok: false,
    message:
      Math.abs(num - spec.answer) <= Math.max(1, Math.abs(spec.answer) * 0.25)
        ? 'You are very close — double-check your arithmetic or sign.'
        : 'Not quite. Try opening a hint to break down the relationship.',
  };
}
