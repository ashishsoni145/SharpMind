export type ExamTrack = 'boards' | 'jee';
export type QuestionCategory = 'pyq' | 'ncert' | 'practice';

export interface CuratedQuestion {
  id: string;
  topicId: string;
  chapterId?: string;
  category: QuestionCategory;
  track: ExamTrack | 'both';
  year?: number;
  setLabel?: string;
  marks?: number;
  difficulty: 'easy' | 'moderate' | 'advanced';
  questionText: string;
  formulaExpression?: string;
  options?: { key: string; text: string }[];
  correctOptionKey?: string;
  hint?: string;
  solutionSteps: string[];
  finalAnswer: string;
  sourceNote: string;
}

export interface SimulationGuide {
  title: string;
  whatToObserve: string[];
  keyRelation: string;
}

export const BOARD_PYQ_YEARS = [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019] as const;

export const SIMULATION_GUIDES: Record<string, SimulationGuide> = {
  point_charge_field: {
    title: 'Electric Field Lines & Inverse-Square Visualization',
    whatToObserve: [
      'Orbit around the source charge to verify radial symmetry in 3D space.',
      'Increase charge magnitude and watch field-line density grow proportionally.',
      'Flip charge polarity (+ / −) to confirm lines originate on positive charges and terminate on negative charges.',
      'Move test probes farther away to verify field strength decays as 1 / r².',
    ],
    keyRelation: 'E = \\frac{1}{4\\pi\\varepsilon_0} \\frac{q}{r^2}',
  },
  rectilinear_kinematics: {
    title: '1D Motion, Velocity & Acceleration Visualizer',
    whatToObserve: [
      'Compare position, velocity, and acceleration curves side by side.',
      'Notice the turning point where instantaneous velocity crosses zero while acceleration stays nonzero.',
      'Check how area under the v–t curve matches net displacement.',
    ],
    keyRelation: 'v = \\frac{dx}{dt}, \\quad a = \\frac{dv}{dt}',
  },
  projectile_motion: {
    title: '2D Projectile Trajectory Sandbox',
    whatToObserve: [
      'Watch horizontal velocity stay constant throughout the entire arc.',
      'Compare complementary launch angles (e.g. 30° and 60°) to verify equal horizontal range.',
      'Verify vertical velocity drops to zero at maximum height.',
    ],
    keyRelation: 'R = \\frac{u^2 \\sin(2\\theta)}{g}',
  },
  circular_motion: {
    title: 'Uniform Circular Motion & Centripetal Vector',
    whatToObserve: [
      'Observe the velocity vector staying strictly tangent to the path.',
      'Verify centripetal acceleration always points radially inward toward the center.',
    ],
    keyRelation: 'a_c = \\frac{v^2}{r} = \\omega^2 r',
  },
  incline_fbd_pulley: {
    title: 'Inclined Plane Free-Body Diagram & Tension',
    whatToObserve: [
      'Decompose weight mg into parallel (mg sin θ) and normal (mg cos θ) components.',
      'Change angle θ and watch static friction compete with the down-slope component.',
    ],
    keyRelation: 'F_{\\text{net}} = m g \\sin\\theta - f',
  },
  energy_conservation: {
    title: 'Mechanical Energy Conservation Tracker',
    whatToObserve: [
      'Watch kinetic and potential energies trade off while total mechanical energy stays flat.',
      'Verify bottom speed depends strictly on drop height, independent of mass.',
    ],
    keyRelation: 'K_i + U_i = K_f + U_f',
  },
  dc_circuit_mesh: {
    title: 'DC Circuit Current & Kirchhoff Loop Simulator',
    whatToObserve: [
      'Trace closed loops to verify ΣΔV = 0 around every mesh.',
      'Check current conservation ΣI_in = ΣI_out at every junction node.',
    ],
    keyRelation: 'V = I R, \\quad \\sum I_{\\text{in}} = \\sum I_{\\text{out}}',
  },
  kepler_orbit: {
    title: 'Orbital Mechanics & Kepler’s Laws Sandbox',
    whatToObserve: [
      'Watch the orbiting body accelerate near perihelion and slow near aphelion.',
      'Verify equal areas are swept out in equal intervals of time.',
    ],
    keyRelation: 'T^2 \\propto a^3',
  },
};

