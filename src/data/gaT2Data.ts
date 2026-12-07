import { FocusTopic } from '../types';
import { makeCurriculumTopic, SubtypeSpec } from './syllabusHelpers';

function gaTopic(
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
      sourceReason || `SSC CGL General Awareness · 25 Qs in 20 min (~48s/question)`,
    estimatedMinutes,
    priority,
    stages: ['tier_2', 'tier_1'],
    specs,
  });
}

export const GA_T2_TOPICS: FocusTopic[] = [
  // 1. HISTORY (4 topic cards)
  gaTopic('ssc_ga_hist_anc', 'GA · 1. History', 'Ancient India', 25, 'critical', [
    {
      id: 'ga_anc_1',
      title: 'Indus Valley sites',
      tags: ['EASY'],
      forms: [
        'Q: Which site has the Great Bath? (Ans: Mohenjo-daro)',
        'Q: Which Gujarat site had a dockyard? (Ans: Lothal)',
      ],
    },
    {
      id: 'ga_anc_2',
      title: 'Vedic literature and period',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Which Veda is a collection of melodies? (Ans: Samaveda)',
        'Q: The Battle of Ten Kings was fought on which river? (Ans: Parushni, the Ravi)',
      ],
    },
    {
      id: 'ga_anc_3',
      title: 'Buddhism and Jainism',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Where did the Buddha give his first sermon? (Ans: Sarnath)',
        'Q: Where was the First Buddhist Council held? (Ans: Rajgir)',
      ],
    },
    {
      id: 'ga_anc_4',
      title: 'Mauryan and Gupta empires',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Who wrote the Arthashastra? (Ans: Kautilya)',
        'Q: Which Ashokan edict describes the Kalinga war? (Ans: Rock Edict XIII)',
        'Q: Who wrote Mudrarakshasa? (Ans: Vishakhadatta)',
        'Q: Which Chinese pilgrim visited under Chandragupta II? (Ans: Fa-Hien)',
      ],
    },
    {
      id: 'ga_anc_5',
      title: 'Inscriptions and rulers',
      tags: ['HARD', 'TRAP'],
      forms: ['Q: The Junagadh (Girnar) rock inscription records the achievements of which ruler? (Ans: Rudradaman I)'],
    },
    {
      id: 'ga_anc_6',
      title: 'Post-Gupta and southern dynasties',
      tags: ['HARD'],
      forms: ['Q: Who built the Kailasa temple at Ellora? (Ans: Rashtrakuta king Krishna I)'],
    },
  ]),

  gaTopic('ssc_ga_hist_med', 'GA · 1. History', 'Medieval India', 25, 'critical', [
    {
      id: 'ga_med_1',
      title: 'Delhi Sultanate',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Who founded the Slave dynasty? (Ans: Qutb-ud-din Aibak)',
        'Q: Who introduced token currency? (Ans: Muhammad bin Tughluq)',
      ],
    },
    {
      id: 'ga_med_2',
      title: 'Mughal Empire',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: In which year was the First Battle of Panipat fought? (Ans: 1526)',
        'Q: Who wrote the Badshahnama? (Ans: Abdul Hamid Lahori)',
        'Q: Who wrote the Ain-i-Akbari? (Ans: Abul Fazl)',
      ],
    },
    {
      id: 'ga_med_3',
      title: 'Battles and treaties',
      tags: ['HARD', 'TRAP'],
      forms: [
        'Q: The Battle of Chanderi (1528) was fought between Babur and whom? (Ans: Medini Rai)',
        'Q: The Treaty of Purandar (1665) was between Shivaji and whom? (Ans: Jai Singh I)',
      ],
    },
    {
      id: 'ga_med_4',
      title: 'Regional kingdoms',
      tags: ['HARD'],
      forms: ['Q: Who founded the Vijayanagara empire? (Ans: Harihara and Bukka)'],
    },
    {
      id: 'ga_med_5',
      title: 'Bhakti and Sufi movements',
      tags: ['EASY'],
      forms: ['Q: Who founded Sikhism? (Ans: Guru Nanak)'],
    },
  ]),

  gaTopic('ssc_ga_hist_mod', 'GA · 1. History', 'Modern India', 30, 'critical', [
    {
      id: 'ga_mod_1',
      title: 'European arrival and British conquest',
      tags: ['EASY'],
      forms: [
        'Q: In which year was the Battle of Plassey fought? (Ans: 1757)',
        'Q: In which year was the Battle of Buxar fought? (Ans: 1764)',
      ],
    },
    {
      id: 'ga_mod_2',
      title: 'Revolt of 1857',
      tags: ['EASY', 'HARD'],
      forms: ['Q: Who led the revolt at Kanpur? (Ans: Nana Sahib)'],
    },
    {
      id: 'ga_mod_3',
      title: 'Social reform',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Who founded the Brahmo Samaj, and when? (Ans: Raja Ram Mohan Roy, 1828)',
        'Q: Where and when was the Prarthana Sabha founded? (Ans: Bombay, 1867)',
        'Q: Who founded the Arya Samaj? (Ans: Dayananda Saraswati, 1875)',
      ],
    },
    {
      id: 'ga_mod_4',
      title: 'Freedom movement',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Who presided over the first session of the INC (1885)? (Ans: W.C. Bonnerjee)',
        'Q: In which year was Bengal partitioned? (Ans: 1905)',
        'Q: In which year did the Quit India Movement begin? (Ans: 1942)',
      ],
    },
    {
      id: 'ga_mod_5',
      title: 'Governors-General and Viceroys',
      tags: ['HARD', 'TRAP'],
      forms: [
        'Q: Who introduced the Doctrine of Lapse? (Ans: Lord Dalhousie)',
        'Q: Who introduced the Permanent Settlement? (Ans: Cornwallis, 1793)',
        'Q: The Ilbert Bill controversy occurred under which Viceroy? (Ans: Lord Ripon)',
      ],
    },
    {
      id: 'ga_mod_6',
      title: 'Constitutional developments',
      tags: ['HARD', 'CONCEPT'],
      forms: [
        'Q: The Morley-Minto reforms are known by what name? (Ans: Indian Councils Act, 1909)',
        'Q: Which 1940 proposal offered a post-war constituent body? (Ans: August Offer)',
      ],
    },
    {
      id: 'ga_mod_7',
      title: 'Post-independence',
      tags: ['EASY', 'HARD'],
      forms: ['Q: Which 1948 operation integrated Hyderabad? (Ans: Operation Polo)'],
    },
  ]),

  gaTopic('ssc_ga_hist_art', 'GA · 1. History', 'Art and culture', 20, 'recommended', [
    {
      id: 'ga_art_1',
      title: 'Classical dances and states',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Kuchipudi belongs to which state? (Ans: Andhra Pradesh)',
        'Q: Sattriya belongs to which state? (Ans: Assam)',
      ],
    },
    {
      id: 'ga_art_2',
      title: 'Festivals and fairs',
      tags: ['EASY'],
      forms: ['Q: Lathmar Holi is celebrated mainly in which state? (Ans: Uttar Pradesh)'],
    },
    {
      id: 'ga_art_3',
      title: 'Temples and monuments',
      tags: ['EASY', 'HARD'],
      forms: ['Q: Where is the Konark Sun Temple? (Ans: Odisha)'],
    },
    {
      id: 'ga_art_4',
      title: 'Music and instruments',
      tags: ['EASY'],
      forms: ['Q: Which instrument is associated with Ravi Shankar? (Ans: Sitar)'],
    },
    {
      id: 'ga_art_5',
      title: 'Folk art',
      tags: ['HARD'],
      forms: ['Q: Which folk dance belongs to Madhya Pradesh: Jawara, Laho or Matki? (Ans: Jawara)'],
    },
  ]),

  // 2. POLITY
  gaTopic('ssc_ga_polity', 'GA · 2. Polity', 'Polity & Constitution', 30, 'critical', [
    {
      id: 'ga_pol_1',
      title: 'Preamble and features',
      tags: ['EASY', 'CONCEPT'],
      forms: [
        'Q: Which words did the 42nd Amendment add to the Preamble? (Ans: Socialist, Secular, Integrity)',
        'Q: From which country were Directive Principles borrowed? (Ans: Ireland)',
      ],
    },
    {
      id: 'ga_pol_2',
      title: 'Fundamental rights',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Which article guarantees the right to constitutional remedies? (Ans: Article 32)',
        'Q: Which article abolishes untouchability? (Ans: Article 17)',
        'Q: Which fundamental right is available only to citizens? (Ans: Freedom of speech under Article 19)',
      ],
    },
    {
      id: 'ga_pol_3',
      title: 'Writs',
      tags: ['CONCEPT'],
      forms: [
        'Q: Which article gives High Courts writ jurisdiction similar to Article 32? (Ans: Article 226)',
        'Q: Which writ means "you may have the body"? (Ans: habeas corpus)',
      ],
    },
    {
      id: 'ga_pol_4',
      title: 'Directive principles and duties',
      tags: ['EASY', 'CONCEPT'],
      forms: [
        'Q: Which article deals with the Uniform Civil Code? (Ans: Article 44)',
        'Q: From which country were Fundamental Duties borrowed? (Ans: USSR)',
      ],
    },
    {
      id: 'ga_pol_5',
      title: 'President and Vice-President',
      tags: ['EASY', 'TRAP'],
      forms: [
        "Q: Which is not a condition for the President's office: Indian citizen, 35 years, qualified for Lok Sabha, member of Parliament? (Ans: member of Parliament)",
        "Q: Who was India's second Vice-President? (Ans: Zakir Husain)",
      ],
    },
    {
      id: 'ga_pol_6',
      title: 'Parliament',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Which article defines a Money Bill? (Ans: Article 110)',
        'Q: Which article deals with the Annual Financial Statement (Budget)? (Ans: Article 112)',
        'Q: Who presides over a joint sitting of Parliament? (Ans: the Speaker)',
        'Q: What is the quorum of a House? (Ans: one-tenth of members)',
      ],
    },
    {
      id: 'ga_pol_7',
      title: 'Judiciary',
      tags: ['EASY', 'HARD'],
      forms: ['Q: Retirement age of Supreme Court and High Court judges? (Ans: 65 and 62)'],
    },
    {
      id: 'ga_pol_8',
      title: 'State government',
      tags: ['EASY', 'HARD'],
      forms: [
        "Q: Which article deals with President's Rule in a state? (Ans: Article 356)",
        'Q: Which article provides for Legislative Councils? (Ans: Article 169)',
      ],
    },
    {
      id: 'ga_pol_9',
      title: 'Local government',
      tags: ['CONCEPT'],
      forms: [
        'Q: Which amendment gave constitutional status to Panchayati Raj? (Ans: 73rd)',
        'Q: Which amendment covers urban local bodies? (Ans: 74th)',
      ],
    },
    {
      id: 'ga_pol_10',
      title: 'Constitutional bodies',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Which article establishes the Election Commission? (Ans: Article 324)',
        'Q: Which article establishes the Finance Commission? (Ans: Article 280)',
        'Q: Which article covers the CAG? (Ans: Article 148)',
      ],
    },
    {
      id: 'ga_pol_11',
      title: 'Amendments',
      tags: ['HARD', 'CONCEPT'],
      forms: [
        'Q: Which amendment made GST possible? (Ans: 101st)',
        'Q: Which amendment removed the right to property from the Fundamental Rights? (Ans: 44th)',
      ],
    },
    {
      id: 'ga_pol_12',
      title: 'Emergency provisions',
      tags: ['EASY'],
      forms: ['Q: Which article deals with National Emergency? (Ans: Article 352)'],
    },
    {
      id: 'ga_pol_13',
      title: 'Citizenship and schedules',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Which articles deal with citizenship at commencement? (Ans: Articles 5 to 11)',
        'Q: Which Schedule contains the anti-defection law? (Ans: Tenth)',
        'Q: How many languages are in the Eighth Schedule? (Ans: 22)',
      ],
    },
  ]),

  // 3. GEOGRAPHY
  gaTopic('ssc_ga_geo', 'GA · 3. Geography', 'Geography & Environment', 25, 'recommended', [
    {
      id: 'ga_geo_1',
      title: 'Indian physical features',
      tags: ['EASY'],
      forms: [
        'Q: Highest peak in India? (Ans: Kanchenjunga)',
        'Q: Highest peak of the Western Ghats? (Ans: Anamudi)',
      ],
    },
    {
      id: 'ga_geo_2',
      title: 'Rivers and dams',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Which river is called the Sorrow of Bihar? (Ans: Kosi)',
        'Q: The ancient name of the Jhelum? (Ans: Vitasta)',
        'Q: Hirakud Dam is on which river? (Ans: Mahanadi)',
      ],
    },
    {
      id: 'ga_geo_3',
      title: 'Climate, soils and rainfall',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Which soil is best for cotton? (Ans: black soil)',
        'Q: Which place receives the highest rainfall in India? (Ans: Mawsynram, Meghalaya)',
      ],
    },
    {
      id: 'ga_geo_4',
      title: 'States and boundaries',
      tags: ['EASY', 'TRAP'],
      forms: ['Q: How many states does the Tropic of Cancer pass through? (Ans: 8)'],
    },
    {
      id: 'ga_geo_5',
      title: 'Agriculture and resources',
      tags: ['EASY'],
      forms: [
        'Q: Leading tea-producing state? (Ans: Assam)',
        'Q: Jharia is known for which mineral? (Ans: coal)',
      ],
    },
    {
      id: 'ga_geo_6',
      title: 'Census and demography',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Which state has the highest literacy rate (Census 2011)? (Ans: Kerala)',
        'Q: Which state had the largest male-female literacy gap in Census 2011? (Ans: Rajasthan)',
      ],
    },
    {
      id: 'ga_geo_7',
      title: 'World geography',
      tags: ['EASY'],
      forms: [
        'Q: Longest river in the world? (Ans: Nile)',
        'Q: Deepest point in the oceans? (Ans: Mariana Trench)',
        'Q: The "Ring of Fire" lies around which ocean? (Ans: Pacific)',
      ],
    },
    {
      id: 'ga_geo_8',
      title: 'Physical geography',
      tags: ['CONCEPT'],
      forms: ['Q: In which atmospheric layer is the ozone layer found? (Ans: stratosphere)'],
    },
    {
      id: 'ga_geo_9',
      title: 'Environment and biodiversity',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: In which year was Project Tiger launched? (Ans: 1973)',
        "Q: India's first national park? (Ans: Jim Corbett)",
        'Q: Largest national park in India by area? (Ans: Hemis)',
      ],
    },
  ]),

  // 4. ECONOMY
  gaTopic('ssc_ga_econ', 'GA · 4. Economy', 'Economy & Banking', 25, 'recommended', [
    {
      id: 'ga_eco_1',
      title: 'Basic concepts',
      tags: ['EASY', 'CONCEPT'],
      forms: [
        'Q: Which body replaced the Planning Commission in 2015? (Ans: NITI Aayog)',
        'Q: In which plan was the Mahalanobis model adopted? (Ans: Second Five Year Plan)',
      ],
    },
    {
      id: 'ga_eco_2',
      title: 'Banking and RBI',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: The rate at which RBI lends short-term funds to banks? (Ans: repo rate)',
        'Q: Which currency note is issued by the Finance Ministry, not the RBI? (Ans: the one-rupee note)',
      ],
    },
    {
      id: 'ga_eco_3',
      title: 'Budget and taxation',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: GST came into effect in which year? (Ans: 2017)',
        'Q: Fiscal deficit is: (Ans: total expenditure minus total receipts excluding borrowings)',
      ],
    },
    {
      id: 'ga_eco_4',
      title: 'Government schemes',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Which scheme provides zero-balance bank accounts? (Ans: PM Jan Dhan Yojana)',
        'Q: Which scheme guarantees 100 days of wage employment? (Ans: MGNREGA)',
      ],
    },
    {
      id: 'ga_eco_5',
      title: 'Trade and external sector',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Which act governs foreign exchange in India? (Ans: FEMA, 1999)',
        "Q: Which body formulates India's Foreign Trade Policy? (Ans: Ministry of Commerce and Industry)",
      ],
    },
    {
      id: 'ga_eco_6',
      title: 'International organisations',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Headquarters of the World Bank? (Ans: Washington, D.C.)',
        'Q: Headquarters of the WTO? (Ans: Geneva)',
        'Q: Headquarters of the New Development Bank? (Ans: Shanghai)',
      ],
    },
    {
      id: 'ga_eco_7',
      title: 'Inflation and indices',
      tags: ['CONCEPT'],
      forms: ['Q: Which index measures retail price change? (Ans: Consumer Price Index)'],
    },
    {
      id: 'ga_eco_8',
      title: 'Agriculture economy',
      tags: ['HARD'],
      forms: ['Q: Which body recommends the Minimum Support Price? (Ans: CACP)'],
    },
  ]),

  // 5. GENERAL SCIENCE (3 topic cards)
  gaTopic('ssc_ga_sci_phy', 'GA · 5. General Science', 'Physics', 20, 'critical', [
    {
      id: 'ga_phy_1',
      title: 'Units and measurements',
      tags: ['EASY'],
      forms: [
        'Q: SI unit of force? (Ans: newton)',
        'Q: SI unit of power? (Ans: watt)',
      ],
    },
    {
      id: 'ga_phy_2',
      title: 'Laws of motion and gravitation',
      tags: ['EASY', 'CONCEPT'],
      forms: ["Q: Rocket propulsion is based on which law? (Ans: Newton's third law)"],
    },
    {
      id: 'ga_phy_3',
      title: 'Light and optics',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: A rainbow is caused by: (Ans: dispersion)',
        'Q: Which lens corrects hypermetropia? (Ans: convex)',
      ],
    },
    {
      id: 'ga_phy_4',
      title: 'Sound and heat',
      tags: ['EASY', 'TRAP'],
      forms: ['Q: Can sound travel in a vacuum? (Ans: no)'],
    },
    {
      id: 'ga_phy_5',
      title: 'Electricity and magnetism',
      tags: ['EASY'],
      forms: [
        'Q: SI unit of resistance? (Ans: ohm)',
        'Q: A generator converts what to what? (Ans: mechanical energy to electrical energy)',
      ],
    },
    {
      id: 'ga_phy_6',
      title: 'Modern physics and nuclear',
      tags: ['HARD'],
      forms: [
        'Q: Who discovered the electron? (Ans: J.J. Thomson)',
        'Q: SI unit of radioactivity? (Ans: becquerel)',
        'Q: Who received the first Nobel Prize in Physics (1901)? (Ans: Wilhelm Röntgen)',
      ],
    },
  ]),

  gaTopic('ssc_ga_sci_chem', 'GA · 5. General Science', 'Chemistry', 20, 'critical', [
    {
      id: 'ga_che_1',
      title: 'Atomic structure and periodic table',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Atomic number of carbon? (Ans: 6)',
        'Q: Lightest metal? (Ans: lithium)',
      ],
    },
    {
      id: 'ga_che_2',
      title: 'Acids, bases and salts',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: pH of a neutral solution? (Ans: 7)',
        'Q: Chemical formula of baking soda? (Ans: NaHCO₃)',
        'Q: Soda lime is a mixture of: (Ans: NaOH and CaO)',
      ],
    },
    {
      id: 'ga_che_3',
      title: 'Metals and alloys',
      tags: ['EASY'],
      forms: [
        'Q: Brass is an alloy of: (Ans: copper and zinc)',
        'Q: Rusting needs which two things? (Ans: oxygen and water)',
      ],
    },
    {
      id: 'ga_che_4',
      title: 'Carbon compounds and fuels',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Main constituent of natural gas? (Ans: methane)',
        'Q: Aqua regia is a mixture of HCl and HNO₃ in what ratio? (Ans: 3:1)',
      ],
    },
    {
      id: 'ga_che_5',
      title: 'Environmental chemistry',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Which gases cause acid rain? (Ans: sulphur and nitrogen oxides)',
        'Q: An environment with free oxygen is called: (Ans: aerobic)',
      ],
    },
  ]),

  gaTopic('ssc_ga_sci_bio', 'GA · 5. General Science', 'Biology', 20, 'critical', [
    {
      id: 'ga_bio_1',
      title: 'Cell and tissues',
      tags: ['EASY'],
      forms: [
        'Q: Powerhouse of the cell? (Ans: mitochondria)',
        'Q: Who first observed cells? (Ans: Robert Hooke)',
      ],
    },
    {
      id: 'ga_bio_2',
      title: 'Human body and disease',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Which vitamin deficiency causes scurvy? (Ans: vitamin C)',
        'Q: Which is not a type of cancer: leukemia, glaucoma, melanoma? (Ans: glaucoma)',
        'Q: Name a genetic disease. (Ans: haemophilia, sickle cell anaemia)',
      ],
    },
    {
      id: 'ga_bio_3',
      title: 'Plants and photosynthesis',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Which bacteria fix nitrogen in legume roots? (Ans: Rhizobium)',
        'Q: Scientific name of Vatsanabh? (Ans: Aconitum ferox)',
      ],
    },
    {
      id: 'ga_bio_4',
      title: 'Genetics and evolution',
      tags: ['EASY'],
      forms: [
        'Q: Father of genetics? (Ans: Gregor Mendel)',
        'Q: Who proposed the double-helix model of DNA? (Ans: Watson and Crick)',
      ],
    },
    {
      id: 'ga_bio_5',
      title: 'Animal classification',
      tags: ['HARD', 'TRAP'],
      forms: [
        'Q: Which group has a single opening serving as mouth and anus: arachnids, echinoderms, platyhelminthes, arthropods? (Ans: platyhelminthes)',
      ],
    },
    {
      id: 'ga_bio_6',
      title: 'Nutrition and deficiency',
      tags: ['EASY'],
      forms: [
        'Q: Protein deficiency causes which disease? (Ans: kwashiorkor)',
        'Q: Vaccine used against TB? (Ans: BCG)',
      ],
    },
  ]),

  // 6. CURRENT AFFAIRS (2026 items)
  gaTopic(
    'ssc_ga_ca_2026',
    'GA · 6. Current Affairs (2026)',
    'Current Affairs (2026 items)',
    30,
    'critical',
    [
      {
        id: 'ga_ca_1',
        title: 'Appointments',
        tags: ['EASY', 'TRAP'],
        forms: [
          "Q: Who is India's 3rd Chief of Defence Staff? (Ans: Gen N.S. Raja Subramani)",
          'Q: Who is the 53rd Chief Justice of India? (Ans: Justice Surya Kant)',
          'Q: Who became Army chief from 30 June 2026? (Ans: Gen Dhiraj Seth)',
          'Q: Who is the RBI Governor? (Ans: Sanjay Malhotra)',
        ],
      },
      {
        id: 'ga_ca_2',
        title: 'Awards and honours',
        tags: ['EASY', 'HARD'],
        forms: [
          'Q: Who won the Nobel Peace Prize 2026? (Ans: Navi Pillay)',
          'Q: Who won the Nobel Prize in Physics 2026? (Ans: Francis Halzen)',
          'Q: Who won the Booker Prize 2026? (Ans: M. John Harrison)',
        ],
      },
      {
        id: 'ga_ca_3',
        title: 'Sports events',
        tags: ['EASY', 'TRAP'],
        forms: [
          "Q: Who won the 2026 men's T20 World Cup? (Ans: India, beating New Zealand by 96 runs in Ahmedabad)",
          'Q: Host of the 2026 Asian Games? (Ans: Aichi-Nagoya, Japan; India won 85 medals)',
          'Q: Host of the 2026 Commonwealth Games? (Ans: Glasgow; India won 39 medals)',
          "Q: Who won the 2026 Women's Hockey World Cup? (Ans: Argentina)",
          'Q: Host of the 2030 Asian Games? (Ans: Doha)',
        ],
      },
      {
        id: 'ga_ca_4',
        title: 'Summits',
        tags: ['EASY', 'TRAP'],
        forms: [
          'Q: Where was the 18th BRICS Summit held, and when? (Ans: New Delhi, 12–13 September 2026)',
          'Q: Host of the G20 2026 summit? (Ans: the USA)',
          'Q: Where was the 26th SCO summit held? (Ans: Bishkek)',
        ],
      },
      {
        id: 'ga_ca_5',
        title: 'Economy and finance',
        tags: ['EASY', 'HARD'],
        forms: [
          'Q: What is the repo rate after the October 2026 RBI hike? (Ans: 5.50%)',
          'Q: Fiscal deficit target in Budget 2026-27? (Ans: 4.3% of GDP)',
          "Q: India's rank in the Global Hunger Index 2026? (Ans: 100th of 122)",
          'Q: Which FTA came into force on 20 October 2026? (Ans: India-New Zealand)',
        ],
      },
      {
        id: 'ga_ca_6',
        title: 'Elections and politics',
        tags: ['EASY', 'TRAP'],
        forms: [
          'Q: Which party won West Bengal in 2026? (Ans: BJP)',
          'Q: Which party came first in Tamil Nadu in 2026? (Ans: TVK, led by Vijay)',
          'Q: Which alliance won Kerala in 2026? (Ans: UDF)',
        ],
      },
      {
        id: 'ga_ca_7',
        title: 'Science, space and law',
        tags: ['EASY', 'HARD'],
        forms: [
          "Q: Which programme's first uncrewed flight is awaited? (Ans: Gaganyaan)",
          'Q: The Bharatiya Vayuyan Niyam, 2026 replaced which rules? (Ans: Aircraft Rules, 1937)',
        ],
      },
      {
        id: 'ga_ca_8',
        title: 'Environment and culture',
        tags: ['EASY'],
        forms: [
          'Q: How many Indian beaches hold Blue Flag status for 2026–27? (Ans: 22)',
          "Q: Which district is set to be India's first e-waste-free district? (Ans: Wayanad, Kerala)",
          'Q: Janjatiya Gaurav Diwas marks the birth anniversary of whom? (Ans: Birsa Munda)',
        ],
      },
    ],
    '2026 research items — re-check before exam; concentrate on 6–8 months prior.'
  ),

  // 7. STATIC GK AND MISCELLANEOUS
  gaTopic('ssc_ga_static', 'GA · 7. Static GK', 'Static GK & Miscellaneous', 20, 'recommended', [
    {
      id: 'ga_st_1',
      title: 'Awards (static)',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: In which year did Lata Mangeshkar receive the Bharat Ratna? (Ans: 2001)',
        'Q: What was the Khel Ratna renamed after in 2021? (Ans: Major Dhyan Chand)',
      ],
    },
    {
      id: 'ga_st_2',
      title: 'Sports (static)',
      tags: ['EASY'],
      forms: [
        'Q: Where is the BCCI headquartered? (Ans: Mumbai)',
        'Q: Who was the first Indian to win an individual Olympic gold? (Ans: Abhinav Bindra)',
        'Q: Host of the 2028 Olympics? (Ans: Los Angeles)',
      ],
    },
    {
      id: 'ga_st_3',
      title: 'Books and authors',
      tags: ['EASY'],
      forms: [
        'Q: Who wrote "The Discovery of India"? (Ans: Jawaharlal Nehru)',
        'Q: Who wrote "Gitanjali"? (Ans: Rabindranath Tagore)',
      ],
    },
    {
      id: 'ga_st_4',
      title: 'Important days',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: When is World Environment Day? (Ans: 5 June)',
        'Q: When is National Science Day? (Ans: 28 February)',
        "Q: When is Teachers' Day in India? (Ans: 5 September)",
      ],
    },
    {
      id: 'ga_st_5',
      title: 'Organisation headquarters',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Headquarters of UNESCO? (Ans: Paris)',
        'Q: Headquarters of the WHO? (Ans: Geneva)',
      ],
    },
    {
      id: 'ga_st_6',
      title: 'Computer basics',
      tags: ['EASY'],
      forms: [
        'Q: Who is called the father of the computer? (Ans: Charles Babbage)',
        'Q: Full form of CPU? (Ans: Central Processing Unit)',
      ],
    },
  ]),
];
