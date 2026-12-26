import { autoAnnotateWithSymbols } from '../dictation/symbolParser'
import type { ExamGrade } from '../engine/types'

export interface SamplePassage {
  id: string
  title: string
  category: string
  recommendedGrade: ExamGrade
  recommendedWpm: number
  text: string
}

const USER_SAMPLE_31 = `Sir, | I rise to support the Bill | which was introduced in this House || by the Honourable Minister yesterday. ||| The measure, | in my opinion, | will help millions of farmers | across the country. |||`

const DIGITAL_GOVERNANCE_142 = `Mr. Speaker, Sir, I rise to express my gratitude to the Honourable Members for participating constructively in the discussion on digital governance and citizen welfare. Over the past five years, public service delivery across twenty five states has undergone a remarkable transformation. Through transparent online portals, more than 50 percent of routine administrative applications are now processed within 48 hours without unnecessary human intervention.

However, we must also recognize that technological progress alone cannot bridge the urban and rural divide unless reliable connectivity reaches every village panchayat. Therefore, the central government has allocated Rs. 2,000 crore in the current financial year to strengthen broadband infrastructure, train local youth, and establish common service centres in remote districts. Our ultimate objective is to ensure that every citizen, irrespective of social or economic background, enjoys equal access to timely justice, education, and employment opportunities.`

const PARLIAMENTARY_BUDGET_357 = `Honourable Chairman, Sir, while presenting the supplementary demands for grants before this august House, I wish to emphasize that fiscal discipline and inclusive growth must always advance together. During the previous financial year, despite global economic uncertainty and rising commodity prices, the Indian economy demonstrated extraordinary resilience. Domestic manufacturing expanded steadily, agricultural exports reached historic levels, and tax compliance improved significantly across both direct and indirect categories.

Sir, several Honourable Members rightly pointed out that small and medium enterprises constitute the true backbone of employment generation in our country. Keeping this in view, the Ministry of Finance has simplified credit guarantee procedures and reduced compliance burdens for emerging entrepreneurs. Under the revised scheme, eligible enterprises can obtain collateral free working capital up to five crore rupees through scheduled commercial banks and regional rural banks. Special incentives have also been announced for women entrepreneurs and self help groups operating in semi urban areas.

At the same time, public investment in railways, highways, ports, and renewable energy remains our highest priority. Every rupee spent on capital infrastructure creates multiplier effects across steel, cement, logistics, and allied industries. Work on twelve new industrial corridors is progressing ahead of schedule, which will lower freight costs and enhance the competitiveness of Indian goods in international markets.

In the social sector, our commitment to affordable healthcare and quality elementary education remains unwavering. Nearly 75 percent of district hospitals have now been upgraded with modern diagnostic laboratories, and thousands of primary schools are adopting bilingual digital classrooms. Clean drinking water through functional household tap connections has already transformed daily life in millions of rural households, substantially reducing waterborne diseases.

Before concluding, I would urge all state governments to work in close cooperation with central agencies so that sanctioned funds are utilized transparently and without administrative delays. Let us remember that budgets are not merely statements of revenue and expenditure; they represent a solemn covenant with the aspirations of our citizens. With collective determination and accountable governance, I am confident that India will achieve sustainable prosperity in the years ahead. I thank you, Sir, and commend these proposals for the unanimous approval of the House.`

