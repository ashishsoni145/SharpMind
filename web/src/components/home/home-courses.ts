export type CourseDomain = 'all' | 'math' | 'physics' | 'chemistry';

export type LabType =
  | 'calculus_slope'
  | 'riemann_sum'
  | 'projectile_motion'
  | 'balance_equation'
  | 'wave_explorer'
  | 'unit_circle'
  | 'force_vector';

export interface LessonChoice {
  id: string;
  label: string;
  detail?: string;
}

export interface LessonStep {
  id: string;
  prompt: string;
  conceptNote: string;
  lab?: {
    type: LabType;
    instruction: string;
    equationId?: 'water' | 'methane';
  };
  question: string;
  choices: LessonChoice[];
  correctChoiceId: string;
  hint: string;
  explanation: string;
}

export interface CourseLesson {
  id: string;
  title: string;
  level: 'Foundation' | 'Core' | 'Applied' | 'Mastery';
  minutes: number;
  xp: number;
  summary: string;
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

export const DAILY_XP_GOAL = 50;

export const DOMAIN_FILTERS: { id: CourseDomain; label: string }[] = [
  { id: 'all', label: 'All Topics' },
  { id: 'math', label: 'Mathematics' },
  { id: 'physics', label: 'Physics' },
  { id: 'chemistry', label: 'Chemistry' },
];

export const COURSE_TRACKS: CourseTrack[] = [
  {
    id: 'calculus',
    title: 'Calculus',
    subtitle: 'See rates of change, tangents, and area come alive visually.',
    domain: 'math',
    levelRange: 'Scratch → Mastery',
    accent: '#10b981',
    accentSoft: 'rgba(16, 185, 129, 0.14)',
    icon: '∫',
    lessons: [
      {
        id: 'calc-1',
        title: 'Instantaneous Change',
        level: 'Foundation',
        minutes: 4,
        xp: 20,
        summary: 'Discover how zooming in turns curves into straight tangent lines.',
        steps: [
          {
            id: 'calc-1-s1',
            prompt: 'Slope measures how fast output changes with input.',
            conceptNote: 'For y = x², the steepness changes everywhere — slide x to watch the tangent tilt.',
            lab: {
              type: 'calculus_slope',
              instruction: 'Slide x toward 2 and watch the slope dy/dx = 2x.',
            },
            question: 'On y = x², what is the slope of the tangent line right at x = 2?',
            choices: [
              { id: 'a', label: '2', detail: 'Same as the input' },
              { id: 'b', label: '4', detail: 'Double the input (2x)' },
              { id: 'c', label: '8', detail: 'x cubed' },
            ],
            correctChoiceId: 'b',
            hint: 'Move the slider to x = 2 and read the live dy/dx value.',
            explanation: 'Because the derivative of x² is 2x, at x = 2 the curve rises 4 units vertically for every 1 unit horizontally.',
          },
          {
            id: 'calc-1-s2',
            prompt: 'Where is a parabola completely flat?',
            conceptNote: 'A horizontal tangent means the instantaneous rate of change equals zero.',
            lab: {
              type: 'calculus_slope',
              instruction: 'Find the exact x where the tangent line becomes flat.',
            },
            question: 'At which point is the derivative of y = x² equal to 0?',
            choices: [
              { id: 'a', label: 'x = -1' },
              { id: 'b', label: 'x = 0' },
              { id: 'c', label: 'x = 1' },
            ],
            correctChoiceId: 'b',
            hint: 'Watch the slope change sign from negative to positive as you cross the bottom of the curve.',
            explanation: 'At x = 0, the curve stops falling and begins rising, so the tangent is horizontal and dy/dx = 0.',
          },
        ],
      },
      {
        id: 'calc-2',
        title: 'Power Rule Intuition',
        level: 'Core',
        minutes: 5,
        xp: 25,
        summary: 'Derive why exponents step down and multiply in front.',
        steps: [
          {
            id: 'calc-2-s1',
            prompt: 'A tiny nudge changes x² by roughly 2x·dx.',
            conceptNote: 'For any power xⁿ, its slope grows as n·xⁿ⁻¹.',
            question: 'Using the power rule, what is the derivative of f(x) = x³?',
            choices: [
              { id: 'a', label: '3x²' },
              { id: 'b', label: 'x²' },
              { id: 'c', label: '3x³' },
            ],
            correctChoiceId: 'a',
            hint: 'Bring the exponent 3 down in front, then subtract 1 from the exponent.',
            explanation: 'The power rule gives d/dx(xⁿ) = n·xⁿ⁻¹, so for n = 3 we get 3x².',
          },
        ],
      },
      {
        id: 'calc-3',
        title: 'Area Under a Curve',
        level: 'Applied',
        minutes: 6,
        xp: 30,
        summary: 'Slice shapes into thin rectangles and watch integrals emerge.',
        steps: [
          {
            id: 'calc-3-s1',
            prompt: 'More thin slices mean less wasted space.',
            conceptNote: 'A Riemann sum approximates area using rectangles under y = 0.25x² + 0.5 from 0 to 4.',
            lab: {
              type: 'riemann_sum',
              instruction: 'Increase the number of rectangles (n) and watch the estimated area settle near 7.33.',
            },
            question: 'What happens to the Riemann sum estimate as n grows larger and larger?',
            choices: [
              { id: 'a', label: 'It grows toward infinity' },
              { id: 'b', label: 'It converges to the exact integral area' },
              { id: 'c', label: 'It shrinks to zero' },
            ],
            correctChoiceId: 'b',
            hint: 'Compare n = 4 with n = 24 on the shaded graph above.',
            explanation: 'As rectangle widths approach zero, the staircase hugs the curve perfectly and approaches the definite integral.',
          },
        ],
      },
      {
        id: 'calc-4',
        title: 'Fundamental Connection',
        level: 'Mastery',
        minutes: 5,
        xp: 35,
        summary: 'Connect accumulation and slope into one unified theorem.',
        steps: [
          {
            id: 'calc-4-s1',
            prompt: 'Integration and differentiation undo each other.',
            conceptNote: 'The area accumulated under velocity v(t) equals total displacement.',
            question: 'If a car moves at a constant 12 m/s for 5 seconds, what is the area under its v–t graph?',
            choices: [
              { id: 'a', label: '17 m' },
              { id: 'b', label: '60 m' },
              { id: 'c', label: '2.4 m' },
            ],
            correctChoiceId: 'b',
            hint: 'A constant velocity forms a rectangle of height 12 and width 5.',
            explanation: 'Area = height × width = 12 m/s × 5 s = 60 m — exact displacement!',
          },
        ],
      },
    ],
  },
  {
    id: 'motion',
    title: 'Motion & Kinematics',
    subtitle: 'Experiment with trajectories, speed, and gravity in real time.',
    domain: 'physics',
    levelRange: 'Scratch → Mastery',
    accent: '#38bdf8',
    accentSoft: 'rgba(56, 189, 248, 0.14)',
    icon: '↗',
    lessons: [
      {
        id: 'mot-1',
        title: 'Launch & Projectile Arcs',
        level: 'Foundation',
        minutes: 4,
        xp: 20,
        summary: 'Explore how launch angle and speed shape parabolic paths.',
        steps: [
          {
            id: 'mot-1-s1',
            prompt: 'Horizontal speed stays constant while gravity pulls vertically.',
            conceptNote: 'Range R = v²·sin(2θ)/g depends on both launch speed and angle.',
            lab: {
              type: 'projectile_motion',
              instruction: 'Keep speed constant and sweep the angle from 15° to 75° to spot maximum range.',
            },
            question: 'On level ground (no air drag), which launch angle produces the maximum horizontal range?',
            choices: [
              { id: 'a', label: '30°' },
              { id: 'b', label: '45°' },
              { id: 'c', label: '60°' },
            ],
            correctChoiceId: 'b',
            hint: 'Watch the range readout peak as sin(2θ) hits its maximum value of 1.',
            explanation: 'sin(2θ) peaks when 2θ = 90°, giving θ = 45° for the widest arc.',
          },
        ],
      },
      {
        id: 'mot-2',
        title: 'Velocity vs Acceleration',
        level: 'Core',
        minutes: 5,
        xp: 25,
        summary: 'Separate where you are going from how your speed is changing.',
        steps: [
          {
            id: 'mot-2-s1',
            prompt: 'Gravity pulls downward even when a ball is rising.',
            conceptNote: 'At the very top of a toss, vertical velocity momentarily hits zero.',
            question: 'At the highest point of a projectile arc, what is the vertical acceleration?',
            choices: [
              { id: 'a', label: '0 m/s²' },
              { id: 'b', label: '9.8 m/s² downward' },
              { id: 'c', label: '9.8 m/s² upward' },
            ],
            correctChoiceId: 'b',
            hint: 'Velocity becomes zero for an instant — does gravity ever turn off?',
            explanation: 'Gravity pulls continuously downward at g ≈ 9.8 m/s² throughout the entire flight.',
          },
        ],
      },
      {
        id: 'mot-3',
        title: 'Doubling Speed',
        level: 'Applied',
        minutes: 5,
        xp: 30,
        summary: 'Why kinetic energy and range jump by a factor of four.',
        steps: [
          {
            id: 'mot-3-s1',
            prompt: 'Quadratic scaling surprises our intuition.',
            conceptNote: 'Since R = v²·sin(2θ)/g, launch speed v is squared.',
            lab: {
              type: 'projectile_motion',
              instruction: 'Compare the range at v = 10 m/s vs v = 20 m/s at the same angle.',
            },
            question: 'If you double the launch speed v while keeping the angle fixed, the range becomes:',
            choices: [
              { id: 'a', label: '2× as far' },
              { id: 'b', label: '4× as far' },
              { id: 'c', label: '8× as far' },
            ],
            correctChoiceId: 'b',
            hint: 'Check what (2v)² equals.',
            explanation: 'Doubling v gives (2v)² = 4v², so the projectile travels four times farther.',
          },
        ],
      },
      {
        id: 'mot-4',
        title: 'Momentum Conservation',
        level: 'Mastery',
        minutes: 6,
        xp: 35,
        summary: 'Predict collisions using total momentum before and after.',
        steps: [
          {
            id: 'mot-4-s1',
            prompt: 'In an isolated system, total momentum never disappears.',
            conceptNote: 'Momentum p = m·v is a vector: direction matters as much as size.',
            question: 'Two equal masses collide head-on at +5 m/s and −5 m/s. What is their total momentum?',
            choices: [
              { id: 'a', label: '10m' },
              { id: 'b', label: '0' },
              { id: 'c', label: '25m' },
            ],
            correctChoiceId: 'b',
            hint: 'Add the signed momenta: m(+5) + m(−5).',
            explanation: 'Opposite velocities cancel perfectly, so total momentum is zero before and after impact.',
          },
        ],
      },
    ],
  },
  {
    id: 'reactions',
    title: 'Chemical Reactions',
    subtitle: 'Balance atoms, track energy changes, and visualize molecules.',
    domain: 'chemistry',
    levelRange: 'Scratch → Mastery',
    accent: '#f59e0b',
    accentSoft: 'rgba(245, 158, 11, 0.14)',
    icon: '⚗',
    lessons: [
      {
        id: 'chem-1',
        title: 'Balancing Water Synthesis',
        level: 'Foundation',
        minutes: 4,
        xp: 20,
        summary: 'Conserve every hydrogen and oxygen atom across the arrow.',
        steps: [
          {
            id: 'chem-1-s1',
            prompt: 'Atoms cannot vanish — only rearrange into new bonds.',
            conceptNote: 'Adjust coefficients for H₂, O₂, and H₂O until left and right atom counts match.',
            lab: {
              type: 'balance_equation',
              equationId: 'water',
              instruction: 'Tap + and − until both H and O badges turn Balanced.',
            },
            question: 'Which coefficients balance the equation H₂ + O₂ → H₂O?',
            choices: [
              { id: 'a', label: '1, 1 → 1' },
              { id: 'b', label: '2, 1 → 2' },
              { id: 'c', label: '2, 2 → 2' },
            ],
            correctChoiceId: 'b',
            hint: 'Start by balancing the 2 oxygen atoms on the left.',
            explanation: '2 H₂ + 1 O₂ → 2 H₂O gives 4 H atoms and 2 O atoms on both sides.',
          },
        ],
      },
      {
        id: 'chem-2',
        title: 'Methane Combustion',
        level: 'Core',
        minutes: 5,
        xp: 25,
        summary: 'Balance a classic real-world fuel reaction step by step.',
        steps: [
          {
            id: 'chem-2-s1',
            prompt: 'Hydrocarbons burn in O₂ to form CO₂ and H₂O.',
            conceptNote: 'Balance carbon first, hydrogen second, and oxygen last.',
            lab: {
              type: 'balance_equation',
              equationId: 'methane',
              instruction: 'Balance CH₄ + O₂ → CO₂ + H₂O using the coefficient controls.',
            },
            question: 'How many O₂ molecules are needed to completely burn 1 molecule of CH₄?',
            choices: [
              { id: 'a', label: '1 O₂' },
              { id: 'b', label: '2 O₂' },
              { id: 'c', label: '3 O₂' },
            ],
            correctChoiceId: 'b',
            hint: 'Count total O atoms on the right: 2 in CO₂ plus 2 in 2 H₂O.',
            explanation: 'CH₄ + 2 O₂ → CO₂ + 2 H₂O balances 1 C, 4 H, and 4 O on each side.',
          },
        ],
      },
      {
        id: 'chem-3',
        title: 'Exothermic vs Endothermic',
        level: 'Applied',
        minutes: 5,
        xp: 30,
        summary: 'Compare energy stored in reactant bonds vs product bonds.',
        steps: [
          {
            id: 'chem-3-s1',
            prompt: 'Bond breaking costs energy; bond forming releases energy.',
            conceptNote: 'When products sit lower in energy than reactants, ΔH is negative.',
            question: 'A reaction warms the beaker it occurs in. How is it classified?',
            choices: [
              { id: 'a', label: 'Exothermic (ΔH < 0)' },
              { id: 'b', label: 'Endothermic (ΔH > 0)' },
              { id: 'c', label: 'Isothermal (ΔH = 0)' },
            ],
            correctChoiceId: 'a',
            hint: 'Heat flowing out of the system warms the surroundings.',
            explanation: 'Exothermic reactions release thermal energy into the surroundings, raising the temperature.',
          },
        ],
      },
      {
        id: 'chem-4',
        title: 'Limiting Reagents',
        level: 'Mastery',
        minutes: 6,
        xp: 35,
        summary: 'Spot which reactant runs out first and caps product yield.',
        steps: [
          {
            id: 'chem-4-s1',
            prompt: 'You can only build as many water molecules as your scarcest ingredient allows.',
            conceptNote: 'For 2 H₂ + O₂ → 2 H₂O, 4 H₂ molecules need 2 O₂ molecules.',
            question: 'If you have 4 H₂ and 5 O₂ molecules, which reactant is limiting?',
            choices: [
              { id: 'a', label: 'H₂' },
              { id: 'b', label: 'O₂' },
              { id: 'c', label: 'Neither — exact ratio' },
            ],
            correctChoiceId: 'a',
            hint: '4 H₂ consumes only 2 O₂, leaving 3 O₂ unused.',
            explanation: 'H₂ runs out completely first, producing 4 H₂O molecules with 3 O₂ left over.',
          },
        ],
      },
    ],
  },
  {
    id: 'waves',
    title: 'Waves & Trigonometry',
    subtitle: 'Shape sine waves, unit circles, amplitude, and frequency live.',
    domain: 'math',
    levelRange: 'Scratch → Applied',
    accent: '#fb7185',
    accentSoft: 'rgba(251, 113, 133, 0.14)',
    icon: '∿',
    lessons: [
      {
        id: 'wave-1',
        title: 'Amplitude & Frequency',
        level: 'Foundation',
        minutes: 4,
        xp: 20,
        summary: 'Twist wave knobs and watch y = A·sin(f·x) morph immediately.',
        steps: [
          {
            id: 'wave-1-s1',
            prompt: 'Waves repeat in space and time using sine geometry.',
            conceptNote: 'Amplitude A sets the peak height; frequency f packs more cycles into the same width.',
            lab: {
              type: 'wave_explorer',
              instruction: 'Increase frequency f and notice how peak height stays untouched.',
            },
            question: 'Which parameter controls how many complete cycles fit into a fixed interval?',
            choices: [
              { id: 'a', label: 'Amplitude (A)' },
              { id: 'b', label: 'Frequency (f)' },
              { id: 'c', label: 'Phase shift' },
            ],
            correctChoiceId: 'b',
            hint: 'Slide A and f separately to compare vertical stretch vs horizontal squeeze.',
            explanation: 'Frequency multiplies the input angle, compressing more oscillations into the same distance.',
          },
        ],
      },
      {
        id: 'wave-2',
        title: 'The Unit Circle',
        level: 'Core',
        minutes: 5,
        xp: 25,
        summary: 'Unwrap circular rotation straight into cosine and sine.',
        steps: [
          {
            id: 'wave-2-s1',
            prompt: 'Every point on the unit circle is literally (cos θ, sin θ).',
            conceptNote: 'Drag θ around the circle to see horizontal and vertical projections.',
            lab: {
              type: 'unit_circle',
              instruction: 'Slide θ to 90° and compare sin θ vs cos θ.',
            },
            question: 'At θ = 90°, what is the value of sin(90°)?',
            choices: [
              { id: 'a', label: '0' },
              { id: 'b', label: '0.5' },
              { id: 'c', label: '1' },
            ],
            correctChoiceId: 'c',
            hint: 'Look at the vertical height y of the glowing point at the top of the circle.',
            explanation: 'At 90° the radius points straight up to (0, 1), so cos(90°) = 0 and sin(90°) = 1.',
          },
        ],
      },
      {
        id: 'wave-3',
        title: 'Wave Energy',
        level: 'Applied',
        minutes: 5,
        xp: 30,
        summary: 'Why louder sound and bigger ocean swells carry far more power.',
        steps: [
          {
            id: 'wave-3-s1',
            prompt: 'Wave energy scales with the square of amplitude.',
            conceptNote: 'Doubling A makes the wave carry 4× the energy.',
            question: 'If a wave’s amplitude triples, how much more energy does it transport?',
            choices: [
              { id: 'a', label: '3×' },
              { id: 'b', label: '6×' },
              { id: 'c', label: '9×' },
            ],
            correctChoiceId: 'c',
            hint: 'Calculate 3².',
            explanation: 'Because energy ∝ A², tripling the amplitude multiplies carried energy by 3² = 9.',
          },
        ],
      },
    ],
  },
  {
    id: 'forces',
    title: 'Vectors & Forces',
    subtitle: 'Combine forces visually and predict how objects accelerate.',
    domain: 'physics',
    levelRange: 'Scratch → Applied',
    accent: '#a78bfa',
    accentSoft: 'rgba(167, 139, 250, 0.14)',
    icon: '→',
    lessons: [
      {
        id: 'frc-1',
        title: 'Adding Force Vectors',
        level: 'Foundation',
        minutes: 4,
        xp: 20,
        summary: 'Drag two pushes to feel net force emerge from direction and strength.',
        steps: [
          {
            id: 'frc-1-s1',
            prompt: 'Net force combines both horizontal and vertical pushes.',
            conceptNote: 'Adjust F₁ (right) and F₂ (up) to observe the diagonal resultant arrow.',
            lab: {
              type: 'force_vector',
              instruction: 'Set F₁ = 3 N and F₂ = 4 N and check the resultant magnitude.',
            },
            question: 'A 3 N push right and a 4 N push up combine to what net force magnitude?',
            choices: [
              { id: 'a', label: '7 N' },
              { id: 'b', label: '5 N' },
              { id: 'c', label: '1 N' },
            ],
            correctChoiceId: 'b',
            hint: 'Perpendicular vectors form a right triangle — use Pythagoras.',
            explanation: '√(3² + 4²) = √(9 + 16) = √25 = 5 N directed diagonally up-right.',
          },
        ],
      },
      {
        id: 'frc-2',
        title: 'Newton’s Second Law',
        level: 'Core',
        minutes: 5,
        xp: 25,
        summary: 'Connect net force, mass, and acceleration directly.',
        steps: [
          {
            id: 'frc-2-s1',
            prompt: 'More net force accelerates faster; more mass resists change.',
            conceptNote: 'F_net = m · a, so a = F_net / m.',
            question: 'A 10 N net force pushes a 2 kg box. What is its acceleration?',
            choices: [
              { id: 'a', label: '20 m/s²' },
              { id: 'b', label: '5 m/s²' },
              { id: 'c', label: '0.2 m/s²' },
            ],
            correctChoiceId: 'b',
            hint: 'Divide force (10 N) by mass (2 kg).',
            explanation: 'a = F / m = 10 / 2 = 5 m/s² in the direction of the net force.',
          },
        ],
      },
      {
        id: 'frc-3',
        title: 'Balanced Equilibrium',
        level: 'Applied',
        minutes: 4,
        xp: 25,
        summary: 'Understand why constant speed still means zero net force.',
        steps: [
          {
            id: 'frc-3-s1',
            prompt: 'Zero net force does not always mean standing still.',
            conceptNote: 'An object gliding at steady speed has zero acceleration.',
            question: 'If a spacecraft drifts at a constant 500 m/s in deep space, its net force is:',
            choices: [
              { id: 'a', label: '0 N' },
              { id: 'b', label: '500 N forward' },
              { id: 'c', label: 'Decreasing slowly' },
            ],
            correctChoiceId: 'a',
            hint: 'If speed is not changing, a = 0.',
            explanation: 'By Newton’s first and second laws, constant velocity means acceleration and net force are both zero.',
          },
        ],
      },
    ],
  },
];

export function getLevelInfo(totalXp: number): { level: number; title: string; nextXp: number; currentFloor: number } {
  const levels = [
    { min: 0, title: 'Curious Explorer' },
    { min: 60, title: 'Pattern Finder' },
    { min: 140, title: 'Concept Builder' },
    { min: 250, title: 'Problem Solver' },
    { min: 400, title: 'STEM Architect' },
  ];
  let idx = 0;
  for (let i = 0; i < levels.length; i++) {
    if (totalXp >= levels[i].min) idx = i;
  }
  const nextXp = levels[idx + 1]?.min ?? levels[idx].min + 150;
  return {
    level: idx + 1,
    title: levels[idx].title,
    nextXp,
    currentFloor: levels[idx].min,
  };
}

export function getWeekDays(): { key: string; label: string; isToday: boolean }[] {
  const today = new Date();
  const dayIndex = (today.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return labels.map((label, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (dayIndex - i));
    const key = formatDateKey(d);
    return { key, label, isToday: i === dayIndex };
  });
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
