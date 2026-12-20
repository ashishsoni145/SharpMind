export type CourseDomain = 'all' | 'math' | 'physics' | 'chemistry';

export type StepKind = 'discover' | 'predict' | 'lab_challenge' | 'practice' | 'challenge';

export type LabType =
  | 'calculus_slope'
  | 'riemann_sum'
  | 'projectile_motion'
  | 'balance_equation'
  | 'wave_explorer'
  | 'unit_circle'
  | 'force_vector'
  | 'energy_skate';

export interface LabConfig {
  type: LabType;
  instruction: string;
  equationId?: 'water' | 'methane' | 'ammonia';
  calculusMode?: 'parabola' | 'cubic' | 'half_parabola';
  showSecantControl?: boolean;
  showDerivativePreview?: boolean;
  showErrorMeter?: boolean;
  targetRange?: number;
  targetAmp?: number;
  targetFreq?: number;
  targetNetForce?: number;
  showFriction?: boolean;
  initialX?: number;
  initialAngle?: number;
  initialSpeed?: number;
  initialRects?: number;
  initialAmp?: number;
  initialFreq?: number;
  initialDeg?: number;
  initialFx?: number;
  initialFy?: number;
  initialHeight?: number;
  initialMass?: number;
  lockTargetHint?: string;
}

export interface LabLiveState {
  // Calculus
  x?: number;
  slope?: number;
  dx?: number;
  // Riemann
  rects?: number;
  riemannArea?: number;
  riemannError?: number;
  riemannMethod?: 'left' | 'mid' | 'right';
  // Projectile
  angle?: number;
  speed?: number;
  range?: number;
  flightTime?: number;
  maxHeight?: number;
  launched?: boolean;
  hitTarget?: boolean;
  // Balance equation
  coeffs?: number[];
  isBalanced?: boolean;
  // Wave
  amp?: number;
  freq?: number;
  wavelength?: number;
  waveMatched?: boolean;
  // Unit circle
  deg?: number;
  sin?: number;
  cos?: number;
  // Force vector
  fx?: number;
  fy?: number;
  netForce?: number;
  accel?: number;
  // Energy skate
  height?: number;
  mass?: number;
  speedAtBottom?: number;
  totalEnergy?: number;
}

export interface ChoiceOption {
  id: string;
  label: string;
  detail?: string;
  /** Specific diagnostic explanation shown when the student picks this wrong choice */
  feedback?: string;
}

export interface CommonMistake {
  value: number;
  tolerance?: number;
  message: string;
}

export interface OrderItem {
  id: string;
  label: string;
}

export type AnswerSpec =
  | {
      type: 'multiple_choice';
      choices: ChoiceOption[];
      correctChoiceId: string;
    }
  | {
      type: 'numeric_input';
      answer: number;
      tolerance?: number;
      unit?: string;
      placeholder?: string;
      commonMistakes?: CommonMistake[];
    }
  | {
      type: 'lab_target';
      /** Human-readable goal displayed above the lab */
      goalLabel: string;
      /** Evaluate live state and return progress status */
      checkKey:
        | 'calc_slope_zero'
        | 'calc_slope_four'
        | 'calc_slope_neg_two'
        | 'calc_secant_close'
        | 'calc_cubic_peak'
        | 'riemann_accurate_02'
        | 'riemann_accurate_01'
        | 'proj_hit_target'
        | 'proj_max_range_45'
        | 'chem_balanced'
        | 'wave_match_target'
        | 'unit_circle_sin_one'
        | 'unit_circle_cos_neg_one'
        | 'unit_circle_equal_45'
        | 'force_net_five'
        | 'force_net_ten'
        | 'force_zero_eq'
        | 'energy_speed_ten';
    }
  | {
      type: 'order_steps';
      items: OrderItem[];
      correctOrder: string[];
    };

export interface LessonStep {
  id: string;
  kind: StepKind;
  prompt: string;
  conceptNote: string;
  lab?: LabConfig;
  question: string;
  answer: AnswerSpec;
  /** Progressive hints revealed one at a time */
  hints: string[];
  /** Clear conceptual summary after solving */
  explanation: string;
  /** Optional step-by-step derivation revealed alongside explanation */
  workedSteps?: string[];
  /** Short formula/rule distilled into the lesson takeaway card */
  formulaNote?: string;
}

export interface CourseLesson {
  id: string;
  title: string;
  level: 'Foundation' | 'Core' | 'Applied' | 'Mastery';
  minutes: number;
  xp: number;
  summary: string;
  realWorldHook: string;
  coreTakeaways: string[];
  steps: LessonStep[];
}

export interface CourseTrack {
  id: string;
  title: string;
  subtitle: string;
  domain: Exclude<CourseDomain, 'all'>;
  levelRange: string;
  accent: string;
  accentSoft: string;
  icon: string;
  lessons: CourseLesson[];
}

export const DAILY_XP_GOAL = 60;

export const DOMAIN_FILTERS: { id: CourseDomain; label: string }[] = [
  { id: 'all', label: 'All Topics' },
  { id: 'math', label: 'Mathematics' },
  { id: 'physics', label: 'Physics' },
  { id: 'chemistry', label: 'Chemistry' },
];

export const STEP_KIND_LABELS: Record<StepKind, string> = {
  discover: 'Discover',
  predict: 'Predict first',
  lab_challenge: 'Hands-on lab',
  practice: 'Practice',
  challenge: 'Challenge',
};
