import { FocusTopic } from '../types';
import { makeCurriculumTopic, SubtypeSpec } from './syllabusHelpers';

function quantTopic(
  id: string,
  subjectName: string,
  topicName: string,
  estimatedMinutes: number,
  priority: 'critical' | 'recommended' | 'routine',
  specs: SubtypeSpec[],
  sourceReason?: string
): FocusTopic {
  return makeCurriculumTopic({
    id,
    subjectName,
    topicName,
    sourceReason:
      sourceReason || `SSC CGL Tier 2 Quantitative Abilities · ${specs.length} question types`,
    estimatedMinutes,
    priority,
    stages: ['tier_2', 'tier_1'],
    specs,
  });
}

export const QUANT_ALGEBRA_GEOMETRY_TOPICS: FocusTopic[] = [
  // 2. ALGEBRA (8 topics)
  quantTopic('ssc_math_alg_id', 'Maths · 2. Algebra', 'Algebraic identities and factorisation', 35, 'critical', [
    {
      id: 'alg_id_1',
      title: 'Expand and simplify',
      tags: ['EASY'],
      forms: ['Q: (2x + 3)². (Ans: 4x² + 12x + 9)'],
    },
    {
      id: 'alg_id_2',
      title: 'Value from sum and product',
      tags: ['EASY', 'HARD'],
      forms: ['Q: x + y = 7 and xy = 10. Find x² + y² and x³ + y³. (Ans: 29 and 133)'],
    },
    {
      id: 'alg_id_3',
      title: 'Factorise and find factors',
      tags: ['EASY', 'CONCEPT'],
      forms: ['Q: Factorise x³ − 27. (Ans: (x − 3)(x² + 3x + 9))'],
    },
    {
      id: 'alg_id_4',
      title: 'a³ + b³ + c³ − 3abc',
      tags: ['CONCEPT', 'TRAP'],
      forms: [
        'Q: a + b + c = 9 and ab + bc + ca = 26. Find a³ + b³ + c³ − 3abc. (Ans: 27)',
        'Q: If a + b + c = 0 and abc = 4, find a³ + b³ + c³. (Ans: 12)',
      ],
    },
    {
      id: 'alg_id_5',
      title: 'Large-number identities',
      tags: ['EASY'],
      forms: ['Q: Value of 999³. (Ans: 997,002,999)'],
    },
    {
      id: 'alg_id_6',
      title: 'Sum of squares equals zero',
      tags: ['CONCEPT', 'TRAP'],
      forms: ['Q: (a − 2)² + (b − 3)² + (c − 5)² = 0. Find a + b + c. (Ans: 10)'],
    },
    {
      id: 'alg_id_7',
      title: 'Complete the square',
      tags: ['HARD'],
      forms: ['Q: Minimum value of x² − 6x + 13. (Ans: 4)'],
    },
  ]),

  quantTopic('ssc_math_alg_lin', 'Maths · 2. Algebra', 'Linear equations', 30, 'recommended', [
    {
      id: 'lin_1',
      title: 'One-variable word problems',
      tags: ['EASY'],
      forms: ['Q: Three consecutive integers sum to 72. The largest? (Ans: 25)'],
    },
    {
      id: 'lin_2',
      title: 'Two-variable systems',
      tags: ['EASY'],
      forms: ['Q: 2x + 3y = 12 and 3x + 2y = 13. Find x + y. (Ans: 5)'],
    },
    {
      id: 'lin_3',
      title: 'Three-variable systems',
      tags: ['HARD'],
      forms: ['Q: x + y = 5, y + z = 7, z + x = 8. Find x + y + z. (Ans: 10)'],
    },
    {
      id: 'lin_4',
      title: 'Number of solutions',
      tags: ['CONCEPT', 'TRAP'],
      forms: ['Q: For what k do 2x + 3y = 5 and 4x + 6y = k have infinitely many solutions? (Ans: k = 10)'],
    },
    {
      id: 'lin_5',
      title: 'Fraction-form equations',
      tags: ['HARD'],
      forms: ['Q: x/3 + y/4 = 4 and x/6 + y/2 = 5. Find x and y. (Ans: x = 6, y = 8)'],
    },
    {
      id: 'lin_6',
      title: 'Modulus equations',
      tags: ['TRAP'],
      forms: ['Q: |2x − 3| = 7. (Ans: x = 5 or −2)'],
    },
    {
      id: 'lin_7',
      title: 'Integer solutions',
      tags: ['HARD'],
      forms: ['Q: Number of positive integer solutions of 3x + 2y = 20. (Ans: 3)'],
    },
  ]),

  quantTopic('ssc_math_alg_quad', 'Maths · 2. Algebra', 'Quadratic equations', 35, 'critical', [
    {
      id: 'quad_1',
      title: 'Solve by factorising or formula',
      tags: ['EASY'],
      forms: ['Q: x² − 5x + 6 = 0. (Ans: 2, 3)'],
    },
    {
      id: 'quad_2',
      title: 'Nature of roots',
      tags: ['CONCEPT'],
      forms: ['Q: Nature of roots of 2x² + 3x + 5 = 0. (Ans: imaginary, since D = 9 − 40 < 0)'],
    },
    {
      id: 'quad_3',
      title: 'Sum and product of roots',
      tags: ['EASY', 'HARD'],
      forms: ['Q: α, β are roots of x² − 5x + 6 = 0. Find α² + β² and 1/α + 1/β. (Ans: 13 and 5/6)'],
    },
    {
      id: 'quad_4',
      title: 'Conditions on roots',
      tags: ['CONCEPT', 'TRAP'],
      forms: ['Q: Value of k for equal roots of x² + kx + 9 = 0. (Ans: k = ±6)'],
    },
    {
      id: 'quad_5',
      title: 'Equations reducible to quadratic',
      tags: ['HARD'],
      forms: ['Q: x + 1/x = 5/2. Find x. (Ans: 2 or 1/2)'],
    },
    {
      id: 'quad_6',
      title: 'Word problems',
      tags: ['HARD'],
      forms: ['Q: Product of two consecutive positive integers is 132. The larger? (Ans: 12)'],
    },
    {
      id: 'quad_7',
      title: 'Maximum or minimum',
      tags: ['CONCEPT'],
      forms: ['Q: Minimum value of 2x² − 8x + 3. (Ans: −5)'],
    },
    {
      id: 'quad_8',
      title: 'Common root',
      tags: ['HARD'],
      forms: ['Q: Common root of x² − 5x + 6 = 0 and x² − 7x + 10 = 0. (Ans: 2)'],
    },
  ]),

  quantTopic('ssc_math_alg_surds', 'Maths · 2. Algebra', 'Surds and indices in equations', 25, 'recommended', [
    {
      id: 'surd_1',
      title: 'Exponent equations',
      tags: ['EASY'],
      forms: ['Q: 2^x = 32 and 3^(x+1) = 81. Find x in each. (Ans: 5 and 3)'],
    },
    {
      id: 'surd_2',
      title: 'Sums of powers',
      tags: ['HARD'],
      forms: ['Q: 2^(x+2) + 2^x = 20. Find x. (Ans: 2)'],
    },
    {
      id: 'surd_3',
      title: 'Radical equations',
      tags: ['TRAP'],
      forms: ['Q: √(x + 5) = x − 1. (Ans: x = 4; reject −1)'],
    },
    {
      id: 'surd_4',
      title: 'Rationalise and evaluate',
      tags: ['HARD'],
      forms: ['Q: x = 3 + 2√2. Find x + 1/x. (Ans: 6)'],
    },
    {
      id: 'surd_5',
      title: 'Compare surds',
      tags: ['HARD'],
      forms: ['Q: Which is larger, √3 or ∛5? (Ans: √3)'],
    },
  ]),

  quantTopic('ssc_math_alg_ineq', 'Maths · 2. Algebra', 'Inequalities and maxima or minima', 25, 'recommended', [
    {
      id: 'ineq_1',
      title: 'Linear inequalities',
      tags: ['EASY'],
      forms: ['Q: Range of x if 2x − 3 < 7. (Ans: x < 5)'],
    },
    {
      id: 'ineq_2',
      title: 'Integer solutions',
      tags: ['TRAP'],
      forms: ['Q: Number of integers satisfying −3 ≤ x < 4. (Ans: 7)'],
    },
    {
      id: 'ineq_3',
      title: 'AM-GM applications',
      tags: ['CONCEPT'],
      forms: ['Q: Minimum value of x + 1/x for x > 0. (Ans: 2)'],
    },
    {
      id: 'ineq_4',
      title: 'Quadratic and trig extremes',
      tags: ['HARD'],
      forms: ['Q: Maximum value of 5 − (x − 2)². (Ans: 5)'],
    },
    {
      id: 'ineq_5',
      title: 'Modulus inequalities',
      tags: ['TRAP'],
      forms: ['Q: Solve |x − 2| < 3. (Ans: −1 < x < 5)'],
    },
  ]),

  quantTopic('ssc_math_alg_rem', 'Maths · 2. Algebra', 'Remainder and factor theorem', 25, 'recommended', [
    {
      id: 'rem_1',
      title: 'Remainder on division by (x − a)',
      tags: ['EASY', 'CONCEPT'],
      forms: ['Q: Remainder when x³ + 2x² − 5 is divided by (x − 1). (Ans: −2)'],
    },
    {
      id: 'rem_2',
      title: 'Factor condition',
      tags: ['EASY'],
      forms: ['Q: If (x − 2) is a factor of x³ − 3x² + kx + 2, find k. (Ans: 1)'],
    },
    {
      id: 'rem_3',
      title: 'Divisor of form (ax + b)',
      tags: ['TRAP'],
      forms: ['Q: Remainder when 2x² + 3x + 1 is divided by (2x − 1). (Ans: 3)'],
    },
    {
      id: 'rem_4',
      title: 'Quadratic divisor',
      tags: ['HARD'],
      forms: ['Q: Remainder when x³ is divided by x² − 1. (Ans: x)'],
    },
    {
      id: 'rem_5',
      title: 'Two remainders given',
      tags: ['HARD'],
      forms: ['Q: p(x) leaves 5 on division by (x − 1) and 7 on (x − 2). Remainder on (x − 1)(x − 2)? (Ans: 2x + 3)'],
    },
    {
      id: 'rem_6',
      title: 'Divisibility of xⁿ + aⁿ',
      tags: ['CONCEPT'],
      forms: ['Q: x⁵ + 32 is divisible by which linear factor? (Ans: x + 2)'],
    },
  ]),

  quantTopic('ssc_math_alg_rec', 'Maths · 2. Algebra', 'x + 1/x and cube identities', 30, 'critical', [
    {
      id: 'rec_1',
      title: 'From x + 1/x',
      tags: ['EASY'],
      forms: ['Q: x + 1/x = 3. Find x³ + 1/x³. (Ans: 18)'],
    },
    {
      id: 'rec_2',
      title: 'From x − 1/x',
      tags: ['TRAP'],
      forms: ['Q: x − 1/x = 4. Find x + 1/x. (Ans: ±2√5)'],
    },
    {
      id: 'rec_3',
      title: 'From x² + 1/x²',
      tags: ['TRAP'],
      forms: ['Q: x² + 1/x² = 14. Find x + 1/x. (Ans: ±4)'],
    },
    {
      id: 'rec_4',
      title: 'Equation to x + 1/x',
      tags: ['CONCEPT', 'HARD'],
      forms: ['Q: x² − 4x + 1 = 0. Find x² + 1/x². (Ans: 14)'],
    },
    {
      id: 'rec_5',
      title: 'Surd form of x',
      tags: ['HARD'],
      forms: ['Q: x = 2 + √3. Find x + 1/x. (Ans: 4)'],
    },
    {
      id: 'rec_6',
      title: 'Higher powers',
      tags: ['HARD'],
      forms: ['Q: x + 1/x = 3. Find x⁴ + 1/x⁴. (Ans: 47)'],
    },
  ]),

  quantTopic('ssc_math_alg_rat', 'Maths · 2. Algebra', 'Ratio-based and a + b + c = 0 type', 25, 'recommended', [
    {
      id: 'arat_1',
      title: 'Equal ratio substitution',
      tags: ['EASY', 'HARD'],
      forms: ['Q: a/b = c/d = 2. Find (a + c)/(b + d). (Ans: 2)'],
    },
    {
      id: 'arat_2',
      title: 'Componendo-dividendo',
      tags: ['EASY', 'CONCEPT'],
      forms: ['Q: a/b = 3/2. Find (a + b)/(a − b). (Ans: 5)'],
    },
    {
      id: 'arat_3',
      title: 'Expressions from ratios',
      tags: ['EASY'],
      forms: ['Q: x:y:z = 2:3:4. Find (x + y)/z. (Ans: 5/4)'],
    },
    {
      id: 'arat_4',
      title: 'If a + b + c = 0',
      tags: ['CONCEPT', 'TRAP'],
      forms: ['Q: a + b + c = 0. Find a²/bc + b²/ca + c²/ab. (Ans: 3)'],
    },
    {
      id: 'arat_5',
      title: 'Symmetric expressions',
      tags: ['HARD'],
      forms: ['Q: a + b + c = 6, ab + bc + ca = 11, abc = 6. Find a³ + b³ + c³. (Ans: 36)'],
    },
  ]),

  // 3. GEOMETRY (5 topics)
  quantTopic('ssc_math_geo_lines', 'Maths · 3. Geometry', 'Lines and angles', 20, 'recommended', [
    {
      id: 'line_1',
      title: 'Basic angle relations',
      tags: ['EASY'],
      forms: ['Q: Supplement of 65°. (Ans: 115°)'],
    },
    {
      id: 'line_2',
      title: 'Parallel lines and a transversal',
      tags: ['EASY', 'HARD'],
      forms: ['Q: AB ∥ CD; one co-interior angle is 65°. The other? (Ans: 115°)'],
    },
    {
      id: 'line_3',
      title: 'Angles at a point and ratios',
      tags: ['EASY', 'TRAP'],
      forms: ['Q: Angles in ratio 2:3:4 lie on a straight line. The largest? (Ans: 80°)'],
    },
    {
      id: 'line_4',
      title: 'Angle bisectors between lines',
      tags: ['CONCEPT'],
      forms: ['Q: Bisectors of two co-interior angles meet at what angle? (Ans: 90°)'],
    },
  ]),

  quantTopic('ssc_math_geo_tri', 'Maths · 3. Geometry', 'Triangles', 45, 'critical', [
    {
      id: 'tri_1',
      title: 'Angle sum and exterior angle',
      tags: ['EASY'],
      forms: ['Q: Angles are in ratio 2:3:4. The smallest? (Ans: 40°)'],
    },
    {
      id: 'tri_2',
      title: 'Angles at triangle centres',
      tags: ['CONCEPT', 'TRAP'],
      forms: ['Q: In ΔABC, ∠A = 50°. Find ∠BIC (incentre), ∠BOC (circumcentre), ∠BHC (orthocentre). (Ans: 115°, 100°, 130°)'],
    },
    {
      id: 'tri_3',
      title: 'Centroid and medians',
      tags: ['CONCEPT'],
      forms: ['Q: A median is 12 cm. Distance from vertex to centroid? (Ans: 8 cm)'],
    },
    {
      id: 'tri_4',
      title: 'Inradius and circumradius',
      tags: ['EASY', 'CONCEPT'],
      forms: ['Q: Right triangle 6, 8, 10. Inradius and circumradius? (Ans: 2 and 5)'],
    },
    {
      id: 'tri_5',
      title: 'Pythagoras and triples',
      tags: ['EASY'],
      forms: ['Q: Altitude to the hypotenuse of a 3-4-5 triangle. (Ans: 2.4)'],
    },
    {
      id: 'tri_6',
      title: 'Similarity and proportionality',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: DE ∥ BC, AD = 4, DB = 6, AE = 6. Find EC. (Ans: 9)',
        'Q: Sides of two similar triangles are 3:5. Ratio of areas? (Ans: 9:25)',
      ],
    },
    {
      id: 'tri_7',
      title: 'Congruence criteria',
      tags: ['CONCEPT', 'TRAP'],
      forms: ['Q: Which is not a congruence criterion: SAS, ASA, SSA, RHS? (Ans: SSA)'],
    },
    {
      id: 'tri_8',
      title: 'Angle bisector and mid-point theorems',
      tags: ['CONCEPT'],
      forms: ['Q: AB = 6, AC = 9, BC = 10; the bisector from A meets BC at D. Find BD. (Ans: 4)'],
    },
    {
      id: 'tri_9',
      title: 'Triangle inequality',
      tags: ['CONCEPT', 'TRAP'],
      forms: ['Q: Two sides are 7 and 10. Range of the third side? (Ans: 3 < x < 17)'],
    },
    {
      id: 'tri_10',
      title: 'Area forms',
      tags: ['EASY'],
      forms: ['Q: Area of a triangle with sides 13, 14, 15. (Ans: 84)'],
    },
    {
      id: 'tri_11',
      title: 'Equilateral test',
      tags: ['CONCEPT', 'TRAP'],
      forms: ['Q: a² + b² + c² = ab + bc + ca. What kind of triangle? (Ans: equilateral)'],
    },
    {
      id: 'tri_12',
      title: 'Tangent lengths from incircle touch points',
      tags: ['HARD'],
      forms: ['Q: AB = 7, BC = 8, CA = 9. Tangent length from A to the incircle? (Ans: 4)'],
    },
  ]),

  quantTopic('ssc_math_geo_quad', 'Maths · 3. Geometry', 'Quadrilaterals and polygons', 35, 'recommended', [
    {
      id: 'qpoly_1',
      title: 'Regular polygon angles',
      tags: ['EASY'],
      forms: [
        'Q: Each interior angle is 140°. Number of sides? (Ans: 9)',
        'Q: Number of diagonals of a hexagon. (Ans: 9)',
      ],
    },
    {
      id: 'qpoly_2',
      title: 'Parallelogram properties',
      tags: ['CONCEPT'],
      forms: ['Q: Two adjacent angles are in ratio 2:3. The larger? (Ans: 108°)'],
    },
    {
      id: 'qpoly_3',
      title: 'Rhombus',
      tags: ['EASY'],
      forms: ['Q: Diagonals 16 and 12. Side and area? (Ans: 10 and 96)'],
    },
    {
      id: 'qpoly_4',
      title: 'Rectangle and square',
      tags: ['EASY'],
      forms: ['Q: Diagonal of a square is 10√2. Side? (Ans: 10)'],
    },
    {
      id: 'qpoly_5',
      title: 'Trapezium',
      tags: ['HARD'],
      forms: ['Q: Parallel sides 10 and 6, height 4. Area? (Ans: 32)'],
    },
    {
      id: 'qpoly_6',
      title: 'Cyclic quadrilateral',
      tags: ['CONCEPT', 'HARD'],
      forms: ['Q: One angle of a cyclic quadrilateral is 80°. The opposite angle? (Ans: 100°)'],
    },
    {
      id: 'qpoly_7',
      title: 'Tangential quadrilateral',
      tags: ['CONCEPT'],
      forms: ['Q: Quadrilateral with an incircle: AB = 6, BC = 7, CD = 9. Find AD. (Ans: 8)'],
    },
    {
      id: 'qpoly_8',
      title: 'Mid-point quadrilateral',
      tags: ['CONCEPT'],
      forms: ['Q: Joining the mid-points of the sides of a rectangle forms what figure? (Ans: rhombus)'],
    },
    {
      id: 'qpoly_9',
      title: 'Polygon in a circle',
      tags: ['EASY', 'HARD'],
      forms: ['Q: Regular hexagon in a circle of radius 6. Side? (Ans: 6)'],
    },
  ]),

  quantTopic('ssc_math_geo_circ', 'Maths · 3. Geometry', 'Circles', 40, 'critical', [
    {
      id: 'cir_1',
      title: 'Chord properties',
      tags: ['EASY'],
      forms: ['Q: Chord 16 cm in a circle of radius 10 cm. Distance from the centre? (Ans: 6 cm)'],
    },
    {
      id: 'cir_2',
      title: 'Angle properties',
      tags: ['EASY'],
      forms: ['Q: Angle at the circumference is 40°. Angle at the centre? (Ans: 80°)'],
    },
    {
      id: 'cir_3',
      title: 'Tangent properties',
      tags: ['EASY'],
      forms: ['Q: A point is 13 cm from the centre of a circle of radius 5 cm. Tangent length? (Ans: 12 cm)'],
    },
    {
      id: 'cir_4',
      title: 'Alternate segment theorem',
      tags: ['CONCEPT', 'HARD'],
      forms: ['Q: Tangent-chord angle is 50°. Angle in the alternate segment? (Ans: 50°)'],
    },
    {
      id: 'cir_5',
      title: 'Intersecting chords and secants',
      tags: ['CONCEPT', 'TRAP'],
      forms: [
        'Q: Chords AB and CD meet at P; PA = 4, PB = 6, PC = 3. Find PD. (Ans: 8)',
        'Q: Tangent PT and secant PAB with PA = 4, AB = 5. Find PT. (Ans: 6)',
      ],
    },
    {
      id: 'cir_6',
      title: 'Common tangents',
      tags: ['CONCEPT', 'TRAP'],
      forms: [
        'Q: Centres 13 cm apart, radii 8 and 3. Length of direct common tangent? (Ans: 12 cm)',
        'Q: Centres 17 cm apart, radii 5 and 3. Length of transverse tangent? (Ans: 15 cm)',
        'Q: Two circles touch externally. Number of common tangents? (Ans: 3)',
      ],
    },
    {
      id: 'cir_7',
      title: 'Touching circles',
      tags: ['EASY', 'TRAP'],
      forms: ['Q: Radii 5 and 3 touch externally. Distance between centres? (Ans: 8; internally it would be 2)'],
    },
    {
      id: 'cir_8',
      title: 'Cyclic quadrilateral with a circle',
      tags: ['HARD'],
      forms: ['Q: ∠ABC = 70° in cyclic quadrilateral ABCD. Find ∠ADC. (Ans: 110°)'],
    },
    {
      id: 'cir_9',
      title: 'Arcs, sectors and angles',
      tags: ['EASY'],
      forms: ['Q: Arc subtends 60° at the centre of a circle of radius 21. Arc length? (Ans: 22)'],
    },
    {
      id: 'cir_10',
      title: 'Circle with square or triangle',
      tags: ['EASY'],
      forms: ['Q: Square inscribed in a circle of radius 5. Side? (Ans: 5√2)'],
    },
    {
      id: 'cir_11',
      title: 'Two intersecting circles',
      tags: ['HARD'],
      forms: ['Q: Two circles of radius 5 with centres 8 apart. Common chord? (Ans: 6)'],
    },
  ]),

  quantTopic('ssc_math_geo_coord', 'Maths · 3. Geometry', 'Coordinate geometry (basic)', 25, 'recommended', [
    {
      id: 'coord_1',
      title: 'Distance and mid-point',
      tags: ['EASY'],
      forms: ['Q: A(1, 2) and B(4, 6). Distance and mid-point? (Ans: 5 and (2.5, 4))'],
    },
    {
      id: 'coord_2',
      title: 'Section formula',
      tags: ['EASY'],
      forms: ['Q: Point dividing A(2, 3) and B(8, 9) in 1:2. (Ans: (4, 5))'],
    },
    {
      id: 'coord_3',
      title: 'Slope and line equation',
      tags: ['EASY'],
      forms: ['Q: Line through (1, 2) and (3, 8). Slope and equation? (Ans: 3 and y = 3x − 1)'],
    },
    {
      id: 'coord_4',
      title: 'Area and collinearity',
      tags: ['EASY'],
      forms: ['Q: Area of triangle with vertices (0, 0), (4, 0), (0, 3). (Ans: 6)'],
    },
    {
      id: 'coord_5',
      title: 'Centroid',
      tags: ['EASY'],
      forms: ['Q: Two vertices are (1, 2) and (3, 4); centroid is (3, 4). Third vertex? (Ans: (5, 6))'],
    },
    {
      id: 'coord_6',
      title: 'Quadrant and reflection',
      tags: ['EASY'],
      forms: ['Q: In which quadrant is (−3, 4)? (Ans: second)'],
    },
    {
      id: 'coord_7',
      title: 'Intersection and axis triangle',
      tags: ['HARD'],
      forms: ['Q: Area of the triangle formed by x/3 + y/4 = 1 with the axes. (Ans: 6)'],
    },
  ]),
];
