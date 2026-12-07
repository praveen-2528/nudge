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

export const QUANT_ARITHMETIC_TOPICS: FocusTopic[] = [
  quantTopic('ssc_math_num_sys', 'Maths · 1. Arithmetic', 'Number system', 35, 'critical', [
    {
      id: 'ns_1',
      title: 'Divisibility and missing digits',
      tags: ['EASY', 'CONCEPT'],
      forms: ['Q: If 5237x is divisible by 9, find x. (Ans: 1)'],
    },
    {
      id: 'ns_2',
      title: 'Remainder theorems',
      tags: ['HARD', 'CONCEPT'],
      forms: [
        'Q: Remainder when 2^100 is divided by 7. (Ans: 2)',
        'Q: Least number which leaves remainder 5 when divided by 6, 8 and 12. (Ans: 29)',
      ],
    },
    {
      id: 'ns_3',
      title: 'Unit digit and last two digits',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Unit digit of 7^53. (Ans: 7)',
        'Q: Last two digits of 7^100. (Ans: 01)',
      ],
    },
    {
      id: 'ns_4',
      title: 'Factors and divisors',
      tags: ['CONCEPT'],
      forms: [
        'Q: Number of factors of 360. (Ans: 24)',
        'Q: Sum of all factors of 28. (Ans: 56)',
      ],
    },
    {
      id: 'ns_5',
      title: 'Factorials and trailing zeros',
      tags: ['CONCEPT', 'TRAP'],
      forms: ['Q: Number of trailing zeros in 100!. (Ans: 24)'],
    },
    {
      id: 'ns_6',
      title: 'HCF and LCM',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Largest number that divides 61 and 90 leaving remainders 5 and 6. (Ans: 28)',
        'Q: HCF of two numbers is 12, LCM is 180, one number is 36. Find the other. (Ans: 60)',
      ],
    },
    {
      id: 'ns_7',
      title: 'Number properties',
      tags: ['CONCEPT', 'TRAP'],
      forms: [
        'Q: Sum of the first 25 odd numbers. (Ans: 625)',
        'Q: A two-digit number minus its reverse is 27. Find the difference of its digits. (Ans: 3)',
      ],
    },
    {
      id: 'ns_8',
      title: 'Number base',
      tags: ['HARD'],
      forms: ['Q: Binary 1011 in decimal. (Ans: 11)'],
      drillTip: 'Occasional pattern in Tier 2.',
    },
  ]),

  quantTopic('ssc_math_simp', 'Maths · 1. Arithmetic', 'Simplification', 25, 'recommended', [
    {
      id: 'simp_1',
      title: 'BODMAS',
      tags: ['EASY', 'TRAP'],
      forms: ['Q: 18 ÷ 3 × 2 + 4 − 2 × 3. (Ans: 10)'],
    },
    {
      id: 'simp_2',
      title: 'Fractions and decimals',
      tags: ['EASY'],
      forms: ['Q: Write 0.272727... as a fraction. (Ans: 3/11)'],
    },
    {
      id: 'simp_3',
      title: 'Surds and indices',
      tags: ['CONCEPT', 'TRAP'],
      forms: [
        'Q: √(7 + 4√3). (Ans: 2 + √3)',
        'Q: (2³)² ÷ 2^(3²). (Ans: 1/8)',
      ],
    },
    {
      id: 'simp_4',
      title: 'Roots and perfect squares or cubes',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Least number to be added to 1000 to make a perfect square. (Ans: 24)',
        'Q: Least number to be subtracted from 1000 to make a perfect square. (Ans: 39)',
      ],
    },
    {
      id: 'simp_5',
      title: 'Approximation',
      tags: ['EASY'],
      forms: ['Q: 49.98 × 9.97 ÷ 4.99 ≈ ? (Ans: about 100)'],
    },
    {
      id: 'simp_6',
      title: 'Series in simplification',
      tags: ['HARD'],
      forms: ['Q: 1/(1×2) + 1/(2×3) + ... + 1/(9×10). (Ans: 9/10)'],
    },
  ]),

  quantTopic('ssc_math_pct', 'Maths · 1. Arithmetic', 'Percentage', 35, 'critical', [
    {
      id: 'pct_1',
      title: 'Basic percentage',
      tags: ['EASY'],
      forms: ['Q: What percent of 250 is 75? (Ans: 30%)'],
    },
    {
      id: 'pct_2',
      title: 'Percentage change and successive change',
      tags: ['EASY', 'TRAP'],
      forms: ['Q: A price rises 20% and then falls 20%. Net change? (Ans: 4% decrease)'],
    },
    {
      id: 'pct_3',
      title: 'Fraction to percentage',
      tags: ['EASY'],
      forms: ['Q: 3/16 as a percent. (Ans: 18.75%)'],
    },
    {
      id: 'pct_4',
      title: 'Comparison and base questions',
      tags: ['TRAP'],
      forms: ["Q: A's salary is 25% more than B's. B's salary is what percent less than A's? (Ans: 20%)"],
    },
    {
      id: 'pct_5',
      title: 'Population and growth',
      tags: ['EASY', 'TRAP'],
      forms: ['Q: Population of 40,000 grows 10% a year. Population after 2 years? (Ans: 48,400)'],
    },
    {
      id: 'pct_6',
      title: 'Elections and votes',
      tags: ['HARD', 'TRAP'],
      forms: ['Q: Winner got 60% of the valid votes and won by 1,200 votes. Total valid votes? (Ans: 6,000)'],
    },
    {
      id: 'pct_7',
      title: 'Income, expenditure and savings',
      tags: ['EASY', 'HARD'],
      forms: ['Q: Sugar price rises 25%. By what percent must consumption fall to keep spending the same? (Ans: 20%)'],
    },
    {
      id: 'pct_8',
      title: 'Marks and pass percentage',
      tags: ['EASY'],
      forms: ['Q: A student scores 40% and fails by 30 marks; the pass mark is 50%. Maximum marks? (Ans: 300)'],
    },
    {
      id: 'pct_9',
      title: 'Evaporation and water content',
      tags: ['HARD', 'TRAP'],
      forms: ['Q: 100 kg of fresh fruit is 90% water. After drying it is 20% water. New weight? (Ans: 12.5 kg)'],
    },
  ]),

  quantTopic('ssc_math_ratio', 'Maths · 1. Arithmetic', 'Ratio and proportion', 35, 'critical', [
    {
      id: 'rat_1',
      title: 'Basic ratio and sharing',
      tags: ['EASY'],
      forms: ['Q: Divide ₹1,200 in the ratio 3:5. (Ans: ₹450 and ₹750)'],
    },
    {
      id: 'rat_2',
      title: 'Compound, duplicate and triplicate ratio',
      tags: ['CONCEPT'],
      forms: ['Q: Duplicate ratio of 3:4. (Ans: 9:16)'],
    },
    {
      id: 'rat_3',
      title: 'Proportion',
      tags: ['EASY', 'CONCEPT'],
      forms: ['Q: Fourth proportional to 4, 6 and 8. (Ans: 12)'],
    },
    {
      id: 'rat_4',
      title: 'Linking ratios',
      tags: ['EASY'],
      forms: [
        'Q: a:b = 2:3 and b:c = 4:5. Find a:b:c. (Ans: 8:12:15)',
        'Q: (x + y):(x − y) = 7:3. Find x:y. (Ans: 5:2)',
      ],
    },
    {
      id: 'rat_5',
      title: 'Ratio change questions',
      tags: ['HARD'],
      forms: ['Q: Two numbers are in ratio 3:5. When 10 is subtracted from each, the ratio becomes 1:2. Find them. (Ans: 30 and 50)'],
    },
    {
      id: 'rat_6',
      title: 'Money and coins',
      tags: ['HARD', 'TRAP'],
      forms: ['Q: Coins of ₹1, 50p and 25p are in the ratio 5:6:8 with total value ₹210. How many 50p coins? (Ans: 126)'],
    },
    {
      id: 'rat_7',
      title: 'Income, expenditure and savings ratios',
      tags: ['HARD'],
      forms: ["Q: Incomes of A and B are 5:4, expenditures 3:2, and each saves ₹1,600. A's income? (Ans: ₹4,000)"],
    },
    {
      id: 'rat_8',
      title: 'Variation',
      tags: ['CONCEPT'],
      forms: ['Q: y varies inversely with x; y = 6 when x = 4. Find y when x = 3. (Ans: 8)'],
    },
    {
      id: 'rat_9',
      title: 'Direction of ratio',
      tags: ['TRAP'],
      forms: ['Q: A:B = 3:4. B is what fraction of A + B? (Ans: 4/7)'],
    },
  ]),

  quantTopic('ssc_math_avg', 'Maths · 1. Arithmetic', 'Average', 25, 'recommended', [
    {
      id: 'avg_1',
      title: 'Simple and consecutive averages',
      tags: ['EASY'],
      forms: ['Q: Average of the first 20 natural numbers. (Ans: 10.5)'],
    },
    {
      id: 'avg_2',
      title: 'Change in average',
      tags: ['EASY', 'TRAP'],
      forms: ['Q: The average of 10 numbers is 15. One number, 25, is replaced by 5. New average? (Ans: 13)'],
    },
    {
      id: 'avg_3',
      title: 'Weighted average',
      tags: ['EASY'],
      forms: ['Q: 40 boys average 60 marks and 60 girls average 70. Class average? (Ans: 66)'],
    },
    {
      id: 'avg_4',
      title: 'Age averages',
      tags: ['HARD', 'TRAP'],
      forms: [
        'Q: The average age of 4 members is 30. A baby is born. New average? (Ans: 24)',
        'Q: The average age of a family of 5 is 28. The youngest is 8. What was the average when the youngest was born? (Ans: 25)',
      ],
    },
    {
      id: 'avg_5',
      title: 'Wrong value corrected',
      tags: ['TRAP'],
      forms: ['Q: The average of 20 numbers is 15. Later, 36 was found misread as 26. Correct average? (Ans: 15.5)'],
    },
    {
      id: 'avg_6',
      title: 'Cricket-style averages',
      tags: ['EASY', 'HARD'],
      forms: ['Q: Average after 12 innings is 48. He scores 100 in the 13th. New average? (Ans: 52)'],
    },
    {
      id: 'avg_7',
      title: 'Average speed',
      tags: ['TRAP'],
      forms: ['Q: A man goes at 60 km/h and returns at 40 km/h. Average speed? (Ans: 48 km/h)'],
    },
    {
      id: 'avg_8',
      title: 'Average of squares',
      tags: ['HARD'],
      forms: ['Q: Average of the squares of the first 5 natural numbers. (Ans: 11)'],
    },
  ]),

  quantTopic('ssc_math_pl', 'Maths · 1. Arithmetic', 'Profit, loss and discount', 35, 'critical', [
    {
      id: 'pl_1',
      title: 'Basic CP, SP, profit and loss',
      tags: ['EASY'],
      forms: [
        'Q: CP ₹800, SP ₹920. Profit percent? (Ans: 15%)',
        'Q: Cost of 20 articles equals the SP of 16. Profit percent? (Ans: 25%)',
      ],
    },
    {
      id: 'pl_2',
      title: 'Marked price and discount',
      tags: ['EASY', 'HARD'],
      forms: ['Q: MP is 25% above CP and a discount of 20% is given. Profit or loss? (Ans: neither)'],
    },
    {
      id: 'pl_3',
      title: 'Successive discounts',
      tags: ['EASY', 'TRAP'],
      forms: ['Q: Equivalent single discount for 20% and 10%. (Ans: 28%)'],
    },
    {
      id: 'pl_4',
      title: 'Same SP, one gain and one loss',
      tags: ['TRAP', 'CONCEPT'],
      forms: ['Q: Two articles sell at ₹1,000 each, one at 20% gain and one at 20% loss. Net result? (Ans: 4% loss)'],
    },
    {
      id: 'pl_5',
      title: 'Dishonest dealer',
      tags: ['HARD', 'TRAP'],
      forms: ['Q: A dealer sells at cost price but uses a 900 g weight for 1 kg. Profit percent? (Ans: 11.11%)'],
    },
    {
      id: 'pl_6',
      title: 'Buy x, sell y',
      tags: ['HARD'],
      forms: ['Q: Buys 12 pens for ₹10 and sells 10 pens for ₹12. Profit percent? (Ans: 44%)'],
    },
    {
      id: 'pl_7',
      title: 'Part stock at gain, rest at loss',
      tags: ['HARD'],
      forms: ['Q: One-third of goods sold at 20% profit, the rest at 5% loss. Overall result? (Ans: 3⅓% profit)'],
    },
    {
      id: 'pl_8',
      title: 'Chain transactions',
      tags: ['EASY'],
      forms: ["Q: A sells to B at 20% profit and B sells to C at 10% profit. C pays ₹1,320. A's cost? (Ans: ₹1,000)"],
    },
    {
      id: 'pl_9',
      title: 'Free-item offers',
      tags: ['TRAP'],
      forms: ['Q: Buy 3, get 1 free. Effective discount? (Ans: 25%)'],
    },
    {
      id: 'pl_10',
      title: 'Percentage on SP versus CP',
      tags: ['TRAP'],
      forms: ['Q: Profit is 20% of the selling price. Profit percent on cost? (Ans: 25%)'],
    },
    {
      id: 'pl_11',
      title: 'Tax added to price',
      tags: ['HARD'],
      forms: ['Q: ₹2,000 plus 18% GST. Final price? (Ans: ₹2,360)'],
    },
  ]),

  quantTopic('ssc_math_sici', 'Maths · 1. Arithmetic', 'Simple and compound interest', 40, 'critical', [
    {
      id: 'si_1',
      title: 'Basic simple interest',
      tags: ['EASY'],
      forms: ['Q: SI on ₹5,000 at 8% for 3 years. (Ans: ₹1,200)'],
    },
    {
      id: 'si_2',
      title: 'Multiplying sums',
      tags: ['EASY', 'CONCEPT'],
      forms: ['Q: A sum doubles in 8 years at simple interest. Rate? (Ans: 12.5%)'],
    },
    {
      id: 'si_3',
      title: 'Different rates by year',
      tags: ['EASY'],
      forms: ['Q: ₹1,000 at 5%, 6% and 7% in successive years (SI). Total interest? (Ans: ₹180)'],
    },
    {
      id: 'si_4',
      title: 'Borrow and lend',
      tags: ['HARD'],
      forms: ['Q: Borrows at 6% and lends at 8%, gaining ₹200 a year. Sum? (Ans: ₹10,000)'],
    },
    {
      id: 'si_5',
      title: 'Split sums',
      tags: ['HARD'],
      forms: ['Q: ₹5,000 is split at 6% and 8%, giving ₹340 interest in a year. Larger part? (Ans: ₹3,000)'],
    },
    {
      id: 'si_6',
      title: 'Instalments',
      tags: ['HARD'],
      forms: ['Q: A loan of ₹2,100 is repaid in 2 equal annual instalments at 10% CI. Each instalment? (Ans: ₹1,210)'],
    },
    {
      id: 'ci_7',
      title: 'Basic compound interest',
      tags: ['EASY'],
      forms: ['Q: CI on ₹10,000 at 10% for 2 years. (Ans: ₹2,100)'],
    },
    {
      id: 'ci_8',
      title: 'Half-yearly and quarterly compounding',
      tags: ['TRAP'],
      forms: ['Q: ₹8,000 at 10% a year, compounded half-yearly for 1 year. Amount? (Ans: ₹8,820)'],
    },
    {
      id: 'ci_9',
      title: 'CI minus SI',
      tags: ['EASY', 'CONCEPT'],
      forms: ['Q: The difference between CI and SI for 2 years at 10% is ₹50. Sum? (Ans: ₹5,000)'],
    },
    {
      id: 'ci_10',
      title: 'Rate or time from CI',
      tags: ['HARD'],
      forms: [
        'Q: A sum becomes 4 times in 2 years at CI. Rate? (Ans: 100%)',
        'Q: A sum doubles in 3 years at CI. In how many years does it become 8 times? (Ans: 9 years)',
      ],
    },
    {
      id: 'ci_11',
      title: 'Fractional time',
      tags: ['TRAP'],
      forms: ['Q: Amount on ₹10,000 at 10% for 2½ years (CI for the whole years, SI for the half). (Ans: ₹12,705)'],
    },
    {
      id: 'ci_12',
      title: 'Depreciation and population',
      tags: ['EASY', 'TRAP'],
      forms: ['Q: A machine worth ₹50,000 depreciates 10% a year. Value after 2 years? (Ans: ₹40,500)'],
    },
    {
      id: 'ci_13',
      title: 'Different rates in successive years',
      tags: ['EASY'],
      forms: ['Q: ₹1,000 at 10% first year and 20% second year (CI). Amount? (Ans: ₹1,320)'],
    },
  ]),

  quantTopic('ssc_math_mix', 'Maths · 1. Arithmetic', 'Mixture and alligation', 30, 'recommended', [
    {
      id: 'mix_1',
      title: 'Alligation of two items',
      tags: ['EASY'],
      forms: ['Q: Rice at ₹30/kg and ₹40/kg is mixed to sell at ₹34/kg. Ratio of cheaper to dearer? (Ans: 3:2)'],
    },
    {
      id: 'mix_2',
      title: 'Concentration mixing',
      tags: ['EASY', 'CONCEPT'],
      forms: ['Q: 20% and 50% acid solutions are mixed to get 30%. Ratio? (Ans: 2:1)'],
    },
    {
      id: 'mix_3',
      title: 'Replacement of liquid',
      tags: ['HARD', 'TRAP'],
      forms: ['Q: A 40 L vessel of milk has 4 L removed and replaced with water, and this is done twice in all. Milk left? (Ans: 32.4 L)'],
    },
    {
      id: 'mix_4',
      title: 'Adding pure or diluting',
      tags: ['EASY'],
      forms: ['Q: How much water must be added to 20 L of 40% spirit to make it 25%? (Ans: 12 L)'],
    },
    {
      id: 'mix_5',
      title: 'Three or more ingredients',
      tags: ['HARD'],
      forms: ['Q: Rice at ₹10, ₹14 and ₹18 is mixed in the ratio 1:1:2. Average price? (Ans: ₹15/kg)'],
    },
    {
      id: 'mix_6',
      title: 'Profit through mixing',
      tags: ['HARD'],
      forms: ['Q: Tea at ₹40/kg and ₹60/kg is mixed 3:2 and sold at ₹60/kg. Profit percent? (Ans: 25%)'],
    },
    {
      id: 'mix_7',
      title: 'Vessel ratio problems',
      tags: ['HARD'],
      forms: ['Q: Vessel A has milk:water 3:1 and vessel B has 1:1. Equal quantities are mixed. Ratio of milk to water? (Ans: 5:3)'],
    },
    {
      id: 'mix_8',
      title: 'Alloys',
      tags: ['EASY'],
      forms: ['Q: How much copper must be added to 12 kg of an alloy with 25% copper to make it 40% copper? (Ans: 3 kg)'],
    },
    {
      id: 'mix_9',
      title: 'Evaporation of solution',
      tags: ['TRAP'],
      forms: ['Q: 40 kg of a 10% sugar solution is evaporated to make it 20%. Water evaporated? (Ans: 20 kg)'],
    },
    {
      id: 'mix_10',
      title: 'Average speed by alligation',
      tags: ['CONCEPT'],
      forms: ['Q: A car runs at 30 km/h and 60 km/h with average 40 km/h. Ratio of times at 30:60? (Ans: 2:1)'],
    },
  ]),

  quantTopic('ssc_math_part', 'Maths · 1. Arithmetic', 'Partnership', 25, 'recommended', [
    {
      id: 'part_1',
      title: 'Profit in ratio of investments',
      tags: ['EASY'],
      forms: ["Q: A puts in ₹6,000 and B ₹4,000; profit is ₹5,000. A's share? (Ans: ₹3,000)"],
    },
    {
      id: 'part_2',
      title: 'Different time periods',
      tags: ['EASY', 'TRAP'],
      forms: ['Q: A invests ₹5,000 for 12 months and B ₹6,000 for 8 months. Profit ratio? (Ans: 5:4)'],
    },
    {
      id: 'part_3',
      title: 'Joining or leaving midway',
      tags: ['HARD'],
      forms: ["Q: A starts with ₹8,000; B joins after 4 months with ₹12,000. Profit at year end is ₹14,400. B's share? (Ans: ₹7,200)"],
    },
    {
      id: 'part_4',
      title: 'Working and sleeping partners',
      tags: ['HARD', 'TRAP'],
      forms: ["Q: A (₹6,000) and B (₹4,000) share a ₹10,000 profit; A gets 10% as manager. A's total? (Ans: ₹6,400)"],
    },
    {
      id: 'part_5',
      title: 'Fraction capitals',
      tags: ['EASY'],
      forms: ["Q: A invests ½, B ⅓, C the rest; profit is ₹6,000. C's share? (Ans: ₹1,000)"],
    },
    {
      id: 'part_6',
      title: 'Loss sharing',
      tags: ['EASY', 'TRAP'],
      forms: ["Q: Loss of ₹2,400 and A:B capital is 3:1. A's share? (Ans: ₹1,800)"],
    },
    {
      id: 'part_7',
      title: 'Salary plus profit',
      tags: ['HARD'],
      forms: ["Q: A (working partner) and B invest 2:1; A gets ₹1,000 a month; yearly profit is ₹30,000. A's total? (Ans: ₹24,000)"],
    },
    {
      id: 'part_8',
      title: 'Find investment from share',
      tags: ['EASY'],
      forms: ["Q: A's share of a ₹12,000 profit is ₹4,800; B invested ₹6,000 for the same time. A's investment? (Ans: ₹4,000)"],
    },
  ]),

  quantTopic('ssc_math_tw', 'Maths · 1. Arithmetic', 'Time and work, pipes and cisterns', 40, 'critical', [
    {
      id: 'tw_1',
      title: 'Basic combined work',
      tags: ['EASY'],
      forms: ['Q: A does a job in 10 days and B in 15 days. Together? (Ans: 6 days)'],
    },
    {
      id: 'tw_2',
      title: 'Efficiency and LCM method',
      tags: ['EASY'],
      forms: ['Q: A and B together take 12 days and A alone takes 20. B alone? (Ans: 30 days)'],
    },
    {
      id: 'tw_3',
      title: 'Alternate-day working',
      tags: ['HARD', 'TRAP'],
      forms: ['Q: A (10 days) and B (15 days) work on alternate days, A first. Total days? (Ans: 12)'],
    },
    {
      id: 'tw_4',
      title: 'Leaving or joining midway',
      tags: ['HARD'],
      forms: ['Q: A (20 days) and B (30 days) work 6 days, then A leaves. How long does B take to finish? (Ans: 15 days)'],
    },
    {
      id: 'tw_5',
      title: 'Man-days formula',
      tags: ['EASY', 'CONCEPT'],
      forms: ['Q: 12 men finish a job in 15 days. Days for 9 men? (Ans: 20)'],
    },
    {
      id: 'tw_6',
      title: 'Equivalent workers',
      tags: ['HARD'],
      forms: ['Q: 2 men equal 3 women; 6 men finish in 12 days. Days for 12 women? (Ans: 9)'],
    },
    {
      id: 'tw_7',
      title: 'Wages',
      tags: ['EASY', 'TRAP'],
      forms: ["Q: A alone takes 10 days and B 15 days, paid ₹1,200 together. A's share? (Ans: ₹720)"],
    },
    {
      id: 'tw_8',
      title: 'Efficiency change',
      tags: ['TRAP', 'CONCEPT'],
      forms: ['Q: Efficiency rises 25%; the job took 40 days before. New time? (Ans: 32 days)'],
    },
    {
      id: 'tw_9',
      title: 'Three workers, pair data',
      tags: ['EASY', 'HARD'],
      forms: ['Q: A+B take 6 days, B+C take 10 days and C+A take 15. All three together? (Ans: 6 days)'],
    },
    {
      id: 'tw_10',
      title: 'Pipes and cisterns basics',
      tags: ['EASY', 'TRAP'],
      forms: ['Q: Pipes fill in 12 h and 20 h; an outlet empties in 30 h. All open: time to fill? (Ans: 10 h)'],
    },
    {
      id: 'tw_11',
      title: 'Pipes with sequence or closing',
      tags: ['HARD'],
      forms: ['Q: Pipes fill a tank in 6 h and 8 h. Both open 2 h, then the first is closed. Time for the second to finish? (Ans: 3 h 20 min)'],
    },
    {
      id: 'tw_12',
      title: 'Leak and capacity',
      tags: ['HARD'],
      forms: ['Q: A tank fills in 6 h; with a leak, 8 h. Time for the leak to empty a full tank? (Ans: 24 h)'],
    },
  ]),

  quantTopic('ssc_math_tsd', 'Maths · 1. Arithmetic', 'Time, speed and distance', 40, 'critical', [
    {
      id: 'tsd_1',
      title: 'Basic and unit conversion',
      tags: ['EASY', 'TRAP'],
      forms: ['Q: Convert 72 km/h to m/s. (Ans: 20)'],
    },
    {
      id: 'tsd_2',
      title: 'Average speed',
      tags: ['TRAP', 'CONCEPT'],
      forms: ['Q: Equal distances at 20 and 30 km/h. Average speed? (Ans: 24 km/h)'],
    },
    {
      id: 'tsd_3',
      title: 'Early or late arrival',
      tags: ['EASY', 'HARD'],
      forms: ['Q: At 5 km/h he is 10 min late; at 6 km/h he is 5 min early. Distance? (Ans: 7.5 km)'],
    },
    {
      id: 'tsd_4',
      title: 'Relative speed',
      tags: ['HARD'],
      forms: ['Q: Two cars 150 km apart move toward each other at 40 and 60 km/h. Time to meet? (Ans: 1.5 h)'],
    },
    {
      id: 'tsd_5',
      title: 'Trains: pole, man, platform',
      tags: ['EASY'],
      forms: ['Q: A 120 m train at 36 km/h crosses a 180 m bridge. Time? (Ans: 30 s)'],
    },
    {
      id: 'tsd_6',
      title: 'Trains crossing each other',
      tags: ['HARD', 'TRAP'],
      forms: [
        'Q: Trains of 100 m and 150 m at 36 and 54 km/h cross in opposite directions. Time? (Ans: 10 s)',
        'Q: Same trains, same direction. Time? (Ans: 50 s)',
        'Q: A 200 m train at 72 km/h passes a man walking at 4 m/s in the same direction. Time? (Ans: 12.5 s)',
      ],
    },
    {
      id: 'tsd_7',
      title: 'Boats and streams',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Downstream speed 15 km/h, upstream 9 km/h. Boat speed and stream speed? (Ans: 12 and 3 km/h)',
        'Q: Boat 8 km/h, stream 4 km/h; 12 km down and back. Total time? (Ans: 4 h)',
      ],
    },
    {
      id: 'tsd_8',
      title: 'Races',
      tags: ['HARD', 'TRAP'],
      forms: ["Q: In a 1 km race A beats B by 50 m or 5 s. A's time? (Ans: 95 s)"],
    },
    {
      id: 'tsd_9',
      title: 'Circular track',
      tags: ['HARD'],
      forms: ['Q: Two runners at 5 and 3 m/s start together on a 400 m track in the same direction. First meeting? (Ans: 200 s)'],
    },
    {
      id: 'tsd_10',
      title: 'Meet then reach',
      tags: ['HARD', 'CONCEPT'],
      forms: ['Q: After meeting, two trains take 9 h and 16 h to reach their destinations. Speed ratio? (Ans: 4:3)'],
    },
    {
      id: 'tsd_11',
      title: 'Missed train and late arrival',
      tags: ['TRAP', 'HARD'],
      forms: ['Q: A man misses a train by 5 min at 4 km/h but would be 5 min early at 5 km/h. Distance? (Ans: 3⅓ km)'],
    },
  ]),

  quantTopic('ssc_math_ages', 'Maths · 1. Arithmetic', 'Ages', 20, 'recommended', [
    {
      id: 'age_1',
      title: 'Direct age problems',
      tags: ['EASY'],
      forms: ["Q: Sum of father's and son's ages is 50; father is 4 times son. Son's age? (Ans: 10)"],
    },
    {
      id: 'age_2',
      title: 'Ratio of ages',
      tags: ['EASY'],
      forms: ['Q: Ages are 4:5; after 6 years 5:6. Present ages? (Ans: 24 and 30)'],
    },
    {
      id: 'age_3',
      title: 'Relationship ages',
      tags: ['EASY', 'TRAP'],
      forms: ["Q: Father is 30 years older than son; in 5 years he will be 3 times son's age. Present ages? (Ans: 40 and 10)"],
    },
    {
      id: 'age_4',
      title: 'Family average ages',
      tags: ['HARD'],
      forms: ['Q: See the family average example under Average above.'],
    },
    {
      id: 'age_5',
      title: 'Fractional relations',
      tags: ['EASY'],
      forms: ["Q: A is ⅓ of B's age; after 6 years A will be ½ of B's. Present ages? (Ans: 6 and 18)"],
    },
    {
      id: 'age_6',
      title: 'Birth year and calendar',
      tags: ['HARD'],
      forms: ['Q: A man was 30 in 2000. In which year will he be 55? (Ans: 2025)'],
      drillTip: 'Rare pattern.',
    },
  ]),
];