const GRADE_D_PARAGRAPHS = [
  `Mr. Speaker, Sir, I beg to move that the Bill further to amend the Public Administration and Accountability Act be taken into consideration by this House. At the outset, let me thank all the Honourable Members who offered thoughtful observations during the preliminary stage of debate. Governance in a vast democracy requires continuous institutional reform so that administrative machinery remains responsive, humane, and efficient at every tier.`,
  `Sir, when the Constitution of India came into force in 1950, the framers envisaged an impartial civil service capable of executing welfare policies without fear or favour. Over the last seven decades, public expectations have evolved rapidly. Citizens today expect prompt redressal of grievances, clear timelines for official approvals, and complete transparency in the utilization of public funds.`,
  `In this context, the proposed legislation introduces three fundamental reforms across central ministries and subordinate departments. First, every public authority shall publish an updated citizen charter specifying maximum turnaround periods for essential certificates, licences, and pension settlements. Second, electronic record keeping and digital signatures will gradually replace cumbersome physical files that frequently delay routine decisions. Third, independent vigilance cells will conduct periodic social audits in collaboration with elected local bodies.`,
  `Several Members expressed concern regarding whether employees posted in remote blocks have received adequate training to handle modern software platforms. I wish to assure the House that capacity building forms the cornerstone of our implementation roadmap. Regional training institutes in 28 states have already conducted hands-on workshops for more than forty thousand clerical and supervisory officials during the past 12 months.`,
  `Furthermore, special attention has been paid to linguistic accessibility. Official portals and grievance forms are being made available in regional languages alongside English and Hindi, enabling ordinary farmers, artisans, and senior citizens to track their applications independently from nearby service centres without relying on middlemen.`,
  `Honourable Members will also appreciate the provisions relating to financial accountability. Under the revised audit mechanism, any department seeking supplementary grants must submit a detailed outcome report explaining physical targets achieved during the preceding quarter. Mere expenditure of budgetary allocations will no longer be treated as a measure of success; measurable improvement in public welfare shall be the decisive yardstick.`,
  `Mr. Speaker, let me turn to the question of rural employment and skill development raised by Members from the eastern and northeastern states. While agriculture continues to sustain nearly half of our workforce, off-farm livelihoods in food processing, handloom, dairy cooperatives, and renewable energy maintenance offer immense potential for rural youth. Accordingly, state skill missions are being linked directly with district industries centres so that certified trainees receive placement assistance or subsidized toolkits immediately upon completing their course.`,
  `Equal emphasis has been placed on strengthening primary healthcare and nutritional security. Community health centres are being equipped with essential medicines, maternal care wards, and telemedicine links connecting village doctors with specialists at medical colleges. Early detection of lifestyle ailments and timely immunization have already yielded encouraging results in aspirational districts across the country.`,
  `In matters of environmental conservation, sustainable development cannot be treated as an afterthought. Every major highway, irrigation canal, and urban housing project must integrate rainwater harvesting, solid waste recycling, and green belt plantation from the planning stage itself. Climate resilience is essential not only for preserving biodiversity but also for protecting the livelihoods of coastal communities and small landholders.`,
  `Sir, parliamentary committees have examined each clause of this Bill in considerable detail, and most of their constructive recommendations have been incorporated in the revised draft. Constructive dialogue between the treasury benches and the opposition strengthens democratic traditions and produces enduring legislation that stands the test of time.`,
  `Before I resume my seat, I appeal to every section of the House to rise above narrow partisan considerations and extend wholehearted support to this measure. Efficient, compassionate, and accountable administration is the shared aspiration of 140 crore Indians. With these words, Sir, I commend the Bill to the House for unanimous passage and thank the Honourable Members once again for their valuable cooperation.`,
]

