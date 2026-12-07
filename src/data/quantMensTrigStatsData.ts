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

export const QUANT_MENS_TRIG_STATS_TOPICS: FocusTopic[] = [
  // 4. MENSURATION (2 topics)
  quantTopic('ssc_math_men_2d', 'Maths · 4. Mensuration', '2D figures', 40, 'critical', [
    {
      id: 'm2d_1',
      title: 'Triangle area, all forms',
      tags: ['EASY'],
      forms: ['Q: Triangle with sides 5, 12, 13. Area? (Ans: 30)'],
    },
    {
      id: 'm2d_2',
      title: 'Rectangle and square',
      tags: ['EASY', 'TRAP'],
      forms: ['Q: Length up 20% and breadth down 20%. Change in area? (Ans: 4% decrease)'],
    },
    {
      id: 'm2d_3',
      title: 'Parallelogram, rhombus, trapezium, kite',
      tags: ['EASY', 'HARD'],
      forms: ['Q: Parallelogram with base 12 and height 5. Area? (Ans: 60)'],
    },
    {
      id: 'm2d_4',
      title: 'Circle basics',
      tags: ['EASY'],
      forms: ['Q: Circumference is 44 cm. Area? (Ans: 154 cm²)'],
    },
    {
      id: 'm2d_5',
      title: 'Wheels and revolutions',
      tags: ['EASY', 'TRAP'],
      forms: ['Q: Wheel of diameter 70 cm. Revolutions to cover 440 m? (Ans: 200)'],
    },
    {
      id: 'm2d_6',
      title: 'Sector and segment',
      tags: ['HARD'],
      forms: [
        'Q: Sector of radius 14 with a 90° angle. Area? (Ans: 154)',
        'Q: Tip of a 7 cm minute hand sweeps for 30 minutes. Area swept? (Ans: 77)',
      ],
    },
    {
      id: 'm2d_7',
      title: 'Paths, fencing, tiling and painting',
      tags: ['EASY', 'TRAP'],
      forms: ['Q: 20 m × 15 m rectangle with a 2 m path outside. Area of the path? (Ans: 156 m²)'],
    },
    {
      id: 'm2d_8',
      title: 'Combined and shaded figures',
      tags: ['HARD'],
      forms: ['Q: Square of side 14 with semicircles drawn outward on all four sides. Total area? (Ans: 504)'],
    },
    {
      id: 'm2d_9',
      title: 'Regular polygons',
      tags: ['HARD'],
      forms: ['Q: Regular hexagon of side 4. Area? (Ans: 24√3)'],
    },
    {
      id: 'm2d_10',
      title: 'Ratio of areas and perimeters',
      tags: ['EASY', 'CONCEPT'],
      forms: ['Q: Sides of two squares are 3:4. Ratio of areas? (Ans: 9:16)'],
    },
    {
      id: 'm2d_11',
      title: 'Largest figure inside another',
      tags: ['HARD'],
      forms: ['Q: Largest square inside a circle of radius 7. Area? (Ans: 98)'],
    },
  ]),

  quantTopic('ssc_math_men_3d', 'Maths · 4. Mensuration', '3D solids', 45, 'critical', [
    {
      id: 'm3d_1',
      title: 'Cube and cuboid',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Cuboid 8 × 6 × 5. Space diagonal? (Ans: 5√5)',
        'Q: A painted cube of side 4 is cut into unit cubes. How many have exactly 2 faces painted? (Ans: 24)',
        'Q: Open box from a 12 × 8 sheet by cutting 2 cm squares from each corner. Volume? (Ans: 64 cm³)',
      ],
    },
    {
      id: 'm3d_2',
      title: 'Cylinder',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: r = 7, h = 10. Curved surface area and volume? (Ans: 440 and 1,540)',
        'Q: Water flows at 2 m/s through a pipe of radius 7 cm. Volume per minute? (Ans: 1,848 litres)',
      ],
    },
    {
      id: 'm3d_3',
      title: 'Cone',
      tags: ['EASY', 'CONCEPT'],
      forms: [
        'Q: r = 3, h = 4. Slant height, CSA, volume? (Ans: 5, 15π, 12π)',
        'Q: Sector of radius 10 and angle 216° is rolled into a cone. Base radius? (Ans: 6)',
      ],
    },
    {
      id: 'm3d_4',
      title: 'Sphere and hemisphere',
      tags: ['EASY', 'HARD'],
      forms: ['Q: Total surface area of a solid hemisphere of radius 7. (Ans: 462)'],
    },
    {
      id: 'm3d_5',
      title: 'Frustum and bucket',
      tags: ['HARD'],
      forms: ['Q: Cone of height 12 is cut 4 units from the apex by a parallel plane. Ratio of the small cone to the whole cone (volume)? (Ans: 1:27)'],
    },
    {
      id: 'm3d_6',
      title: 'Combined solids',
      tags: ['HARD'],
      forms: ['Q: Toy with a cone of height 4 on a hemisphere of radius 3. Volume? (Ans: 30π)'],
    },
    {
      id: 'm3d_7',
      title: 'Melting and recasting',
      tags: ['EASY', 'HARD', 'TRAP'],
      forms: ['Q: Sphere of radius 6 melts into spheres of radius 2. How many? (Ans: 27)'],
    },
    {
      id: 'm3d_8',
      title: 'Change in dimensions',
      tags: ['TRAP'],
      forms: ['Q: Cylinder radius up 10%, height same. Change in volume? (Ans: 21% increase)'],
    },
    {
      id: 'm3d_9',
      title: 'Prism and pyramid',
      tags: ['HARD'],
      forms: ['Q: Square pyramid, base 6, height 4. Volume? (Ans: 48)'],
    },
    {
      id: 'm3d_10',
      title: 'Water displacement',
      tags: ['HARD'],
      forms: ['Q: Sphere of radius 3 is dropped into a cylindrical tank of radius 9. Rise in water level? (Ans: 4/9 cm)'],
    },
    {
      id: 'm3d_11',
      title: 'Cost problems',
      tags: ['TRAP'],
      forms: ['Q: Open-top box 4 × 3 × 2 m. Area to paint inside? (Ans: 40 m²)'],
    },
    {
      id: 'm3d_12',
      title: 'Similar solids',
      tags: ['CONCEPT'],
      forms: ['Q: Heights of two similar cones are 3:4. Ratio of volumes? (Ans: 27:64)'],
    },
    {
      id: 'm3d_13',
      title: 'Solid in a solid',
      tags: ['HARD'],
      forms: ['Q: Cube of side 6 inside a sphere touching all vertices. Radius? (Ans: 3√3)'],
    },
  ]),

  // 5. TRIGONOMETRY (2 topics)
  quantTopic('ssc_math_trig_id', 'Maths · 5. Trigonometry', 'Ratios, identities and values', 40, 'critical', [
    {
      id: 'trig_1',
      title: 'Standard angle values',
      tags: ['EASY'],
      forms: ['Q: sin 30° + cos 60° + tan 45°. (Ans: 2)'],
    },
    {
      id: 'trig_2',
      title: 'Ratios from a right triangle',
      tags: ['EASY'],
      forms: ['Q: Right triangle 3, 4, 5. sin θ and tan θ for the angle opposite 3? (Ans: 3/5 and 3/4)'],
    },
    {
      id: 'trig_3',
      title: 'Given one ratio, find another',
      tags: ['EASY'],
      forms: ['Q: tan θ = 3/4. Find sin θ + cos θ. (Ans: 7/5)'],
    },
    {
      id: 'trig_4',
      title: 'Basic identities',
      tags: ['EASY', 'CONCEPT'],
      forms: ['Q: sin²θ + cos²θ + tan²θ − sec²θ. (Ans: 0)'],
    },
    {
      id: 'trig_5',
      title: 'Given sin + cos',
      tags: ['HARD', 'CONCEPT'],
      forms: ['Q: sin θ + cos θ = √2. Find sin θ cos θ. (Ans: 1/2)'],
    },
    {
      id: 'trig_6',
      title: 'Theta equals 45 type',
      tags: ['HARD', 'TRAP'],
      forms: ['Q: tan θ + cot θ = 2. Find tan²⁰²⁰θ + cot²⁰²⁰θ. (Ans: 2)'],
    },
    {
      id: 'trig_7',
      title: 'Complementary angles',
      tags: ['CONCEPT', 'HARD'],
      forms: [
        'Q: tan 1° · tan 2° ··· tan 89°. (Ans: 1)',
        'Q: sin²1° + sin²2° + ··· + sin²89°. (Ans: 44.5)',
      ],
    },
    {
      id: 'trig_8',
      title: 'Maximum and minimum values',
      tags: ['HARD', 'CONCEPT'],
      forms: [
        'Q: Maximum value of 3 sin θ + 4 cos θ. (Ans: 5)',
        'Q: Minimum value of sin²θ + cosec²θ. (Ans: 2)',
      ],
    },
    {
      id: 'trig_9',
      title: 'Complex simplification',
      tags: ['HARD'],
      forms: ['Q: (1 − sin θ)/cos θ + cos θ/(1 − sin θ). (Ans: 2 sec θ)'],
    },
    {
      id: 'trig_10',
      title: 'Compound angle and double angle',
      tags: ['CONCEPT'],
      forms: ['Q: cos 2θ = 1/2. Find sin²θ. (Ans: 1/4)'],
    },
    {
      id: 'trig_11',
      title: 'Degree and radian',
      tags: ['EASY', 'TRAP'],
      forms: ['Q: π/3 radians in degrees. (Ans: 60°)'],
    },
    {
      id: 'trig_12',
      title: 'Trig inside geometry',
      tags: ['HARD'],
      forms: ['Q: Sides 8 and 10 with included angle 30°. Area? (Ans: 20)'],
    },
  ]),

  quantTopic('ssc_math_trig_hd', 'Maths · 5. Trigonometry', 'Heights and distances', 30, 'recommended', [
    {
      id: 'hd_1',
      title: 'Single angle of elevation or depression',
      tags: ['EASY'],
      forms: ["Q: A tower casts a 30 m shadow when the sun's elevation is 45°. Height? (Ans: 30 m)"],
    },
    {
      id: 'hd_2',
      title: 'Two angles, one object',
      tags: ['HARD'],
      forms: ['Q: Elevation of a tower top is 30°; after moving 20 m closer it is 60°. Height? (Ans: 10√3 m)'],
    },
    {
      id: 'hd_3',
      title: 'Two objects',
      tags: ['HARD'],
      forms: ['Q: Poles of 6 m and 11 m stand 12 m apart. Distance between their tops? (Ans: 13 m)'],
    },
    {
      id: 'hd_4',
      title: 'Flagstaff on a tower',
      tags: ['HARD'],
      forms: ['Q: From a point, the tower top is at 45° and the top of a 5 m flagstaff on it is at 60°. Tower height? (Ans: 5(√3 + 1)/2 m)'],
    },
    {
      id: 'hd_5',
      title: 'Cliff, ship and boat',
      tags: ['EASY', 'HARD'],
      forms: ['Q: From a 100 m lighthouse the depression of a boat is 30°. Distance of the boat? (Ans: 100√3 m)'],
    },
    {
      id: 'hd_6',
      title: 'Shadow problems',
      tags: ['EASY'],
      forms: ["Q: A 6 m pole casts a 2√3 m shadow. Sun's elevation? (Ans: 60°)"],
    },
    {
      id: 'hd_7',
      title: 'Wording trap',
      tags: ['TRAP'],
      forms: ["Q: Observer's eye is 1.5 m above ground; elevation of tower top is 45° from 20 m away. Tower height? (Ans: 21.5 m)"],
    },
  ]),

  // 6. STATISTICS AND DATA (3 topics)
  quantTopic('ssc_math_stat_mmm', 'Maths · 6. Statistics & Data', 'Mean, median, mode and spread', 30, 'recommended', [
    {
      id: 'stat_1',
      title: 'From a list',
      tags: ['EASY'],
      forms: [
        'Q: Median of 3, 7, 9, 12, 15, 18. (Ans: 10.5)',
        'Q: Mode of 2, 3, 3, 5, 5, 5, 7. (Ans: 5)',
      ],
    },
    {
      id: 'stat_2',
      title: 'Frequency distributions',
      tags: ['EASY', 'HARD'],
      forms: ['Q: Values 10, 20, 30 with frequencies 2, 3, 5. Mean? (Ans: 23)'],
    },
    {
      id: 'stat_3',
      title: 'Empirical relation',
      tags: ['CONCEPT'],
      forms: ['Q: Mean 20, median 18. Estimate the mode. (Ans: 14)'],
    },
    {
      id: 'stat_4',
      title: 'Effect of changes',
      tags: ['CONCEPT', 'TRAP'],
      forms: ['Q: Mean is 10. Every value is multiplied by 3 and then 2 is added. New mean? (Ans: 32)'],
    },
    {
      id: 'stat_5',
      title: 'Combined mean',
      tags: ['HARD'],
      forms: ['Q: 10 numbers have mean 20 and 20 numbers have mean 35. Combined mean? (Ans: 30)'],
    },
    {
      id: 'stat_6',
      title: 'Standard deviation and variance',
      tags: ['HARD'],
      forms: ['Q: Standard deviation of 2, 4, 4, 4, 5, 5, 7, 9. (Ans: 2)'],
      drillTip: 'Occasional pattern in Tier 2.',
    },
    {
      id: 'stat_7',
      title: 'Cumulative frequency and ogive',
      tags: ['HARD'],
      forms: ['Q: Classes 0–10 (f = 5), 10–20 (12), 20–30 (18), 30–40 (15). Median class? (Ans: 20–30)'],
    },
  ]),

  quantTopic(
    'ssc_math_stat_di',
    'Maths · 6. Statistics & Data',
    'Data interpretation',
    35,
    'critical',
    [
      {
        id: 'di_1',
        title: 'Tables',
        tags: ['EASY'],
        forms: ['Q: From the table, find the total production of State A over the five years.'],
      },
      {
        id: 'di_2',
        title: 'Bar graphs',
        tags: ['EASY'],
        forms: ['Q: In which year was the percent increase in revenue over the previous year the highest?'],
      },
      {
        id: 'di_3',
        title: 'Line graphs',
        tags: ['EASY', 'TRAP'],
        forms: ['Q: What was the difference between exports and imports in 2023? (Check the axis units.)'],
      },
      {
        id: 'di_4',
        title: 'Pie charts',
        tags: ['EASY', 'TRAP'],
        forms: [
          'Q: Rent has a 72° sector. What percent is that? (Ans: 20%)',
          'Q: Total expenditure is ₹50,000 and food has a 90° sector. Amount spent on food? (Ans: ₹12,500)',
        ],
      },
      {
        id: 'di_5',
        title: 'Mixed charts',
        tags: ['HARD'],
        forms: ["Q: Using the table of total sales and the pie of regional shares, find Region B's sales."],
      },
      {
        id: 'di_6',
        title: 'Percent change, ratio and average across years',
        tags: ['EASY', 'HARD'],
        forms: ['Q: Find the average production from 2021 to 2024 and the ratio of the two highest years.'],
      },
      {
        id: 'di_7',
        title: 'Caselets and missing data',
        tags: ['HARD'],
        forms: ['Q: In a class, 60% are boys. 40% of boys and 25% of girls like cricket. What percent of the class likes cricket? (Ans: 34%)'],
      },
      {
        id: 'di_8',
        title: 'Histograms and frequency polygons',
        tags: ['HARD', 'TRAP'],
        forms: ['Q: Class 0–10 has frequency 4 and class 10–30 has frequency 12. Frequency density of the second class? (Ans: 0.6)'],
      },
    ],
    'DI chart types are listed as question stems since visual charts are omitted.'
  ),

  quantTopic('ssc_math_stat_prob', 'Maths · 6. Statistics & Data', 'Probability', 25, 'recommended', [
    {
      id: 'prob_1',
      title: 'Coins, dice and cards',
      tags: ['EASY'],
      forms: [
        'Q: Probability of a sum of 7 with two dice. (Ans: 1/6)',
        'Q: Probability of drawing a king or a queen from a pack. (Ans: 2/13)',
      ],
    },
    {
      id: 'prob_2',
      title: 'Balls from a bag',
      tags: ['EASY', 'TRAP'],
      forms: ['Q: Bag has 4 red and 6 blue balls; two are drawn without replacement. Both red? (Ans: 2/15)'],
    },
    {
      id: 'prob_3',
      title: 'At least one',
      tags: ['CONCEPT'],
      forms: ['Q: Two coins are tossed. At least one head? (Ans: 3/4)'],
    },
    {
      id: 'prob_4',
      title: 'Combined events',
      tags: ['HARD'],
      forms: ['Q: P(A) = 0.3, P(B) = 0.4, independent. Find P(A and B) and P(A or B). (Ans: 0.12 and 0.58)'],
    },
  ]),
];
