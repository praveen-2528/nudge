// Curated "what the examiner asks / tests" explanations for all 265 SSC CGL Maths question subtypes.
// Keeps every subtype's example questions (`forms`) intact while adding focused exam-angle guidance.

export const MATHS_EXAMINER_TIPS: Record<string, string> = {
  // 1. Number system (8)
  ns_1: 'Applying 3/9 digit-sum, last-k-digits (2^k, 5^k), and 7/11/13/72/88/99 split-divisor rules to solve missing digits or two-digit unknowns.',
  ns_2: 'Fermat/Euler/cyclicity and negative remainders on large powers, binomial expansion around divisors, plus smallest LCM(divisors) + k numbers.',
  ns_3: 'Mod-4 power cyclicity (especially ending digits 2, 3, 7, 8 and zero-remainder exponents -> 4th power), plus binomial/Euler mod-100 for last two digits.',
  ns_4: 'Prime-factor power counting: total factors (p+1)(q+1), even/odd/perfect-square factors, sum of factors, and reciprocals sum via product relationships.',
  ns_5: 'Floor-division by powers of 5 inside factorials (sum of [N/5^k]) plus counting limiting prime pairs when multiplied terms mix 2s and 5s.',
  ns_6: 'Choosing HCF of (N - r) vs. LCM +/- r; using HCF x LCM = a x b and spotting co-prime pair traps from given ratio and sum.',
  ns_7: 'Closed-form series sums (n^2 for odd, n(n+1)/2), prime/composite edge cases (2 is even prime, 1 neither), and 9|a-b| / 11(a+b) digit-reversal rules.',
  ns_8: 'Base-2/8/16 conversions via positional weights or repeated division without misreading LSB-to-MSB remainder order (occasional Tier 2 pattern).',

  // 2. Simplification (6)
  simp_1: 'Strict precedence across brackets, "of" before division, left-to-right × and ÷, and vinculum (bar) grouping where sign flips trap hurried solvers.',
  simp_2: 'Converting pure and mixed recurring decimals (p repeating, q non-repeating digits -> 9s and 0s in denominator) cleanly to simplest p/q form.',
  simp_3: 'De-nesting √(a ± 2√b) via (x ± y)^2 = (x^2+y^2) ± 2xy and distinguishing iterated powers (a^b)^c from power towers a^(b^c).',
  simp_4: 'Finding nearest bracketing squares/cubes to report minimum addition vs. subtraction, or prime-factor pairing to force a perfect square/cube multiplier.',
  simp_5: 'Controlled rounding to 1-2 significant digits while checking whether rounding up and down in division shifts the magnitude near boundary options.',
  simp_6: 'Telescoping partial-fraction cancellations where terms collapse to (1/d)(first - last); watches whether common difference d between factors is > 1.',

  // 3. Percentage (9)
  pct_1: 'Identifying the exact "of" reference denominator (X as % of Y vs. Y as % of X) cleanly before scaling decimals or fractions.',
  pct_2: 'Applying net % = a + b + ab/100 accurately across multi-step rises/falls (noting +r% then -r% always nets -r^2/100%, never zero).',
  pct_3: 'Rapid switching between Tier 2 anchor fractions (1/6, 1/8, 1/12, 3/16, 1/15) and percentages to avoid long decimal multiplication.',
  pct_4: 'Base-switch trap: converting "+A% more than B" into "-A/(100+A)% less than A" so the shifted denominator is never forgotten.',
  pct_5: 'Compounding annual growth/decay over n years and working backward using (1 +/- r/100)^n when asked for population t years ago.',
  pct_6: 'Separating total voters, cast votes, and valid votes (ignoring invalid/abstain cuts first) before applying the winner-loser % margin.',
  pct_7: 'Inverse price-consumption balancing (P x Q = Expenditure) where fixed budget forces consumption drop = r/(100+r) or adjusted new-spend ratios.',
  pct_8: 'Equating pass-mark gaps across two candidates (% difference = sum of above-pass and below-pass marks) to recover max marks and pass %.',
  pct_9: 'Fruit/solution pulp invariance: solid dry matter weight remains constant during evaporation while only water % changes.',

  // 4. Ratio and proportion (9)
  rat_1: 'Scaling given total or difference by unitary part-value to find individual shares cleanly without mixing absolute amounts with ratios.',
  rat_2: 'Testing exact definitions of duplicate (a^2:b^2), sub-duplicate, triplicate (a^3:b^3), and compound (ac:bd) ratios directly.',
  rat_3: 'Computing mean proportional √(ab), third proportional b^2/a, and fourth proportional bc/a cleanly (without mixing order of terms).',
  rat_4: 'Bridging common terms (A:B, B:C -> A:B:C) and applying Componendo-Dividendo when expressions mirror (x+y)/(x-y).',
  rat_5: 'Equal-difference balancing or cross-multiplication method when fixed constants are added/subtracted to both terms of a ratio.',
  rat_6: 'Converting denomination count ratios to value ratios (especially rupees vs. paise: x1, x0.5, x0.25) before dividing total rupees or total coins.',
  rat_7: 'Solving dual Income-Expenditure = Savings systems via cross-product trick while checking for unequal savings or different ratio bases.',
  rat_8: 'Modeling direct (y = kx) vs. inverse (xy = k) proportionality, including compound and square/square-root variations.',
  rat_9: 'Part-to-whole vs. part-to-part misread trap: checking whether the question asks A/B or A/(A+B) and in which direction.',

  // 5. Average (8)
  avg_1: 'Exploiting symmetry (first + last)/2 in arithmetic progressions, consecutive odd/even sets, and multiples rather than summing all terms.',
  avg_2: 'Tracking total surplus/deficit delta = n x (change in mean) when members enter, leave, or get replaced (without recomputing full sums).',
  avg_3: 'Combining subgroup sizes and means via weighted average or deviation around an assumed mean.',
  avg_4: 'Shifting all existing family members by elapsed years while noticing newborn (age 0) increases headcount n without adding to age sum.',
  avg_5: 'Correcting misread/transposed data entries via net sum adjustment divided by n, watching sign when "actual minus misread" goes negative.',
  avg_6: 'Innings/bowling average jumps using deviation: surplus runs above new average distributed evenly across all prior innings.',
  avg_7: 'Testing harmonic mean 2uv/(u+v) when distances match vs. arithmetic weighting when times match—punishing the naive (u+v)/2 trap.',
  avg_8: 'Applying sum-of-squares n(n+1)(2n+1)/6 and sum-of-cubes formulas divided by n cleanly under time pressure.',

  // 6. Profit, loss and discount (11)
  pl_1: 'Anchoring profit/loss % strictly on CP and equating m x CP = n x SP cleanly via ratio reversal (CP:SP = n:m).',
  pl_2: 'Linking CP, MP, and SP via CP/MP = (100 - d)/(100 + p) and spotting zero net profit when markup and discount balance asymmetrically.',
  pl_3: 'Combining multi-tier discounts via d1 + d2 - d1d2/100 or multiplicative factors rather than naively adding discounts.',
  pl_4: 'Identical SP + same r% profit/loss trap: total result is always r^2/100% loss on combined CP (never break-even).',
  pl_5: 'Weight fraud ratios: computing profit = (true weight - false weight) / false weight x 100%, including combined dishonest markup + under-weighing.',
  pl_6: 'Equalizing article quantity before comparing total CP and total SP (or cross-multiplying rupees vs. items without mixing base).',
  pl_7: 'Weighted profit/loss across partial lots sold at different margins to solve overall gain/loss % or remaining lot target margin.',
  pl_8: 'Chaining sequential markup multipliers cleanly backward or forward without losing precision on fractional percentage steps.',
  pl_9: 'Converting "Buy X, get Y free" into true discount = Y / (X + Y) x 100% rather than Y/X, often stacked with an extra cash discount.',
  pl_10: 'SP-base vs. CP-base trap: converting profit/loss stated as % of SP (e.g. 20% of SP = 1/5 -> 1/4 = 25% of CP) accurately.',
  pl_11: 'Applying GST/VAT strictly on the post-discount Selling Price (never on MP before discount) in sequential billing problems.',

  // 7. Simple and compound interest (13)
  si_1: 'Computing PTR/100 directly and solving missing Principal/Rate/Time while guarding months-vs-years or days-vs-365 conversions.',
  si_2: 'Recognizing that only interest (n - 1) x P multiplies under SI, yielding the exact relation (n - 1) x 100 = R x T.',
  si_3: 'Summing variable annual SI rates linearly on the same principal across multiple time slabs.',
  si_4: 'Computing net interest spread (lending rate - borrowing rate) x P x T = net profit without solving individual interest sums.',
  si_5: 'Using alligation on effective overall interest rate (or equating two equal-interest/equal-amount splits) to divide total principal.',
  si_6: 'Equating present value (or future accumulated debt) across equal SI vs. CI instalments—careful to discount CI instalments via (1 + r/100)^k.',
  ci_7: 'Using effective 2-year/3-year % or successive ratio tables cleanly for CI without manual multi-digit cubing.',
  ci_8: 'Compounding frequency trap: halving annual rate + doubling periods for half-yearly, or quartering rate + quadrupling periods for quarterly.',
  ci_9: 'Applying 2-year CI - SI = P(r/100)^2 and 3-year P(r/100)^2(3 + r/100) shortcuts to extract Principal or Rate quickly.',
  ci_10: 'Exploiting equal-time geometric multipliers in CI: amount scales by fixed factor k every t years (so A triples/doubles every fixed t years).',
  ci_11: 'Hybrid fractional-year rule: compounding full integer years first, then charging proportional SI rate (f x r%) for the fractional tail.',
  ci_12: 'Successive percentage reduction (1 - r/100)^n for depreciation or reverse-time valuation V_0 vs. V_n without confusing past and future direction.',
  ci_13: 'Chaining varying annual CI rates multiplicatively P x (1 + r1/100)(1 + r2/100)... via effective net percentage.',

  // 8. Mixture and alligation (10)
  mix_1: 'Balancing weighted price/cost ratios around mean cost (avoiding SP vs. CP mismatch before applying alligation).',
  mix_2: 'Applying alligation strictly on one chosen component (% acid or % pure milk) across both mixtures and mean target.',
  mix_3: 'Applying remaining fraction (1 - x/V)^n for repeated draw-and-replace, tracking remaining vs. initial pure volume carefully.',
  mix_4: 'Using solute invariance: equating initial pure solute weight before and after adding pure water/solute to solve added volume.',
  mix_5: 'Computing weighted mixture cost across 3+ items or chaining pairwise alligations while keeping ratio denominators aligned.',
  mix_6: 'Separating SP from CP first via SP/(1 + profit%) = mean CP before running alligation (or equating water added free to profit % on CP).',
  mix_7: 'Balancing unequal vessel totals to a common LCM capacity before summing pure component ratios.',
  mix_8: 'Holding non-added metal constant in alloys to match new target percentage instead of setting up messy linear fractions.',
  mix_9: 'Treating evaporated water as zero solute: remaining weight x new% = initial weight x old% while answering "water removed" (delta weight).',
  mix_10: 'Recognizing that alligating two speeds yields the exact TIME ratio (not distance ratio), because speed = distance / time.',

  // 9. Partnership (8)
  part_1: 'Distributing profit directly in capital ratio when investment durations are identical.',
  part_2: 'Weighting profit strictly by Investment x Time, watching unit consistency (months vs. years) before reducing ratios.',
  part_3: 'Piecewise summing Capital x Months across mid-year deposits, withdrawals, or new partner entries.',
  part_4: 'Subtracting working partner management % / allowance from gross profit BEFORE splitting residual profit by capital x time.',
  part_5: 'Computing remainder partner fraction 1 - sum(fractions) and clearing denominators via LCM before dividing total profit.',
  part_6: 'Confirming business losses follow the exact same Capital x Time weighting rules as profit distribution.',
  part_7: 'Separating fixed annual/monthly working-partner salary from Capital x Time profit share and totaling both cleanly.',
  part_8: 'Inverting Profit_A / Profit_B = (Cap_A x T_A) / (Cap_B x T_B) to extract missing initial capital or duration.',

  // 10. Time and work, pipes and cisterns (12)
  tw_1: 'Setting total work to LCM(days) and dividing by sum of individual daily efficiencies.',
  tw_2: 'Extracting hidden single-worker rate via Efficiency(A+B) - Efficiency(A) using integer LCM total work.',
  tw_3: 'Grouping complete 2-day/3-day cycles carefully, then finishing fractional remaining work in exact turn order (avoiding full-cycle rounding trap).',
  tw_4: 'Tracking cumulative work done before exit/join and dividing exact residual units by active team efficiency.',
  tw_5: 'Applying conservation M1 x D1 x H1 / W1 = M2 x D2 x H2 / W2 across varying headcount, hours/day, and work size.',
  tw_6: 'Converting men/women/boys equivalences ("or" vs. "and" framing) into a common efficiency unit before M1D1 = M2D2.',
  tw_7: 'Splitting wages in proportion to ACTUAL WORK DONE by each person (efficiency ratio applies only if everyone worked the exact same days).',
  tw_8: 'Translating % more/less efficiency directly into reciprocal time ratios (Efficiency x Time = Constant Work).',
  tw_9: 'Halving the summed pair rates (A+B) + (B+C) + (C+A) = 2(A+B+C) before extracting individual rates like C = (A+B+C) - (A+B).',
  tw_10: 'Assigning positive efficiency to inlet pipes and negative to outlets—checking sign before concluding fill vs. empty time.',
  tw_11: 'Tracking tank fraction filled/emptied during phased valve openings and closures so partially filled cisterns compute cleanly.',
  tw_12: 'Deriving leak rate from net rate loss (Inlet - Leak = Net), then computing time to empty a full tank (or finding tank capacity from litres/h).',

  // 11. Time, speed and distance (11)
  tsd_1: 'Switching km/h <-> m/s via 5/18 vs. 18/5 accurately without flipping the fraction under pressure.',
  tsd_2: 'Checking whether equal-distance harmonic mean 2uv/(u+v) or total-distance / total-time applies instead of naive (u+v)/2.',
  tsd_3: 'Applying D = (S1 x S2 / |S1 - S2|) x Δt where Δt = late + early (opposite signs add; same-direction early+early subtracts).',
  tsd_4: 'Computing closing/separation time using S1 + S2 (opposite) vs. |S1 - S2| (same direction) after synchronizing staggered start times.',
  tsd_5: 'Adding zero extra length for point objects (pole/man) vs. adding bridge/platform length to train length cleanly in consistent metres & m/s.',
  tsd_6: 'Always adding BOTH train lengths while choosing opposite (S1+S2) vs. same-direction (|S1-S2|) speed—and noting passing a moving man uses ONLY train length.',
  tsd_7: 'Solving B = (D+U)/2 and S = (D-U)/2 cleanly, then summing round-trip times D/(B+S) + D/(B-S) (never averaging downstream & upstream speeds naively).',
  tsd_8: 'Translating head starts in metres or seconds into opponent speed ratio (A finishes 1000 m while B runs 1000 - x m).',
  tsd_9: 'Finding first meeting time via Track / S_rel vs. first meeting AT STARTING POINT via LCM of individual full-lap times.',
  tsd_10: 'Applying post-meeting square-root law: v1 / v2 = √(t2 / t1), watching the inverse t2/t1 index order carefully.',
  tsd_11: 'Computing Δt between early and late arrivals carefully (late + early vs. late - late) alongside S1 x S2 / |S1 - S2|.',

  // 12. Ages (6)
  age_1: 'Setting present/future linear age equations without confusing "k years hence" vs. "k years ago".',
  age_2: 'Holding constant age difference across time by scaling ratios so the part gap matches across past/present/future.',
  age_3: 'Converting relational phrasing ("3 times as old" vs. "3 times older") carefully and anchoring to exact reference year ("present" vs. "after 5 years").',
  age_4: 'Balancing household average age shifts across births, deaths, and marriages by keeping track of changing family headcount and elapsed years.',
  age_5: 'Clearing fractional multiples at two distinct time snapshots cleanly without losing reference person direction.',
  age_6: 'Deriving age at a cutoff calendar year or matching year shifts cleanly from birth/milestone dates (rare Tier 2 pattern).',

  // 13. Algebraic identities and factorisation (7)
  alg_id_1: 'Applying (a ± b)^2, (a ± b)^3, and binomial expansion accurately, guarding middle-term signs and coefficients.',
  alg_id_2: 'Moving smoothly between (x ± y), xy, x^2 + y^2, x^2 - y^2, and x^3 ± y^3 using core identities.',
  alg_id_3: 'Splitting sum/difference of cubes a^3 ± b^3, Sophie Germain a^4 + 4b^4, and grouping factors rapidly.',
  alg_id_4: 'Recognizing a^3 + b^3 + c^3 - 3abc = (a+b+c)(...) = 0 whenever a+b+c = 0 OR a=b=c, and choosing the 1/2[(a-b)^2+...] form when pairwise differences are given.',
  alg_id_5: 'Writing numbers near 10^k (999, 1002, 998x1002) as (10^k ± d) to evaluate squares/cubes without brute multiplication.',
  alg_id_6: 'Completing squares or exploiting the zero-sum theorem: sum of real squares = 0 forces EVERY bracket simultaneously to zero.',
  alg_id_7: 'Rewriting ax^2 + bx + c as a(x ± h)^2 + k to find vertex extremes (max when a < 0, min when a > 0).',

  // 14. Linear equations (7)
  lin_1: 'Translating word constraints (consecutive integers, two-digit 10t+u, coin/ticket counts) into clean single-variable linear equations.',
  lin_2: 'Spotting symmetric systems (ax+by, bx+ay) to add/subtract immediately for x+y and x-y instead of grinding full substitution.',
  lin_3: 'Summing cyclic 3-variable systems ((x+y)+(y+z)+(z+x)) cleanly and checking for redundant equations before solving.',
  lin_4: 'Testing determinant/ratio boundary rules: unique (a1/a2 != b1/b2), no solution (parallel lines = c1/c2 !=), infinite lines (all equal ratios).',
  lin_5: 'Using substitutions u = 1/x, v = 1/y or clearing fraction LCM cleanly without dropping sign on negative terms.',
  lin_6: 'Solving BOTH positive and negative branches |u| = k -> u = ±k, avoiding missing the second root or violating k >= 0.',
  lin_7: 'Enumerating valid positive/non-negative integer solutions of ax + by = c using modular arithmetic and strict > 0 vs >= 0 bounds.',

  // 15. Quadratic equations (8)
  quad_1: 'Factoring middle terms or applying the quadratic formula (-b ± √D)/2a cleanly when roots are irrational.',
  quad_2: 'Evaluating discriminant D = b^2 - 4ac to classify distinct real (D > 0), equal real (D = 0), rational (D = square), or non-real (D < 0).',
  quad_3: 'Building symmetric root expressions (α^2 + β^2, 1/α + 1/β, α^3 + β^3) via α+β = -b/a and αβ = c/a without solving roots.',
  quad_4: 'Setting discriminant or Vieta conditions for equal, reciprocal (ac -> αβ=1 -> c=a), opposite-sign (b=0), or sign-constrained parameters (keeping ± roots intact).',
  quad_5: 'Transforming biquadratic, exponential (a^2x - k a^x + c), or reciprocal equations into quadratics and checking extraneous roots.',
  quad_6: 'Solving geometry/speed/consecutive-number quadratics rapidly via factor pairs rather than blind formula expansion.',
  quad_7: 'Computing extremum c - b^2/4a at x = -b/2a directly, checking whether parabola opens up (min) or down (max).',
  quad_8: 'Subtracting scaled quadratics or substituting factor root candidates to isolate common roots (or both-roots-common coefficient ratios).',

  // 16. Surds and indices in equations (5)
  surd_1: 'Equating exponents cleanly after rewriting bases to a common prime base (or zero/one exponent special cases).',
  surd_2: 'Factoring out lowest power 2^x or substituting u = a^x before solving summed exponential terms.',
  surd_3: 'Extraneous-root check trap: squaring √A = B introduces invalid negative-RHS roots that MUST be verified against B >= 0.',
  surd_4: 'Using conjugate multiplication (a - √b) when a^2 - b = 1 makes 1/x immediate, then chaining to x^2 + 1/x^2.',
  surd_5: 'Raising fractional powers to LCM index (e.g. 6th or 12th power) or squaring positive sums to compare radical magnitudes cleanly.',

  // 17. Inequalities and maxima or minima (5)
  ineq_1: 'Flipping the inequality sign strictly when multiplying/dividing by negative numbers and using sign-chart intervals on quadratics.',
  ineq_2: 'Counting integers cleanly across open (<) vs. closed (<=) bounds: count on [a, b] is b - a + 1 while (a, b) is b - a - 1.',
  ineq_3: 'Minimizing sums (or maximizing products) of positive quantities via AM >= GM, verifying equality condition x = y actually holds.',
  ineq_4: 'Exploiting non-negative squares (x - h)^2 >= 0 and bounded trig ranges (-1 <= sin θ <= 1) to pinpoint global extremes.',
  ineq_5: 'Splitting |x - a| < k into -k < x - a < k vs. |x - a| > k into two outer rays (avoiding merging disjunction into a single interval).',

  // 18. Remainder and factor theorem (6)
  rem_1: 'Evaluating polynomial p(a) directly to obtain remainder on (x - a) instead of performing long polynomial division.',
  rem_2: 'Setting p(a) = 0 cleanly when (x - a) is a factor, solving missing coefficients without sign errors on x = a vs x = -a.',
  rem_3: 'Solving linear divisor ax + b = 0 -> x = -b/a carefully rather than plugging in -b without dividing by leading coefficient a.',
  rem_4: 'Replacing higher powers via x^2 = k substitution (e.g. x^2 = 1 for x^2 - 1) to reduce degree in two lines.',
  rem_5: 'Setting linear remainder ax + b against both divisor roots r1, r2 to solve a and b simultaneously for quadratic divisor (x-r1)(x-r2).',
  rem_6: 'Applying a^n - b^n divisibility by (a-b) [all n], and (a+b) [even n only], plus a^n + b^n divisibility by (a+b) [odd n only].',

  // 19. x + 1/x and cube identities (6)
  rec_1: 'Stepping rapidly from x + 1/x = k to x^2 + 1/x^2 = k^2 - 2 and x^3 + 1/x^3 = k^3 - 3k (with k^2+2 and k^3+3k for minus forms).',
  rec_2: 'Bridging between (x + 1/x) and (x - 1/x) via (x+1/x)^2 - (x-1/x)^2 = 4, remembering ± signs unless x > 0 is constrained.',
  rec_3: 'Extracting (x ± 1/x) from x^2 + 1/x^2 by adding/subtracting 2 before taking square root (checking positive vs. negative root traps).',
  rec_4: 'Dividing quadratic ax^2 + bx + a = 0 through by x to reveal x + 1/x = -b/a (plus k-shifted forms like x - a + 1/(x - a)).',
  rec_5: 'Recognizing conjugate pairs when a^2 - b = 1 gives 1/x immediately, turning ugly radical fractions into integer x ± 1/x.',
  rec_6: 'Building x^5 + 1/x^5 = (x^2+1/x^2)(x^3+1/x^3) - (x+1/x), x^6 + 1/x^6, and x^7 + 1/x^7 safely without dropping subtraction terms.',

  // 20. Ratio-based and a + b + c = 0 type (5)
  arat_1: 'Substituting uniform ratio k directly across homogeneous numerators/denominators without solving individual variable magnitudes.',
  arat_2: 'Recognizing symmetric (a+b)/(a-b) structures to flip Componendo-Dividendo cleanly in one step.',
  arat_3: 'Validating degree homogeneity before substituting ratio values directly into algebraic fractions.',
  arat_4: 'Exploiting a + b + c = 0 -> a^3 + b^3 + c^3 = 3abc and b + c = -a transformations to collapse multi-fraction expressions.',
  arat_5: 'Using (a+b+c)^2 = sum a^2 + 2 sum ab and Newton identities to recover symmetric power sums without finding roots.',

  // 21. Lines and angles (4)
  line_1: 'Setting up complementary (90°), supplementary (180°), and vertically opposite angle equations cleanly from degree/ratio clues.',
  line_2: 'Spotting corresponding, alternate interior, and co-interior (180°) angles cleanly across Z-bends by drawing auxiliary parallel lines.',
  line_3: 'Enforcing straight-line (180°) and full-point (360°) total degree sums before reading off specific sub-angles (not just x).',
  line_4: 'Applying standard geometric invariants such as internal co-interior angle bisectors always intersecting at 90°.',

  // 22. Triangles (12)
  tri_1: 'Applying exterior angle = sum of two remote interior angles and ratio splits cleanly to find target angles.',
  tri_2: 'Distinguishing all four centres: Incentre (90 + A/2), Excentre (90 - A/2), Circumcentre (2A), Orthocentre (180 - A), avoiding swaps.',
  tri_3: 'Using centroid 2:1 vertex-to-side split, Apollonius median theorem, and 6 equal-area triangles formed by all 3 medians.',
  tri_4: 'Knowing r = Area/s and R = abc/(4 Area); plus right-triangle shortcuts r = (a+b-c)/2 and R = c/2, and equilateral r = a/(2√3), R = a/√3.',
  tri_5: 'Deploying Pythagorean triples (3-4-5, 5-12-13, 8-15-17, 7-24-25) and right-triangle altitude p = ab/c and p^2 = BD x DC.',
  tri_6: 'Applying Thales BPT (DE || BC) and similarity ratios: corresponding lengths scale as k, while AREAS scale strictly as k^2 (classic trap).',
  tri_7: 'Rejecting SSA/AAA false congruence rules cleanly and verifying ordered vertex correspondence across congruent pairs.',
  tri_8: 'Using internal/external angle-bisector side ratio AB/AC = BD/DC and midpoint theorem DE = 1/2 BC.',
  tri_9: 'Testing strict triangle bounds |a - b| < c < a + b and classifying acute/right/obtuse via c^2 <, =, > a^2 + b^2.',
  tri_10: 'Choosing fastest area formula among 1/2 bh, Heron √(s(s-a)(s-b)(s-c)), 1/2 ab sin C, or √3/4 a^2.',
  tri_11: 'Recognizing algebraic triangle identities: a^2 + b^2 + c^2 = ab + bc + ca forces equilateral (a = b = c), plus isosceles/right triggers.',
  tri_12: 'Using s - a formula for tangent segment from vertex A to incircle (AE = AF = s - a) directly without drawing full circles.',

  // 23. Quadrilaterals and polygons (9)
  qpoly_1: 'Using exterior angle = 360/n (never interior first!), sum of interior = (n-2)180°, and diagonals = n(n-3)/2.',
  qpoly_2: 'Applying supplementary adjacent angles (180°), equal opposite sides/angles, and bisecting diagonals in parallelograms.',
  qpoly_3: 'Using 90° bisecting diagonals in rhombus: half-diagonals + side form a right triangle, and Area = 1/2 d1 d2 = side x height.',
  qpoly_4: 'Distinguishing perpendicular equal diagonals (square, Area = d^2/2) vs. unequal-angle diagonals (rectangle) and ratio/diagonal links.',
  qpoly_5: 'Using 1/2 (a + b) h, median length = (a + b)/2, and segment between diagonal midpoints = |a - b|/2 in trapeziums.',
  qpoly_6: 'Applying opposite angles sum to 180°, exterior = interior opposite angle, and Ptolemy theorem AC·BD = AB·CD + BC·AD.',
  qpoly_7: 'Applying tangential quad sum rule AB + CD = BC + DA whenever a circle is inscribed touching all four sides.',
  qpoly_8: 'Knowing Varignon shapes from connecting midpoints: general -> parallelogram, rectangle -> rhombus, rhombus -> rectangle, square -> square.',
  qpoly_9: 'Decomposing regular hexagons inscribed/circumscribed in circles into 6 equilateral triangles of side = circumradius R.',

  // 24. Circles (11)
  cir_1: 'Dropping perpendicular from centre to bisect chords and using equal-chord equidistant/Pythagoras right triangles.',
  cir_2: 'Checking central angle = 2 x inscribed angle, same-segment equality, and Thales 90° angle in a semicircle.',
  cir_3: 'Applying radius perpendicular to tangent (90° right triangle) and equal tangent lengths from an external point.',
  cir_4: 'Identifying exact opposite alternate segment equal to tangent-chord angle without picking the adjacent interior angle.',
  cir_5: 'Applying chord-chord PA x PB = PC x PD cleanly vs. external secant PT^2 = PA x PB (watching PA vs AB length traps!).',
  cir_6: 'Computing direct √(d^2 - (r1 - r2)^2) vs. transverse √(d^2 - (r1 + r2)^2) tangent lengths and counting tangent count by centre separation.',
  cir_7: 'Distinguishing external touch distance (r1 + r2) from internal touch distance (|r1 - r2|) when radius/gap questions omit diagrams.',
  cir_8: 'Combining cyclic opposite-angle sum (180°) with chord/diameter 90° and tangent rules inside multi-line circle figures.',
  cir_9: 'Matching θ/360 fraction across arc length (2πr), sector area (πr^2), and Area = 1/2 l r without mixing diameter and radius.',
  cir_10: 'Inscribed square diagonal = 2R -> side R√2; equilateral R = a/√3; circle in square diameter = side.',
  cir_11: 'Using line of centres perpendicular bisector of common chord: two Pythagoras drops + special equal-radii R√3 chord length.',

  // 25. Coordinate geometry (basic) (7)
  coord_1: 'Applying √((x2-x1)^2 + (y2-y1)^2) and midpoint ((x1+x2)/2, (y1+y2)/2) safely with negative coordinates.',
  coord_2: 'Internal vs. external section sign ((mx2 ± nx1)/(m ± n)) and preserving m:n cross-weight order strictly.',
  coord_3: 'Finding slope m = (y2-y1)/(x2-x1), checking parallel (m1=m2) vs perpendicular (m1 m2 = -1), and line intercept forms.',
  coord_4: 'Applying shoelace / determinant triangle area = 1/2 |x1(y2-y3) + ...| (= 0 for collinearity) keeping absolute value positive.',
  coord_5: 'Averaging x and y coordinates ((x1+x2+x3)/3, (y1+y2+y3)/3) forward or backward to find the missing vertex.',
  coord_6: 'Tracking sign flips under reflections across x-axis (x, -y), y-axis (-x, y), origin (-x, -y), and line y = x (y, x).',
  coord_7: 'Finding x- and y-axis intercepts quickly to compute axis-triangle area 1/2 |a·b| and solving two-line intersections.',

  // 26. Mensuration — 2D figures (11)
  m2d_1: 'Choosing right-triangle triples, equilateral √3/4 a^2, isosceles, or Heron formula cleanly for fastest area computation.',
  m2d_2: 'Combining side changes with 2D net % and extracting area vs. perimeter/diagonal links (including Pythagorean diagonal l^2+b^2=d^2).',
  m2d_3: 'Keeping perpendicular height paired with its true base (never slant side!), and remembering rhombus 1/2 d1 d2 vs trapezium 1/2(a+b)h.',
  m2d_4: 'Deploying 7-radius anchor multiples (r=7 -> C=44, A=154; scale k -> C scales k, A scales k^2) for instant mental math.',
  m2d_5: 'Equating Distance = Revolutions x 2πr while keeping diameter-vs-radius and cm/m unit conversions trap-free.',
  m2d_6: 'Computing circular sector area/arc (clock hands -> 6°/min) and segment area = Sector - Triangle cleanly.',
  m2d_7: 'Distinguishing OUTSIDE path (+2w on both length & breadth) vs. INSIDE path (-2w) and crossroads (w(l+b-w)), plus unit-cost fencing/tiling.',
  m2d_8: 'Decomposing overlapping/lune/petal regions via symmetry or subtracting base polygons from circular arcs.',
  m2d_9: 'Computing regular hexagon area = 6 x √3/4 a^2 and apothem/circumradius links cleanly.',
  m2d_10: 'Exploiting scale similarity: perimeter scales linearly (k) while ANY 2D area scales by k^2.',
  m2d_11: 'Pinpointing largest inscribed shape geometry: square diagonal = circle diameter, triangle side/radius ratios, circle in square d=a.',

  // 27. Mensuration — 3D solids (13)
  m3d_1: 'Applying diagonal √(l^2+b^2+h^2), corner-cut open boxes, and painted-cube cutting counts (0/1/2/3 painted faces from (n-2) formulas).',
  m3d_2: 'Separating CSA (2πrh) vs. TSA (2πr(h+r)), hollow pipe cross-sections, and pipe-flow volume rate = Area x Speed x Time (1 m^3 = 1000 L).',
  m3d_3: 'Relating l^2 = r^2 + h^2, rolling sector arc = cone circumference (θ/360·R = r), and separating CSA (πrl) from TSA (πr(l+r)).',
  m3d_4: 'Guarding TSA of SOLID hemisphere = 3πr^2 vs. hollow bowl = 2πr^2 while keeping sphere 4πr^2 and 4/3 πr^3 accurate.',
  m3d_5: 'Using frustum volume/slant formulas cleanly alongside similar-cone apex-cut ratios (volume scales with h^3).',
  m3d_6: 'Adding volumes linearly while taking ONLY EXPOSED outer areas for TSA of stacked toys, capsules, and tents (no hidden base!).',
  m3d_7: 'Equating total material VOLUME invariant under melting/recasting into N smaller spheres, wires (long cylinders), or cones (avoiding SA traps).',
  m3d_8: 'Multiplying dimension factors correctly (e.g. cylinder V ~ r^2 h, sphere V ~ r^3) — missing the squared radius in cylinder volume is the classic trap.',
  m3d_9: 'Remembering Prism V = Base Area x h (TSA = Perimeter x h + 2 Base) vs. Pyramid V = 1/3 Base Area x h (LSA = 1/2 P x slant height).',
  m3d_10: 'Equating submerged object volume directly to displaced fluid prism/cylinder rise (Base Area x Δh).',
  m3d_11: 'Counting exact surfaces to paint/wrap (omitting open lids or bottoms in boxes, pools, and tents) before multiplying unit cost.',
  m3d_12: 'Applying 3D similarity strictly: linear k -> Surface Area scales k^2 -> Volume scales k^3.',
  m3d_13: 'Matching 3D extrema geometry: sphere in cube (diameter = side), cube in sphere (sphere diameter = cube space diagonal a√3).',

  // 28. Trigonometry — ratios, identities and values (12)
  trig_1: 'Substituting exact 0°, 30°, 45°, 60°, 90° trig table values cleanly without sign/reciprocal mix-ups.',
  trig_2: 'Reading Opposite/Hypotenuse vs. Adjacent/Hypotenuse correctly with respect to the SPECIFIED acute angle (not always base angle).',
  trig_3: 'Completing the 3rd side from Pythagorean triples (3-4-5, 5-12-13, a^2-b^2, 2ab, a^2+b^2) to evaluate any combined ratio instantly.',
  trig_4: 'Exploiting sin^2+cos^2=1, sec^2-tan^2=1 (so sec-tan = 1/(sec+tan)), and cosec^2-cot^2=1 directly.',
  trig_5: 'Squaring sin θ ± cos θ = k to extract sin θ cos θ, or using a sin+b cos=c -> b sin-a cos=±√(a^2+b^2-c^2).',
  trig_6: 'Spotting identity equilibrium: tan θ + cot θ = 2 forces tan θ = 1 (θ = 45°), and same for sin+cosec=2 or cos+sec=2.',
  trig_7: 'Pairing complementary angles (A+B = 90°): sin^2 A + sin^2 B = 1 and tan A·tan B = 1, counting pairs and standalone 45° center term cleanly.',
  trig_8: 'Applying ±√(a^2+b^2) for a sin+b cos extremes, a·sin^2+b·cosec^2 AM-GM (careful whether min a >= b or 2√ab!), and min/max of sin^2+cos^4.',
  trig_9: 'Selecting quick angle-value testing (e.g. θ = 45° or 30° when options are independent of θ, avoiding division by 0) or direct conjugate algebra.',
  trig_10: 'Applying sin 2θ = 2 sinθ cosθ, cos 2θ = 1 - 2sin^2θ = 2cos^2θ - 1, and half-angle identities rapidly.',
  trig_11: 'Converting π rad = 180° accurately without flipping 180/π vs. π/180 (occasional Tier 2 question on circular arc / radian measure).',
  trig_12: 'Applying sine rule a/sinA = b/sinB = 2R, cosine rule, and area = 1/2 ab sin C inside geometry figures.',

  // 29. Heights and distances (7)
  hd_1: 'Deploying 30-60-90 (1 : √3 : 2) and 45-45-90 (1 : 1 : √2) tangent ratios directly instead of writing slow trig equations.',
  hd_2: 'Using the classic d = h(cot α - cot β) template when approaching an object between two elevation angles (e.g. 30° -> 60° shifts 2h/√3).',
  hd_3: 'Solving two-pole / unequal-height / between-towers triangles by dropping horizontal parallels to form clean right triangles.',
  hd_4: 'Finding flagpole/pedestal segment height h(tan β - tan α) from shared horizontal base distance.',
  hd_5: 'Translating angles of depression cleanly via horizontal alternate interior angles at cliff top vs. boat/ship positions (including speed = Δd/t).',
  hd_6: 'Solving sun-elevation angle changes from changing shadow lengths via simple opposite/adjacent ratios.',
  hd_7: 'Eye-level & geometry offset trap: remembering to add observer height (e.g. +1.5 m) to calculated triangle altitude for full tower height.',

  // 30. Mean, median, mode and spread (7)
  stat_1: 'Sorting unsorted lists BEFORE taking middle value (or midpoint of middle two for even n) for Median, and finding peak frequency for Mode.',
  stat_2: 'Computing Σ(f·x)/Σf (and grouped class-midpoint weighted means) accurately without dividing by number of rows instead of Σf.',
  stat_3: 'Applying empirical formula Mode = 3 Median - 2 Mean cleanly forward or backward in Tier 2 Statistics.',
  stat_4: 'Testing linear-scaling invariance: Mean/Median/Mode shift by +b and x a, while Range/Mean-Deviation/SD ignore +b and scale ONLY by |a| (Variance by a^2).',
  stat_5: 'Combining subgroup means via weighted average (n1 x1 + n2 x2)/(n1 + n2) without arithmetic shortcuts breaking on unequal sizes.',
  stat_6: 'Computing variance σ^2 = Σ(x - mean)^2/n (or Σx^2/n - mean^2) and SD = √variance, plus Coefficient of Variation = (SD/Mean)x100 (Tier 2 syllabus regular).',
  stat_7: 'Locating median class via first cumulative frequency >= N/2 and interpolating L + ((N/2 - cf)/f) x h cleanly.',

  // 31. Data interpretation (8)
  di_1: 'Cross-reading row/column intersections accurately and aggregating multi-year sums or totals without column slip.',
  di_2: 'Distinguishing steepest YOY PERCENTAGE jump ((new-old)/old) from largest absolute bar height gap.',
  di_3: 'Reading scaled dual-line axes carefully (checking units like "in hundreds/thousands" and base year markers before subtracting).',
  di_4: 'Converting cleanly between 360° pie sectors and 100% shares (1% = 3.6°, 18° = 5%), never mixing % value with degree value.',
  di_5: 'Synchronizing cross-chart values: converting pie % of a table-derived total cleanly when bases vary per row/year.',
  di_6: 'Calculating multi-year % growth, ratio simplification, and averages quickly using approximation where options are well separated.',
  di_7: 'Translating paragraph/Venn caselets into a clean 2x2 table or percentage tree and inferring "?" blanks in incomplete tables.',
  di_8: 'Distinguishing frequency density = Frequency / Class Width when histogram bars have UNEQUAL class intervals (classic Tier 2 trap).',

  // 32. Probability (4)
  prob_1: 'Counting favourable/total outcomes accurately: coin 2^n flips, two-dice sum symmetries (7 max = 6/36), and standard 52-card suit/face counts.',
  prob_2: 'Checking WITH vs. WITHOUT replacement carefully so second/third draws decrement remaining ball counts in numerator & denominator.',
  prob_3: 'Using complement 1 - P(none) for "at least one" events instead of enumerating overlapping favourable branches.',
  prob_4: 'Applying inclusion-exclusion P(A or B) = P(A)+P(B)-P(A∩B), noting independent P(A)P(B) vs mutually exclusive (P(A∩B) = 0).',
};