const GRADE_C_EXTRA_PARAGRAPHS = [
  `Turning now to judicial reforms and access to affordable justice, Honourable Members are well aware that pendency of civil and commercial disputes places an undue burden upon ordinary litigants and small businesses alike. To address this challenge, the government has expanded alternative dispute resolution centres, strengthened Lok Adalats, and supported the computerization of district and subordinate courts across the nation. Video conferencing facilities between correctional institutions and trial courts have significantly reduced procedural adjournments while saving substantial administrative expenditure.`,
  `In the field of higher education and scientific research, our universities must become centres of original inquiry rather than mere examination bodies. Under the National Research Foundation framework, collaborative grants are being awarded to interdisciplinary teams working on clean battery storage, climate resilient seeds, affordable medical devices, and semiconductor design. Industry academia partnerships will ensure that laboratory breakthroughs translate swiftly into domestic manufacturing and skilled employment.`,
  `Equally vital is the modernization of urban public transport and municipal governance. Rapid urbanization over the next two decades will require planned expansion of metro rail networks, electric buses, pedestrian walkways, and scientific sewage treatment plants. Municipal corporations are being encouraged to improve property tax collection and adopt double entry accounting systems so that civic bodies become financially self reliant and creditworthy.`,
  `Finally, India's growing stature in global affairs rests firmly upon domestic strength, social harmony, and democratic stability. Whether in digital public infrastructure, space exploration, or humanitarian disaster relief, our nation has demonstrated that rapid modernization and ancient civilizational values can reinforce each other harmoniously. Let us therefore resolve to uphold the highest standards of integrity, diligence, and public service in every sphere of national endeavour.`,
]

function trimOrPadWordCount(text: string, targetWords: number): string {
  const words = text.trim().split(/\s+/)
  if (words.length >= targetWords) {
    const sliced = words.slice(0, targetWords)
    const last = sliced[sliced.length - 1]
    if (!/[.?!]$/.test(last)) {
      sliced[sliced.length - 1] = last.replace(/[,;:]+$/, '') + '.'
    }
    return sliced.join(' ')
  }
  return text
}

const GRADE_D_800_TEXT = (() => {
  const combined = [...GRADE_D_PARAGRAPHS, ...GRADE_C_EXTRA_PARAGRAPHS].join('\n\n')
  return autoAnnotateWithSymbols(trimOrPadWordCount(combined, 800))
})()

const GRADE_C_1000_TEXT = (() => {
  const combined = [
    ...GRADE_D_PARAGRAPHS,
    ...GRADE_C_EXTRA_PARAGRAPHS,
    DIGITAL_GOVERNANCE_142,
  ].join('\n\n')
  return autoAnnotateWithSymbols(trimOrPadWordCount(combined, 1000))
})()

export const SAMPLE_PASSAGES: SamplePassage[] = [
  {
    id: 'user-sample-31',
    title: 'Sample Drill — House Bill & Farmers (31 words)',
    category: 'Exact Calibration Sample (23.25s @ 80 WPM)',
    recommendedGrade: 'grade-d',
    recommendedWpm: 80,
    text: USER_SAMPLE_31,
  },
  {
    id: 'quick-drill-142',
    title: 'Quick Practice — Digital Governance (142 words)',
    category: 'Short Drill (~1m 46s @ 80 WPM)',
    recommendedGrade: 'grade-d',
    recommendedWpm: 80,
    text: autoAnnotateWithSymbols(DIGITAL_GOVERNANCE_142).replace(
      'Rs. 2,000',
      '{Rs.=rupees} ~2,000~',
    ),
  },
  {
    id: 'parliament-357',
    title: 'Parliamentary Address — Budget & Infrastructure (357 words)',
    category: 'Medium Drill (~4m 28s @ 80 WPM)',
    recommendedGrade: 'grade-d',
    recommendedWpm: 80,
    text: autoAnnotateWithSymbols(PARLIAMENTARY_BUDGET_357),
  },
  {
    id: 'grade-d-800',
    title: 'SSC Grade D Official Length — Public Administration (800 words)',
    category: 'Full Grade D Mock (10:00 @ 80 WPM)',
    recommendedGrade: 'grade-d',
    recommendedWpm: 80,
    text: GRADE_D_800_TEXT,
  },
  {
    id: 'grade-c-1000',
    title: 'SSC Grade C Official Length — Policy, Judiciary & Economy (1,000 words)',
    category: 'Full Grade C Mock (10:00 @ 100 WPM)',
    recommendedGrade: 'grade-c',
    recommendedWpm: 100,
    text: GRADE_C_1000_TEXT,
  },
]