export const CURATED_QUESTIONS: CuratedQuestion[] = [
  // =========================================================================
  // Class 12 Physics · Ch 1: Electric Charges and Fields
  // Topic 1: Electric Charges, Quantisation & Coulomb's Law
  // =========================================================================
  {
    id: 'cur-phy12-01-t1-b-2024',
    topicId: 'top-phy-12-01-01',
    chapterId: 'c0000001-0000-0000-0000-000000000003',
    category: 'pyq',
    track: 'boards',
    year: 2024,
    setLabel: 'CBSE Recurring MCQ',
    marks: 1,
    difficulty: 'easy',
    questionText:
      'Two point charges repel each other with a force F. If the magnitude of each charge is doubled and the distance between them is also doubled, what is the new electrostatic force?',
    formulaExpression: 'F = \\frac{1}{4\\pi\\varepsilon_0} \\frac{q_1 q_2}{r^2}',
    options: [
      { key: 'A', text: 'F / 2' },
      { key: 'B', text: 'F' },
      { key: 'C', text: '2F' },
      { key: 'D', text: '4F' },
    ],
    correctOptionKey: 'B',
    hint: 'Substitute q₁′ = 2q₁, q₂′ = 2q₂, and r′ = 2r into Coulomb’s law.',
    solutionSteps: [
      'Start with Coulomb’s law: F = k · (q₁ q₂) / r².',
      'Substitute new values: F′ = k · ((2q₁)(2q₂)) / (2r)².',
      'Numerator becomes 4 q₁ q₂ and denominator becomes 4 r².',
      'The factor of 4 cancels out completely: F′ = k · (q₁ q₂) / r² = F.',
    ],
    finalAnswer: 'Option (B): F (unchanged)',
    sourceNote: 'CBSE Class 12 Physics PYQ model (2023/2024 pattern)',
  },
  {
    id: 'cur-phy12-01-t1-b-2020',
    topicId: 'top-phy-12-01-01',
    chapterId: 'c0000001-0000-0000-0000-000000000003',
    category: 'pyq',
    track: 'boards',
    year: 2020,
    setLabel: 'Short Answer (2 Marks)',
    marks: 2,
    difficulty: 'easy',
    questionText:
      'Define 1 coulomb of charge using Coulomb’s law, and state two fundamental limitations of Coulomb’s law.',
    solutionSteps: [
      'Definition: 1 coulomb is that charge which, when placed 1 metre from an equal and similar charge in vacuum, repels it with a force of 9 × 10⁹ N.',
      'Limitation 1: Strictly valid only for point charges (or spherically symmetric charge distributions) at rest.',
      'Limitation 2: Fails at very short nuclear separations (< 10⁻¹⁵ m), where strong nuclear forces dominate.',
    ],
    finalAnswer: '1 C gives F = 9 × 10⁹ N at r = 1 m in vacuum.',
    sourceNote: 'CBSE Class 12 Physics Board short-answer PYQ pattern (2020/2022)',
  },
  {
    id: 'cur-phy12-01-t1-b-2019',
    topicId: 'top-phy-12-01-01',
    chapterId: 'c0000001-0000-0000-0000-000000000003',
    category: 'pyq',
    track: 'boards',
    year: 2019,
    setLabel: 'Board Concept (2 Marks)',
    marks: 2,
    difficulty: 'moderate',
    questionText:
      'How does the electrostatic force between two point charges change when a dielectric medium of dielectric constant K is introduced completely between them?',
    formulaExpression: 'F_m = \\frac{F_0}{K}',
    solutionSteps: [
      'In vacuum/air: F₀ = (1 / 4πε₀) · (q₁ q₂ / r²).',
      'In a medium of permittivity ε = Kε₀: F_m = (1 / 4πKε₀) · (q₁ q₂ / r²).',
      'Comparing both equations yields F_m = F₀ / K. Since K > 1 for all material media, the force decreases by a factor of K.',
    ],
    finalAnswer: 'The electrostatic force decreases by a factor of K (F_m = F₀ / K).',
    sourceNote: 'CBSE Class 12 Physics PYQ concept (2019)',
  },
  {
    id: 'cur-phy12-01-t1-prac-1',
    topicId: 'top-phy-12-01-01',
    category: 'practice',
    track: 'both',
    difficulty: 'easy',
    questionText: 'How many excess electrons are present on a body carrying a net charge of −1.6 × 10⁻¹⁵ C?',
    formulaExpression: 'q = n \\cdot e',
    options: [
      { key: 'A', text: '10³' },
      { key: 'B', text: '10⁴' },
      { key: 'C', text: '10⁵' },
      { key: 'D', text: '10⁶' },
    ],
    correctOptionKey: 'B',
    hint: 'Use quantisation of charge q = ne with e = 1.6 × 10⁻¹⁹ C.',
    solutionSteps: [
      'Given |q| = 1.6 × 10⁻¹⁵ C and e = 1.6 × 10⁻¹⁹ C.',
      'n = |q| / e = (1.6 × 10⁻¹⁵) / (1.6 × 10⁻¹⁹) = 10⁴ electrons.',
    ],
    finalAnswer: '10⁴ excess electrons',
    sourceNote: 'SharpMind conceptual practice (Easy)',
  },
  {
    id: 'cur-phy12-01-t1-prac-2',
    topicId: 'top-phy-12-01-01',
    category: 'practice',
    track: 'both',
    difficulty: 'moderate',
    questionText:
      'Two equal charges +q are placed at distance d apart. Where should a third charge Q be placed on the line joining them so that Q stays in equilibrium?',
    solutionSteps: [
      'Let Q be at distance x from the first +q charge and (d − x) from the second +q charge.',
      'For zero net force on Q: kqQ / x² = kqQ / (d − x)².',
      'Taking positive square roots (between the charges): x = d − x ⇒ 2x = d ⇒ x = d / 2.',
    ],
    finalAnswer: 'Exactly at the midpoint (x = d / 2)',
    sourceNote: 'SharpMind conceptual practice (Moderate)',
  },
  {
    id: 'cur-phy12-01-t1-prac-3',
    topicId: 'top-phy-12-01-01',
    category: 'practice',
    track: 'both',
    difficulty: 'advanced',
    questionText:
      'In the system above (+q at 0, +q at d, Q at d/2), what value and sign of Q makes the ENTIRE system of all three charges stay in equilibrium?',
    solutionSteps: [
      'For equilibrium of the +q charge at x = 0, the pull from Q at d/2 must cancel the repulsion from +q at d.',
      'Force balance: k q² / d² + k q Q / (d/2)² = 0.',
      'Simplify: q / d² + 4Q / d² = 0 ⇒ 4Q = −q ⇒ Q = −q / 4.',
    ],
    finalAnswer: 'Q = −q / 4 (negative charge at the midpoint)',
    sourceNote: 'SharpMind conceptual practice (Advanced)',
  },

  // =========================================================================
  // Topic 2: Electric Field Lines & Point Charges (HAS REAL 3D SIMULATION!)
  // =========================================================================
  {
    id: 'cur-phy12-01-t2-b-2025',
    topicId: 'top-phy-12-01-02',
    category: 'pyq',
    track: 'boards',
    year: 2025,
    setLabel: 'Conceptual Property',
    marks: 2,
    difficulty: 'easy',
    questionText: 'Why can two electrostatic field lines never intersect each other at any point?',
    solutionSteps: [
      'The tangent drawn to an electric field line at any point gives the unique direction of the net electric field vector E at that point.',
      'If two lines intersected, there would be two distinct tangents at the intersection point.',
      'That would imply two different directions of electric field simultaneously at one point, which is physically impossible.',
    ],
    finalAnswer: 'Because the net electric field at any point must have a single unique direction.',
    sourceNote: 'CBSE Class 12 Physics Board conceptual PYQ trend (2025)',
  },
  {
    id: 'cur-phy12-01-t2-prac-1',
    topicId: 'top-phy-12-01-02',
    category: 'practice',
    track: 'both',
    difficulty: 'easy',
    questionText:
      'At distance r from a point charge, the electric field is E. What is the field strength at distance 3r?',
    options: [
      { key: 'A', text: 'E / 3' },
      { key: 'B', text: 'E / 9' },
      { key: 'C', text: '3E' },
      { key: 'D', text: '9E' },
    ],
    correctOptionKey: 'B',
    hint: 'Electric field follows the inverse-square law E ∝ 1 / r².',
    solutionSteps: [
      'E = kq / r².',
      'At r′ = 3r: E′ = kq / (3r)² = kq / (9r²) = E / 9.',
    ],
    finalAnswer: 'Option (B): E / 9',
    sourceNote: 'SharpMind conceptual practice (Easy)',
  },

  // =========================================================================
  // Topic 3: Electric Dipole
  // =========================================================================
  {
    id: 'cur-phy12-01-t3-ncert-1',
    topicId: 'top-phy-12-01-03',
    category: 'ncert',
    track: 'boards',
    marks: 2,
    difficulty: 'easy',
    questionText:
      'An electric dipole with dipole moment 4 × 10⁻⁹ C·m is aligned at 30° with the direction of a uniform electric field of magnitude 5 × 10⁴ N/C. Calculate the magnitude of the torque acting on the dipole.',
    formulaExpression: '\\tau = p E \\sin\\theta',
    hint: 'Use τ = pE sin θ and recall sin 30° = 0.5.',
    solutionSteps: [
      'Given: p = 4 × 10⁻⁹ C·m, E = 5 × 10⁴ N/C, θ = 30°.',
      'Substitute into torque formula: τ = pE sin θ.',
      'τ = (4 × 10⁻⁹) × (5 × 10⁴) × sin(30°) = 20 × 10⁻⁵ × 0.5.',
      'τ = 10 × 10⁻⁵ N·m = 1.0 × 10⁻⁴ N·m.',
    ],
    finalAnswer: '1.0 × 10⁻⁴ N·m',
    sourceNote: 'NCERT Class 12 Physics Chapter 1 Exercise',
  },
  {
    id: 'cur-phy12-01-t3-prac-1',
    topicId: 'top-phy-12-01-03',
    category: 'practice',
    track: 'both',
    difficulty: 'moderate',
    questionText:
      'For a short electric dipole at equal distance r from its center, what is the ratio of the axial electric field magnitude to the equatorial electric field magnitude?',
    options: [
      { key: 'A', text: '1 : 2' },
      { key: 'B', text: '1 : 1' },
      { key: 'C', text: '2 : 1' },
      { key: 'D', text: '4 : 1' },
    ],
    correctOptionKey: 'C',
    hint: 'Compare E_axial = 2kp / r³ with E_equatorial = kp / r³.',
    solutionSteps: [
      'Short dipole axial field: E_axial = (1 / 4πε₀) · (2p / r³).',
      'Short dipole equatorial field: E_eq = (1 / 4πε₀) · (p / r³).',
      'Dividing gives E_axial / E_eq = 2 : 1 (and they point in opposite directions).',
    ],
    finalAnswer: 'Option (C): 2 : 1',
    sourceNote: 'SharpMind conceptual practice (Moderate)',
  },
  {
    id: 'cur-phy12-01-t3-prac-2',
    topicId: 'top-phy-12-01-03',
    category: 'practice',
    track: 'both',
    difficulty: 'advanced',
    questionText:
      'At which angles θ between dipole moment p and uniform field E is the dipole in (a) stable equilibrium and (b) unstable equilibrium?',
    formulaExpression: 'U = -p E \\cos\\theta',
    solutionSteps: [
      'Potential energy is U = −pE cos θ, and torque is τ = pE sin θ.',
      'Equilibrium requires τ = 0, so θ = 0° or θ = 180°.',
      'At θ = 0°, U = −pE (minimum possible energy) → Stable equilibrium.',
      'At θ = 180°, U = +pE (maximum energy) → Unstable equilibrium.',
    ],
    finalAnswer: 'Stable at θ = 0° (U = −pE); Unstable at θ = 180° (U = +pE).',
    sourceNote: 'SharpMind conceptual practice (Advanced)',
  },

  // =========================================================================
  // Topic 4: Electric Flux & Gauss's Law
  // =========================================================================
  {
    id: 'cur-phy12-01-t4-ncert-1',
    topicId: 'top-phy-12-01-04',
    category: 'ncert',
    track: 'boards',
    marks: 3,
    difficulty: 'moderate',
    questionText:
      'A point charge q = 2 μC is placed at the center of a cubic Gaussian surface of side 9 cm. What is the net electric flux through the cube, and what is the flux through one single face?',
    formulaExpression: '\\Phi = \\frac{q_{\\text{enclosed}}}{\\varepsilon_0}',
    solutionSteps: [
      'Given q = 2 μC = 2 × 10⁻⁶ C and ε₀ = 8.854 × 10⁻¹² C²·N⁻¹·m⁻².',
      'By Gauss’s law, total flux is independent of cube size: Φ_total = q / ε₀ = (2 × 10⁻⁶) / (8.854 × 10⁻¹²).',
      'Φ_total ≈ 2.26 × 10⁵ N·m²/C.',
      'By symmetry across 6 identical faces: Φ_face = Φ_total / 6 ≈ 3.77 × 10⁴ N·m²/C.',
    ],
    finalAnswer: 'Φ_total ≈ 2.26 × 10⁵ N·m²/C; Φ_face ≈ 3.77 × 10⁴ N·m²/C',
    sourceNote: 'NCERT Class 12 Physics Chapter 1 Exercise',
  },
  {
    id: 'cur-phy12-01-t4-ncert-2',
    topicId: 'top-phy-12-01-04',
    category: 'ncert',
    track: 'boards',
    marks: 3,
    difficulty: 'advanced',
    questionText:
      'An electric field has components Eₓ = α x^(1/2), Eᵧ = 0, E_z = 0 with α = 800 N/(C·m^(1/2)). Calculate the net flux through a cube of side a = 0.1 m placed with its left face at x = a.',
    formulaExpression: '\\Phi_{\\text{net}} = (E_R - E_L) \\cdot A',
    solutionSteps: [
      'Field lies strictly along x, so only the left face (x = a) and right face (x = 2a) contribute to flux.',
      'Left face entering flux: Φ_L = −E_L · a² = −α a^(1/2) · a² = −α a^(5/2).',
      'Right face leaving flux: Φ_R = +E_R · a² = +α (2a)^(1/2) · a² = +α √2 a^(5/2).',
      'Net flux: Φ_net = α a^(5/2) (√2 − 1) = 800 × (0.1)^(5/2) × 0.414 ≈ 1.05 N·m²/C.',
    ],
    finalAnswer: 'Φ_net ≈ 1.05 N·m²/C',
    sourceNote: 'NCERT Class 12 Physics Chapter 1 Exercise (worked classic)',
  },
  {
    id: 'cur-phy12-01-t4-b-2024',
    topicId: 'top-phy-12-01-04',
    category: 'pyq',
    track: 'boards',
    year: 2024,
    setLabel: 'MCQ / 1 Mark',
    marks: 1,
    difficulty: 'easy',
    questionText: 'What is the electric field at any point strictly inside a uniformly charged hollow conducting spherical shell?',
    options: [
      { key: 'A', text: 'Zero' },
      { key: 'B', text: 'σ / ε₀' },
      { key: 'C', text: 'σ / 2ε₀' },
      { key: 'D', text: 'q / (4πε₀ R²)' },
    ],
    correctOptionKey: 'A',
    hint: 'Draw a concentric Gaussian sphere of radius r < R and check q_enclosed.',
    solutionSteps: [
      'All charge on a conducting shell resides on its outer surface.',
      'Any Gaussian sphere drawn inside (r < R) encloses q_enc = 0.',
      'By Gauss’s law: E · (4πr²) = 0 / ε₀ ⇒ E = 0 everywhere inside.',
    ],
    finalAnswer: 'Option (A): Zero',
    sourceNote: 'CBSE Class 12 Physics PYQ concept (2024/2025)',
  },
  {
    id: 'cur-phy12-01-t4-b-2023',
    topicId: 'top-phy-12-01-04',
    category: 'pyq',
    track: 'boards',
    year: 2023,
    setLabel: 'Conceptual (1 Mark)',
    marks: 1,
    difficulty: 'easy',
    questionText:
      'If the radius of a spherical Gaussian surface enclosing a point charge is halved, how does the total electric flux through the surface change?',
    solutionSteps: [
      'Gauss’s law states Φ = q_enclosed / ε₀.',
      'The expression contains no dependence on the radius, size, or shape of the closed Gaussian surface.',
      'Therefore, the net electric flux remains completely unchanged.',
    ],
    finalAnswer: 'Unchanged (flux depends only on net enclosed charge).',
    sourceNote: 'CBSE Class 12 Physics Board conceptual PYQ (2023)',
  },
  {
    id: 'cur-phy12-01-t4-b-2022',
    topicId: 'top-phy-12-01-04',
    category: 'pyq',
    track: 'boards',
    year: 2022,
    setLabel: 'Derivation (3–5 Marks)',
    marks: 5,
    difficulty: 'moderate',
    questionText:
      'State Gauss’s law in electrostatics and derive the electric field due to a uniformly charged infinite thin plane sheet of surface charge density σ.',
    formulaExpression: '\\oint \\vec{E} \\cdot d\\vec{A} = \\frac{q_{\\text{enc}}}{\\varepsilon_0}',
    solutionSteps: [
      'Choose a cylindrical Gaussian pillbox of cross-section A piercing perpendicularly through the sheet symmetrically.',
      'The curved surface runs parallel to E, so flux through the curved wall is zero (θ = 90°).',
      'Both flat circular end caps contribute outward flux EA each, giving total flux 2EA.',
      'Enclosed charge is q_enc = σA. By Gauss’s law: 2EA = σA / ε₀.',
      'Cancelling A yields E = σ / (2ε₀), completely independent of distance from the sheet.',
    ],
    finalAnswer: 'E = σ / (2ε₀) directed normal to the sheet',
    sourceNote: 'CBSE Class 12 Physics recurring derivation PYQ',
  },
  {
    id: 'cur-phy12-01-t4-j-2022',
    topicId: 'top-phy-12-01-04',
    category: 'pyq',
    track: 'jee',
    year: 2022,
    setLabel: 'JEE Main 2022',
    marks: 4,
    difficulty: 'moderate',
    questionText:
      'The simplified Gauss-law formula E = q_enc / (ε₀ |A|) can be used directly under which condition?',
    options: [
      { key: 'A', text: 'Only when the Gaussian surface is an equipotential surface' },
      { key: 'B', text: 'Only when |E| is constant on the surface' },
      { key: 'C', text: 'For any choice of Gaussian surface' },
      { key: 'D', text: 'Only when the surface is equipotential AND |E| is constant on the surface' },
    ],
    correctOptionKey: 'D',
    hint: 'To factor |E| out of ∮ E · dA, both magnitude and normal alignment must be constant.',
    solutionSteps: [
      'Gauss’s law in integral form is ∮ E · dA = q_enc / ε₀.',
      'Factoring E outside requires |E| = constant everywhere on the surface.',
      'Reducing E · dA to E dA requires E perpendicular to the surface (equipotential surface).',
      'Hence BOTH conditions must hold simultaneously.',
    ],
    finalAnswer: 'Option (D)',
    sourceNote: 'JEE Main 2022 PYQ',
  },
  {
    id: 'cur-phy12-01-t4-j-2021',
    topicId: 'top-phy-12-01-04',
    category: 'pyq',
    track: 'jee',
    year: 2021,
    setLabel: 'JEE Main 2021',
    marks: 4,
    difficulty: 'moderate',
    questionText:
      'A point charge of +12 mC is placed 6 cm directly above the center of a square of side 12 cm. Find the electric flux through the square face.',
    formulaExpression: '\\Phi_{\\text{face}} = \\frac{q}{6\\varepsilon_0}',
    hint: 'Complete the square into a closed cube of side 12 cm with the charge at its center.',
    solutionSteps: [
      'A distance of 6 cm above the center of a 12 cm square places the charge at the exact geometric center of a 12 cm cube.',
      'Total flux through all 6 symmetric faces: Φ_total = q / ε₀.',
      'Flux through one single square face: Φ_square = q / (6ε₀) = (12 × 10⁻³) / (6ε₀) = (2 × 10⁻³) / ε₀.',
      'Using 1 / (4πε₀) = 9 × 10⁹ ⇒ Φ ≈ 2.26 × 10⁸ N·m²/C.',
    ],
    finalAnswer: 'Φ ≈ 2.26 × 10⁸ N·m²/C (q / 6ε₀)',
    sourceNote: 'JEE Main 2021 PYQ',
  },
  {
    id: 'cur-phy12-01-t4-j-2024',
    topicId: 'top-phy-12-01-04',
    category: 'pyq',
    track: 'jee',
    year: 2024,
    setLabel: 'JEE Main 2024 Concept',
    marks: 4,
    difficulty: 'moderate',
    questionText:
      'Two large parallel thin plane sheets carry uniform surface charge densities +σ and −σ. What is the electric field (a) between the sheets and (b) in the outer regions?',
    solutionSteps: [
      'Each infinite sheet generates a uniform field of magnitude σ / (2ε₀).',
      'Between the sheets: fields from +σ (away) and −σ (toward) point in the same direction, adding to σ / ε₀.',
      'In both outer regions: the two fields point in opposite directions and cancel cleanly to zero.',
    ],
    finalAnswer: 'Between sheets: σ / ε₀; Outer regions: 0',
    sourceNote: 'JEE Main 2024 superposition pattern',
  },
  {
    id: 'cur-phy12-01-t4-prac-1',
    topicId: 'top-phy-12-01-04',
    category: 'practice',
    track: 'both',
    difficulty: 'easy',
    questionText: 'A closed box encloses charges +3q, −5q, and +4q. What is the net electric flux leaving the box?',
    solutionSteps: [
      'Net enclosed charge q_enc = +3q − 5q + 4q = +2q.',
      'By Gauss’s law: Φ = q_enc / ε₀ = 2q / ε₀.',
    ],
    finalAnswer: '2q / ε₀',
    sourceNote: 'SharpMind conceptual practice (Easy)',
  },
  {
    id: 'cur-phy12-01-t4-prac-2',
    topicId: 'top-phy-12-01-04',
    category: 'practice',
    track: 'both',
    difficulty: 'advanced',
    questionText:
      'A point charge q sits inside a closed irregular surface, and a second charge Q sits outside it. Which charge affects (a) the total electric flux through the surface and (b) the electric field E at a point on the surface?',
    solutionSteps: [
      'Total flux ∮ E · dA = q_enc / ε₀ receives zero net contribution from external charge Q (every entering line exits again).',
      'However, the local electric field vector E at any specific point on the surface is the superposition of BOTH q AND Q.',
    ],
    finalAnswer: 'Total flux: only q; Local electric field E: both q and Q.',
    sourceNote: 'SharpMind conceptual practice (Advanced)',
  },
];

export function getCuratedQuestionsForTopic(
  topicId: string,
  chapterId?: string
): CuratedQuestion[] {
  return CURATED_QUESTIONS.filter(
    (q) => q.topicId === topicId || (!q.topicId && chapterId && q.chapterId === chapterId)
  );
}
