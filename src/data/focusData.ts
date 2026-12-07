import { FocusTopic } from '../types';
import { makeCurriculumTopic, SubtypeSpec } from './syllabusHelpers';
import { QUANT_ARITHMETIC_TOPICS } from './quantArithmeticData';
import { QUANT_ALGEBRA_GEOMETRY_TOPICS } from './quantAlgebraGeometryData';
import { QUANT_MENS_TRIG_STATS_TOPICS } from './quantMensTrigStatsData';
import { GA_T2_TOPICS } from './gaT2Data';
import { COMPUTER_T2_TOPICS } from './computerT2Data';

function makeEnglishTopic(
  id: string,
  subjectName: string,
  topicName: string,
  sourceReason: string,
  estimatedMinutes: number,
  priority: 'critical' | 'recommended' | 'routine',
  specs: SubtypeSpec[]
): FocusTopic {
  return makeCurriculumTopic({
    id,
    subjectName,
    topicName,
    sourceReason,
    estimatedMinutes,
    priority,
    stages: ['tier_2'],
    specs,
  });
}

// =====================================================================
// SSC CGL TIER 2 ENGLISH: QUESTION TYPES BY TOPIC (Dec 5, 2026 · @Teja)
// 45 Qs · 135 marks · 40 min · -1 wrong
// =====================================================================

const SSC_CGL_T2_ENGLISH_TOPICS: FocusTopic[] = [
  // 1. Reading comprehension
  makeEnglishTopic(
    'ssc_eng_t2_rc',
    'English · Reading & Cloze',
    '1. Reading Comprehension',
    'Three or more long passages, usually the biggest group of questions in the paper. Each example is a question stem.',
    45,
    'critical',
    [
      {
        id: 'rc_1',
        title: 'Main idea and central theme',
        tags: ['EASY', 'TRAP'],
        forms: [
          'Q: What is the central idea of the passage?',
          'Q: Which of the following best sums up the passage?',
        ],
      },
      {
        id: 'rc_2',
        title: 'Title selection',
        tags: ['EASY', 'TRAP'],
        forms: ['Q: Which of the following would be the most suitable title for the passage?'],
      },
      {
        id: 'rc_3',
        title: 'Specific detail and fact retrieval',
        tags: ['EASY'],
        forms: [
          'Q: According to the passage, in which year did the policy come into force?',
          'Q: Who, according to the author, benefits most from the scheme?',
        ],
      },
      {
        id: 'rc_4',
        title: 'True or false statements',
        tags: ['HARD', 'TRAP'],
        forms: [
          'Q: Which of the following statements is true according to the passage?',
          'Q: Consider the statements. I. The scheme was launched in 2015. II. It covers only rural areas. Which is or are correct?',
        ],
      },
      {
        id: 'rc_5',
        title: 'NOT mentioned or EXCEPT',
        tags: ['TRAP'],
        forms: ['Q: All of the following are mentioned as causes of the decline EXCEPT:'],
      },
      {
        id: 'rc_6',
        title: 'Inference and implication',
        tags: ['HARD', 'CONCEPT'],
        forms: [
          'Q: What can be inferred from the second paragraph?',
          'Q: The author would most likely agree with which of the following?',
        ],
      },
      {
        id: 'rc_7',
        title: "Author's tone and attitude",
        tags: ['HARD', 'CONCEPT'],
        forms: [
          'Q: The tone of the passage can best be described as: (a) optimistic (b) critical (c) neutral (d) sarcastic',
        ],
      },
      {
        id: 'rc_8',
        title: "Author's purpose",
        tags: ['CONCEPT'],
        forms: ['Q: The author’s main purpose in writing the passage is to:'],
      },
      {
        id: 'rc_9',
        title: 'Vocabulary in context',
        tags: ['EASY', 'TRAP'],
        forms: [
          'Q: The word "curtail" as used in the passage most nearly means: (a) extend (b) reduce (c) repeat (d) avoid (Ans: reduce)',
        ],
      },
      {
        id: 'rc_10',
        title: 'Synonym or antonym from the passage',
        tags: ['EASY'],
        forms: ['Q: Choose the word opposite in meaning to "scarce" as used in the passage. (Ans: abundant)'],
      },
      {
        id: 'rc_11',
        title: 'Sentence reference',
        tags: ['EASY', 'TRAP'],
        forms: ['Q: What does the word "this" in the third paragraph refer to?'],
      },
      {
        id: 'rc_12',
        title: 'Cause and effect',
        tags: ['HARD'],
        forms: ['Q: What was the main reason for the delay in the project, according to the passage?'],
      },
      {
        id: 'rc_13',
        title: 'Paragraph-level questions',
        tags: ['HARD'],
        forms: [
          'Q: What is the main purpose of the second paragraph?',
          'Q: Why does the author cite the example of Japan?',
        ],
      },
      {
        id: 'rc_14',
        title: 'Fill in a blank from passage context',
        tags: ['HARD'],
        forms: [
          'Q: The committee ______ its earlier stand after fresh evidence emerged. (a) reversed (b) repeated (c) reserved (d) rented (Ans: reversed)',
        ],
      },
      {
        id: 'rc_15',
        title: 'Next or previous paragraph',
        tags: ['HARD', 'CONCEPT'],
        forms: ['Q: With what is the paragraph following this passage most likely to deal?'],
      },
      {
        id: 'rc_16',
        title: 'Passage-based word usage',
        tags: ['EASY'],
        forms: [
          'Q: Select the correctly spelt word: (a) occurence (b) occurrence (c) ocurrence (d) occurrance (Ans: occurrence)',
          'Q: Identify the grammatical error in the line quoted from the passage.',
        ],
      },
    ]
  ),

  // 2. Cloze test
  makeEnglishTopic(
    'ssc_eng_t2_cloze',
    'English · Reading & Cloze',
    '2. Cloze Test',
    'One passage of about 100 to 200 words with 5 to 10 blanks.',
    30,
    'critical',
    [
      {
        id: 'cloze_1',
        title: 'Prepositions',
        tags: ['EASY', 'TRAP'],
        forms: [
          'Q: He has been suffering ____ fever since Monday. (Ans: from)',
          'Q: She is capable ____ handling the project. (Ans: of)',
        ],
      },
      {
        id: 'cloze_2',
        title: 'Articles and determiners',
        tags: ['EASY', 'CONCEPT'],
        forms: [
          'Q: She is ____ honest woman. (Ans: an)',
          'Q: ____ Ganga is the longest river in India. (Ans: The)',
        ],
      },
      {
        id: 'cloze_3',
        title: 'Tenses and verb forms',
        tags: ['EASY', 'TRAP'],
        forms: [
          'Q: By the time we reached the station, the train ____. (Ans: had left)',
          'Q: She has lived here ____ 2015. (Ans: since)',
        ],
      },
      {
        id: 'cloze_4',
        title: 'Subject-verb agreement',
        tags: ['EASY', 'CONCEPT'],
        forms: ['Q: Neither of the two options ____ acceptable. (Ans: is)'],
      },
      {
        id: 'cloze_5',
        title: 'Conjunctions and connectors',
        tags: ['HARD', 'TRAP'],
        forms: [
          'Q: ____ it rained heavily, the match went ahead. (Ans: Although)',
          'Q: He worked hard; ____, he failed. (Ans: nevertheless)',
        ],
      },
      {
        id: 'cloze_6',
        title: 'Pronouns',
        tags: ['EASY'],
        forms: ['Q: Between you and ____, the plan is risky. (Ans: me)'],
      },
      {
        id: 'cloze_7',
        title: 'Adjectives, adverbs and comparison',
        tags: ['EASY', 'TRAP'],
        forms: [
          'Q: She speaks English ____. (Ans: fluently)',
          'Q: This is the ____ of the two. (Ans: better)',
        ],
      },
      {
        id: 'cloze_8',
        title: 'Vocabulary and word choice',
        tags: ['HARD', 'TRAP'],
        forms: [
          'Q: The new policy aims to ____ poverty. (a) alleviate (b) accelerate (c) accumulate (d) allocate (Ans: alleviate)',
        ],
      },
      {
        id: 'cloze_9',
        title: 'Phrasal verbs and idioms inside the passage',
        tags: ['HARD'],
        forms: ['Q: The meeting was ____ because of heavy rain. (Ans: called off)'],
      },
      {
        id: 'cloze_10',
        title: 'Whole-passage logic',
        tags: ['HARD', 'CONCEPT'],
        forms: [
          'Q: Blank: "______. As a result, farmers turned to cheaper crops." (a) Prices of wheat rose steeply (b) Prices of wheat fell sharply (Ans: b)',
        ],
      },
    ]
  ),

  // 3. Grammar and error spotting (9 sub-topics)
  makeEnglishTopic(
    'ssc_eng_t2_gram_sva',
    'English · Grammar & Error Spotting',
    '3a. Subject-Verb Agreement',
    'Error-spotting items split sentences into parts (a, b, c, d) with a "no error" option.',
    25,
    'critical',
    [
      {
        id: 'sva_1',
        title: 'Basic singular and plural',
        tags: ['EASY'],
        forms: ['Q: The price of vegetables / have increased / sharply this month. (Ans: part 2, "has increased")'],
      },
      {
        id: 'sva_2',
        title: 'Collective nouns',
        tags: ['TRAP', 'CONCEPT'],
        forms: ['Q: The police (is / are) searching for the thief. (Ans: are)'],
      },
      {
        id: 'sva_3',
        title: 'Either / neither / each / every',
        tags: ['TRAP', 'CONCEPT'],
        forms: ['Q: Neither of the girls (was / were) present. (Ans: was)'],
      },
      {
        id: 'sva_4',
        title: 'Nouns plural in form, singular in meaning',
        tags: ['TRAP'],
        forms: ['Q: Mathematics (is / are) my favourite subject. (Ans: is)'],
      },
      {
        id: 'sva_5',
        title: 'Subject joined by and, or, nor, as well as',
        tags: ['HARD', 'TRAP'],
        forms: [
          'Q: The teacher along with the students (was / were) present. (Ans: was)',
          'Q: Neither the manager nor the employees (was / were) informed. (Ans: were)',
        ],
      },
      {
        id: 'sva_6',
        title: 'Inverted sentences',
        tags: ['HARD'],
        forms: ['Q: There (is / are) several reasons for the delay. (Ans: are)'],
      },
      {
        id: 'sva_7',
        title: 'Amounts, distances and money as a unit',
        tags: ['TRAP'],
        forms: ['Q: Five hundred rupees (is / are) a fair price. (Ans: is)'],
      },
    ]
  ),

  makeEnglishTopic(
    'ssc_eng_t2_gram_tenses',
    'English · Grammar & Error Spotting',
    '3b. Tenses',
    'Tense markers, conditionals, past perfect sequence, and non-continuous verbs.',
    25,
    'critical',
    [
      {
        id: 'ten_1',
        title: 'Simple, continuous, perfect',
        tags: ['EASY'],
        forms: ['Q: She (read / reads) a book every night. (Ans: reads)'],
      },
      {
        id: 'ten_2',
        title: 'Time markers',
        tags: ['TRAP'],
        forms: ['Q: She has worked here since five years. (Ans: since should be for)'],
      },
      {
        id: 'ten_3',
        title: 'Past perfect and sequence',
        tags: ['HARD', 'CONCEPT'],
        forms: ['Q: When I reached the hall, the film (started / had started). (Ans: had started)'],
      },
      {
        id: 'ten_4',
        title: 'Conditionals',
        tags: ['HARD', 'CONCEPT'],
        forms: [
          'Q: If I (was / were) you, I would apologise. (Ans: were)',
          'Q: If he had studied, he (would pass / would have passed). (Ans: would have passed)',
        ],
      },
      {
        id: 'ten_5',
        title: 'Sequence of tenses',
        tags: ['HARD'],
        forms: ['Q: He said that he (will / would) come the next day. (Ans: would)'],
      },
      {
        id: 'ten_6',
        title: 'Verbs not used in continuous form',
        tags: ['TRAP'],
        forms: ['Q: I am knowing him for ten years. (Ans: have known him)'],
      },
    ]
  ),

  makeEnglishTopic(
    'ssc_eng_t2_gram_articles',
    'English · Grammar & Error Spotting',
    '3c. Articles & Determiners',
    'Sound-based a/an rules, definite & zero articles, and countable/uncountable determiners.',
    20,
    'recommended',
    [
      {
        id: 'art_1',
        title: 'A versus an',
        tags: ['EASY', 'TRAP'],
        forms: [
          'Q: He is (a / an) MBA graduate. (Ans: an)',
          'Q: She waited for (a / an) hour. (Ans: an)',
        ],
      },
      {
        id: 'art_2',
        title: 'Definite article',
        tags: ['CONCEPT', 'TRAP'],
        forms: ['Q: ____ Himalayas lie to the north of India. (Ans: The)'],
      },
      {
        id: 'art_3',
        title: 'Zero article',
        tags: ['CONCEPT'],
        forms: ['Q: She had (a / the / no article) breakfast at eight. (Ans: no article)'],
      },
      {
        id: 'art_4',
        title: 'Determiner use',
        tags: ['EASY', 'TRAP'],
        forms: [
          'Q: He has (few / a few) friends, so he feels lonely. (Ans: few)',
          'Q: There is (less / fewer) water in the tank. (Ans: less)',
          'Q: (Fewer / Less) students attended today. (Ans: Fewer)',
        ],
      },
    ]
  ),

  makeEnglishTopic(
    'ssc_eng_t2_gram_prep',
    'English · Grammar & Error Spotting',
    '3d. Prepositions',
    'Fixed collocations, time/place usage, and redundant preposition traps.',
    20,
    'recommended',
    [
      {
        id: 'prep_1',
        title: 'Fixed collocations',
        tags: ['EASY', 'TRAP'],
        forms: [
          'Q: She is afraid (of / from) dogs. (Ans: of)',
          'Q: He apologised (for / about) the delay. (Ans: for)',
        ],
      },
      {
        id: 'prep_2',
        title: 'Time and place',
        tags: ['EASY'],
        forms: ['Q: He was born (in / on) 5 March 1990. (Ans: on)'],
      },
      {
        id: 'prep_3',
        title: 'Between versus among',
        tags: ['CONCEPT'],
        forms: ['Q: The prize was divided (between / among) the five winners. (Ans: among)'],
      },
      {
        id: 'prep_4',
        title: 'Redundant or missing preposition',
        tags: ['HARD', 'TRAP'],
        forms: ['Q: She discussed about the plan. (Ans: remove "about")'],
      },
      {
        id: 'prep_5',
        title: 'Prepositions after nouns',
        tags: ['HARD'],
        forms: ['Q: The reason (for / of) his absence is unknown. (Ans: for)'],
      },
    ]
  ),

  makeEnglishTopic(
    'ssc_eng_t2_gram_pronouns',
    'English · Grammar & Error Spotting',
    '3e. Pronouns',
    'Pronoun case, antecedent agreement, reflexive, relative pronouns, and ambiguity.',
    20,
    'recommended',
    [
      {
        id: 'pro_1',
        title: 'Case',
        tags: ['EASY', 'CONCEPT'],
        forms: [
          'Q: Between you and (I / me), this is a bad idea. (Ans: me)',
          'Q: (Who / Whom) did you invite? (Ans: Whom)',
        ],
      },
      {
        id: 'pro_2',
        title: 'Agreement with the noun',
        tags: ['EASY', 'TRAP'],
        forms: ['Q: Neither of the boys brought (his / their) book. (Ans: his)'],
      },
      {
        id: 'pro_3',
        title: 'Reflexive and emphatic',
        tags: ['CONCEPT'],
        forms: ['Q: He hurt (him / himself) while cooking. (Ans: himself)'],
      },
      {
        id: 'pro_4',
        title: 'Relative pronouns',
        tags: ['HARD', 'TRAP'],
        forms: ['Q: This is the best book (which / that) I have read. (Ans: that)'],
      },
      {
        id: 'pro_5',
        title: 'Ambiguous reference',
        tags: ['HARD'],
        forms: ['Q: Rahul told Mohan that he had won. (Who won? Rewrite to remove the ambiguity.)'],
      },
    ]
  ),

  makeEnglishTopic(
    'ssc_eng_t2_gram_adj_adv',
    'English · Grammar & Error Spotting',
    '3f. Adjectives, Adverbs & Comparison',
    'Degrees of comparison, non-comparable adjectives, adjective order, and equal comparisons.',
    20,
    'recommended',
    [
      {
        id: 'adj_1',
        title: 'Adjective versus adverb',
        tags: ['EASY', 'TRAP'],
        forms: [
          'Q: She sings (good / well). (Ans: well)',
          'Q: He works (hard / hardly). (Ans: hard)',
        ],
      },
      {
        id: 'adj_2',
        title: 'Degrees of comparison',
        tags: ['CONCEPT', 'TRAP'],
        forms: [
          'Q: This is the (more / most) interesting of the two books. (Ans: more)',
          'Q: She is more taller than her sister. (Ans: taller)',
          'Q: My (elder / older) brother is a doctor. (Ans: elder)',
        ],
      },
      {
        id: 'adj_3',
        title: 'Adjectives that do not compare',
        tags: ['TRAP'],
        forms: ['Q: This is the most unique design. (Ans: unique)'],
      },
      {
        id: 'adj_4',
        title: 'Order of adjectives',
        tags: ['HARD'],
        forms: ['Q: She wore a (silk red / red silk) saree. (Ans: red silk)'],
      },
      {
        id: 'adj_5',
        title: 'Comparison of equals',
        tags: ['CONCEPT'],
        forms: ['Q: She is as tall (than / as) her brother. (Ans: as)'],
      },
    ]
  ),

  makeEnglishTopic(
    'ssc_eng_t2_gram_conj',
    'English · Grammar & Error Spotting',
    '3g. Conjunctions & Connectors',
    'Correlative pairs, redundant conjunctions, and negative condition markers.',
    20,
    'critical',
    [
      {
        id: 'conj_1',
        title: 'Correlative pairs',
        tags: ['CONCEPT', 'TRAP'],
        forms: [
          'Q: He is not only intelligent (but also / and) hardworking. (Ans: but also)',
          'Q: Hardly had he reached the station (when / than) the train left. (Ans: when)',
          'Q: No sooner did he sit (than / when) the bell rang. (Ans: than)',
        ],
      },
      {
        id: 'conj_2',
        title: 'Cause, contrast and condition',
        tags: ['EASY', 'HARD'],
        forms: ['Q: Although he is rich, but he is unhappy. (Ans: remove "but")'],
      },
      {
        id: 'conj_3',
        title: 'Unless, lest, otherwise',
        tags: ['HARD', 'TRAP'],
        forms: [
          'Q: Unless you do not work hard, you will fail. (Ans: remove "do not")',
          'Q: He ran fast lest he (will / should) miss the bus. (Ans: should)',
        ],
      },
    ]
  ),

  makeEnglishTopic(
    'ssc_eng_t2_gram_modals',
    'English · Grammar & Error Spotting',
    '3h. Modals, Infinitives & Gerunds',
    'Modal usage, gerund vs infinitive verbs, and causative bare infinitives.',
    15,
    'recommended',
    [
      {
        id: 'mod_1',
        title: 'Modals',
        tags: ['CONCEPT'],
        forms: [
          'Q: (Can / May) I come in, sir? (Ans: May)',
          'Q: You (must / might) obey traffic rules. (Ans: must)',
        ],
      },
      {
        id: 'mod_2',
        title: 'Infinitive versus gerund',
        tags: ['HARD', 'TRAP'],
        forms: [
          'Q: She enjoys (to swim / swimming). (Ans: swimming)',
          'Q: He decided (to go / going). (Ans: to go)',
        ],
      },
      {
        id: 'mod_3',
        title: 'Bare infinitive',
        tags: ['CONCEPT'],
        forms: ['Q: She made me (to laugh / laugh). (Ans: laugh)'],
      },
    ]
  ),

  makeEnglishTopic(
    'ssc_eng_t2_gram_struct',
    'English · Grammar & Error Spotting',
    '3i. Sentence Structure & Other Errors',
    'Parallelism, dangling modifiers, uncountable nouns, question tags, and "No error" confidence.',
    25,
    'critical',
    [
      {
        id: 'str_1',
        title: 'Parallelism',
        tags: ['HARD', 'CONCEPT'],
        forms: ['Q: She likes singing, to dance and painting. (Ans: "to dance" should be "dancing")'],
      },
      {
        id: 'str_2',
        title: 'Misplaced and dangling modifiers',
        tags: ['HARD', 'TRAP'],
        forms: ['Q: Walking down the road, a dog bit him. (Ans: Walking down the road, he was bitten by a dog)'],
      },
      {
        id: 'str_3',
        title: 'Redundancy and tautology',
        tags: ['EASY', 'TRAP'],
        forms: ['Q: He returned back home yesterday. (Ans: remove "back")'],
      },
      {
        id: 'str_4',
        title: 'Countable and uncountable nouns',
        tags: ['EASY', 'TRAP'],
        forms: [
          'Q: She gave me many advices. (Ans: advice)',
          'Q: The furniture are old. (Ans: is)',
        ],
      },
      {
        id: 'str_5',
        title: 'Possessives',
        tags: ['EASY'],
        forms: ["Q: The (boys's / boys') hostel is near the gate. (Ans: boys')"],
      },
      {
        id: 'str_6',
        title: 'Word order and question forms',
        tags: ['EASY'],
        forms: [
          'Q: I wonder where is he going. (Ans: where he is going)',
          'Q: He does not like tea. (Neither / So) do I. (Ans: Neither)',
        ],
      },
      {
        id: 'str_7',
        title: 'Question tags',
        tags: ['EASY', 'CONCEPT'],
        forms: [
          'Q: She never lies, ____? (Ans: does she)',
          "Q: Let's go, ____? (Ans: shall we)",
        ],
      },
      {
        id: 'str_8',
        title: "Spot the 'no error' option",
        tags: ['TRAP'],
        forms: ['Q: She has finished / her work / before the deadline. / No error. (Ans: No error)'],
      },
    ]
  ),

  // 4. Sentence improvement & fill in the blanks
  makeEnglishTopic(
    'ssc_eng_t2_imp_sent',
    'English · Improvement & Blanks',
    '4a. Sentence Improvement',
    'Improve the highlighted part; one option is usually "no improvement".',
    25,
    'recommended',
    [
      {
        id: 'imp_1',
        title: 'Grammar fix',
        tags: ['EASY', 'CONCEPT'],
        forms: ["Q: He don't know the answer. (Ans: doesn't know)"],
      },
      {
        id: 'imp_2',
        title: 'Idiom or phrase fix',
        tags: ['HARD', 'TRAP'],
        forms: ['Q: He was in cloud nine after the result. (Ans: on cloud nine)'],
      },
      {
        id: 'imp_3',
        title: 'Word-order and structure fix',
        tags: ['HARD'],
        forms: ['Q: Never I have seen such a beautiful place. (Ans: Never have I seen)'],
      },
      {
        id: 'imp_4',
        title: 'Redundancy removal',
        tags: ['EASY', 'TRAP'],
        forms: ['Q: In my own personal opinion, he is right. (Ans: In my opinion)'],
      },
      {
        id: 'imp_5',
        title: 'No improvement option',
        tags: ['TRAP'],
        forms: ['Q: She has been teaching here since 2010. (Ans: No improvement)'],
      },
      {
        id: 'imp_6',
        title: 'Style and clarity',
        tags: ['HARD'],
        forms: ['Q: The report was written by me and was submitted by me. (Ans: I wrote and submitted the report)'],
      },
    ]
  ),

  makeEnglishTopic(
    'ssc_eng_t2_imp_blanks',
    'English · Improvement & Blanks',
    '4b. Fill in the Blanks',
    'Single blanks, double blanks, phrasal verbs, connectors, and tone clues.',
    25,
    'recommended',
    [
      {
        id: 'fib_1',
        title: 'Single blank, grammar-based',
        tags: ['EASY', 'CONCEPT'],
        forms: [
          'Q: She has been absent ____ Monday. (Ans: since)',
          'Q: Neither Ram ____ Shyam was present. (Ans: nor)',
        ],
      },
      {
        id: 'fib_2',
        title: 'Single blank, vocabulary-based',
        tags: ['EASY', 'TRAP'],
        forms: [
          "Q: The minister's speech was so ____ that the audience fell asleep. (a) monotonous (b) memorable (c) moving (d) mighty (Ans: monotonous)",
        ],
      },
      {
        id: 'fib_3',
        title: 'Double blank',
        tags: ['HARD', 'TRAP'],
        forms: ['Q: The sudden ____ of the factory left hundreds of workers ____. (Ans: closure, jobless)'],
      },
      {
        id: 'fib_4',
        title: 'Idiom-based blank',
        tags: ['HARD'],
        forms: [
          'Q: He takes ____ his father in looks. (Ans: after)',
          "Q: Don't beat about the ____. (Ans: bush)",
        ],
      },
      {
        id: 'fib_5',
        title: 'Phrasal verb blank',
        tags: ['HARD', 'TRAP'],
        forms: [
          'Q: She decided to ____ smoking. (Ans: give up)',
          'Q: The plan fell ____ for lack of funds. (Ans: through)',
        ],
      },
      {
        id: 'fib_6',
        title: 'Connector blank',
        tags: ['EASY', 'HARD'],
        forms: ['Q: The roads were flooded; ____, schools remained open. (Ans: nevertheless)'],
      },
      {
        id: 'fib_7',
        title: 'Sentence completion with clause',
        tags: ['HARD'],
        forms: ['Q: Had she left earlier, ______. (a) she would have caught the train (b) she will catch the train (Ans: a)'],
      },
      {
        id: 'fib_8',
        title: 'Word pair and collocation',
        tags: ['CONCEPT'],
        forms: ['Q: She plays ____ the violin ____ the piano. (Ans: both, and)'],
      },
      {
        id: 'fib_9',
        title: 'Tone and clue-word blank',
        tags: ['HARD'],
        forms: ['Q: Although the weather was ____, the match went on. (a) terrible (b) pleasant (c) calm (d) sunny (Ans: terrible)'],
      },
    ]
  ),

  // 5. Para jumbles and sentence ordering
  makeEnglishTopic(
    'ssc_eng_t2_parajumbles',
    'English · Para Jumbles',
    '5. Para Jumbles & Sentence Ordering',
    'Four to six sentences are mixed; leave para jumbles for last after quick vocab & grammar.',
    35,
    'critical',
    [
      {
        id: 'pj_1',
        title: 'PQRS ordering (four sentences)',
        tags: ['HARD'],
        forms: [
          'Q: P. He then moved to Delhi. Q. Raman was born in a small village. R. After school, he joined a college. S. He later became a professor. (Ans: QRPS)',
        ],
      },
      {
        id: 'pj_2',
        title: 'Fixed first and last sentence',
        tags: ['EASY', 'HARD'],
        forms: [
          'Q: 1. The internet changed communication. P. Emails replaced letters. Q. Smartphones made messaging instant. R. Social media made it public. 6. Today, the world is more connected. (Ans: PQR)',
        ],
      },
      {
        id: 'pj_3',
        title: 'Five or six sentences',
        tags: ['HARD'],
        forms: ['Q: Arrange the six sentences S1 to S6 about the Green Revolution in the correct order.'],
      },
      {
        id: 'pj_4',
        title: 'Mandatory pairs',
        tags: ['CONCEPT'],
        forms: ["Q: P. What causes tides? Q. Tides are caused mainly by the Moon's gravity. Which two sentences form a pair? (Ans: P then Q)"],
      },
      {
        id: 'pj_5',
        title: 'Opening sentence identification',
        tags: ['EASY', 'CONCEPT'],
        forms: ['Q: Which sentence should come first in the paragraph?'],
      },
      {
        id: 'pj_6',
        title: 'Pronoun and noun cues',
        tags: ['CONCEPT', 'TRAP'],
        forms: ['Q: Sentence R begins with "He". Which sentence must come before it?'],
      },
      {
        id: 'pj_7',
        title: 'Connector cues',
        tags: ['CONCEPT'],
        forms: ['Q: Sentence S begins with "However". Where can it not be placed?'],
      },
      {
        id: 'pj_8',
        title: 'Chronological flow',
        tags: ['EASY'],
        forms: ['Q: Arrange the following events in chronological order: Quit India Movement, Partition of Bengal, Revolt of 1857, Jallianwala Bagh.'],
      },
      {
        id: 'pj_9',
        title: 'Odd sentence out',
        tags: ['HARD', 'TRAP'],
        forms: ['Q: Four of the five sentences are about monsoon rains; find the odd one out.'],
      },
      {
        id: 'pj_10',
        title: 'Sentence insertion',
        tags: ['HARD'],
        forms: ['Q: Where does the sentence "This led to a sharp fall in prices" fit best in the paragraph?'],
      },
    ]
  ),

  // 6. Vocabulary (6 sub-topics)
  makeEnglishTopic(
    'ssc_eng_t2_voc_syn',
    'English · Vocabulary',
    '6a. Synonyms',
    'Quick vocabulary items: attempt in first pass.',
    15,
    'recommended',
    [
      {
        id: 'syn_1',
        title: 'Direct synonym',
        tags: ['EASY'],
        forms: ['Q: Select the synonym of "candid". (a) frank (b) shy (c) angry (d) quiet (Ans: frank)'],
      },
      {
        id: 'syn_2',
        title: 'Synonym of a word in a sentence',
        tags: ['HARD', 'TRAP'],
        forms: ['Q: Select the synonym of the underlined word. The professor gave a lucid explanation. (Ans: clear)'],
      },
      {
        id: 'syn_3',
        title: 'Rare and formal words',
        tags: ['HARD'],
        forms: [
          'Q: Select the synonym of "ubiquitous". (Ans: omnipresent)',
          'Q: Select the synonym of "ephemeral". (Ans: short-lived)',
        ],
      },
      {
        id: 'syn_4',
        title: 'Words with fine shades',
        tags: ['TRAP'],
        forms: ['Q: Select the synonym of "obstinate". (Ans: stubborn)'],
      },
    ]
  ),

  makeEnglishTopic(
    'ssc_eng_t2_voc_ant',
    'English · Vocabulary',
    '6b. Antonyms',
    'Watch out for synonym-instead-of-antonym instruction traps.',
    15,
    'recommended',
    [
      {
        id: 'ant_1',
        title: 'Direct antonym',
        tags: ['EASY'],
        forms: ['Q: Select the antonym of "scarce". (Ans: abundant)'],
      },
      {
        id: 'ant_2',
        title: 'Prefix-based traps',
        tags: ['TRAP'],
        forms: ['Q: Select the antonym of "tangible". (Ans: intangible)'],
      },
      {
        id: 'ant_3',
        title: 'Antonym in a sentence',
        tags: ['HARD'],
        forms: ['Q: Select the antonym of the underlined word. His reply was quite vague. (Ans: precise)'],
      },
      {
        id: 'ant_4',
        title: 'Synonym versus antonym mix-up',
        tags: ['TRAP'],
        forms: ['Q: Select the word opposite in meaning to "benevolent". (Ans: malevolent)'],
      },
    ]
  ),

  makeEnglishTopic(
    'ssc_eng_t2_voc_ows',
    'English · Vocabulary',
    '6c. One-Word Substitution',
    'Roots, manias, phobias, governance terms, and look-alike "-cide"/"-logy" traps.',
    20,
    'recommended',
    [
      {
        id: 'ows_1',
        title: 'Person-based',
        tags: ['EASY'],
        forms: [
          'Q: A person who loves books. (Ans: bibliophile)',
          'Q: A person who hates mankind. (Ans: misanthrope)',
        ],
      },
      {
        id: 'ows_2',
        title: 'Study, rule and government terms',
        tags: ['EASY', 'HARD'],
        forms: [
          'Q: The study of insects. (Ans: entomology)',
          'Q: Government by the rich. (Ans: plutocracy)',
        ],
      },
      {
        id: 'ows_3',
        title: 'Quality and condition terms',
        tags: ['HARD'],
        forms: [
          'Q: That which cannot be read. (Ans: illegible)',
          'Q: That which cannot be believed. (Ans: incredible)',
        ],
      },
      {
        id: 'ows_4',
        title: 'Place and collection terms',
        tags: ['EASY'],
        forms: [
          'Q: A place where orphans live. (Ans: orphanage)',
          'Q: A collection of poems. (Ans: anthology)',
        ],
      },
      {
        id: 'ows_5',
        title: 'Fear and mania terms',
        tags: ['EASY', 'TRAP'],
        forms: [
          'Q: Fear of heights. (Ans: acrophobia)',
          'Q: Fear of water. (Ans: hydrophobia)',
        ],
      },
      {
        id: 'ows_6',
        title: 'Similar-looking options',
        tags: ['TRAP'],
        forms: ['Q: Killing of a brother. (a) regicide (b) fratricide (c) patricide (d) homicide (Ans: fratricide)'],
      },
    ]
  ),

  makeEnglishTopic(
    'ssc_eng_t2_voc_idioms',
    'English · Vocabulary',
    '6d. Idioms & Phrases',
    'Direct idiom meanings, sentence context, and standard proverbs.',
    20,
    'recommended',
    [
      {
        id: 'idi_1',
        title: 'Meaning of an idiom',
        tags: ['EASY'],
        forms: [
          'Q: "Break the ice" means: (Ans: start a conversation in a social setting)',
          'Q: "Once in a blue moon" means: (Ans: very rarely)',
        ],
      },
      {
        id: 'idi_2',
        title: 'Idiom in a sentence',
        tags: ['HARD', 'TRAP'],
        forms: ['Q: After the loss, he decided to bite the bullet and restart his business. (Ans: face a difficult situation bravely)'],
      },
      {
        id: 'idi_3',
        title: 'Idioms with animals, body parts or colours',
        tags: ['EASY'],
        forms: [
          'Q: "A cock and bull story" means: (Ans: an unbelievable story)',
          'Q: "To burn the midnight oil" means: (Ans: to work late into the night)',
        ],
      },
      {
        id: 'idi_4',
        title: 'Idiomatic expressions with verbs',
        tags: ['HARD'],
        forms: ['Q: "To beat about the bush" means: (Ans: to avoid the main point)'],
      },
      {
        id: 'idi_5',
        title: 'Proverbs and sayings',
        tags: ['EASY', 'CONCEPT'],
        forms: [
          'Q: "A stitch in time saves nine" means: (Ans: acting early avoids bigger trouble)',
          'Q: "Too many cooks spoil the broth" means: (Ans: too many people spoil a task)',
        ],
      },
    ]
  ),

  makeEnglishTopic(
    'ssc_eng_t2_voc_spell',
    'English · Vocabulary',
    '6e. Spelling & Confusables',
    'Double-letter spelling traps, homophones, and UK vs US variants.',
    15,
    'recommended',
    [
      {
        id: 'spl_1',
        title: 'Spelling errors',
        tags: ['EASY', 'TRAP'],
        forms: [
          'Q: Choose the correctly spelt word. (a) accomodate (b) accommodate (c) acommodate (d) acomodate (Ans: accommodate)',
          'Q: Choose the misspelt word. necessary, embarass, separate, definitely (Ans: embarass)',
        ],
      },
      {
        id: 'spl_2',
        title: 'Homophones and confusables',
        tags: ['TRAP', 'CONCEPT'],
        forms: [
          'Q: She did not (accept / except) the offer. (Ans: accept)',
          'Q: The (principal / principle) of the school addressed students. (Ans: principal)',
        ],
      },
      {
        id: 'spl_3',
        title: 'Commonly confused pairs in a sentence',
        tags: ['HARD'],
        forms: ['Q: The weather will (affect / effect) the match. (Ans: affect)'],
      },
      {
        id: 'spl_4',
        title: 'British versus American spelling',
        tags: ['TRAP'],
        forms: ['Q: "Colour" is the British spelling of which American word? (Ans: color)'],
      },
    ]
  ),

  makeEnglishTopic(
    'ssc_eng_t2_voc_phrasal',
    'English · Vocabulary',
    '6f. Phrasal Verbs & Foreign Phrases',
    'High-yield phrasal verbs and Latin/foreign expressions.',
    15,
    'recommended',
    [
      {
        id: 'phr_1',
        title: 'Phrasal verb meaning',
        tags: ['HARD', 'TRAP'],
        forms: [
          'Q: "Put up with" means: (Ans: tolerate)',
          'Q: "Turn down" means: (Ans: reject)',
        ],
      },
      {
        id: 'phr_2',
        title: 'Phrasal verb in a sentence',
        tags: ['HARD'],
        forms: ['Q: The firm had to ____ the project for lack of funds. (Ans: give up)'],
      },
      {
        id: 'phr_3',
        title: 'Foreign words and phrases',
        tags: ['HARD'],
        forms: [
          'Q: "Bona fide" means: (Ans: genuine)',
          'Q: "Status quo" means: (Ans: the existing state of affairs)',
        ],
      },
    ]
  ),

  // 7. Voice and narration
  makeEnglishTopic(
    'ssc_eng_t2_voice',
    'English · Voice & Narration',
    '7a. Active & Passive Voice',
    'High-scoring mechanical transformation rules — check tense, auxiliary, and object carefully.',
    25,
    'critical',
    [
      {
        id: 'voi_1',
        title: 'Simple tenses',
        tags: ['EASY'],
        forms: [
          'Q: She writes a letter. (Ans: A letter is written by her.)',
          'Q: The police arrested the thief. (Ans: The thief was arrested by the police.)',
        ],
      },
      {
        id: 'voi_2',
        title: 'Continuous and perfect tenses',
        tags: ['HARD', 'CONCEPT'],
        forms: [
          'Q: He is painting the wall. (Ans: The wall is being painted by him.)',
          'Q: They have completed the project. (Ans: The project has been completed by them.)',
          'Q: She will have finished the report. (Ans: The report will have been finished by her.)',
        ],
      },
      {
        id: 'voi_3',
        title: 'Modal verbs',
        tags: ['EASY', 'CONCEPT'],
        forms: [
          'Q: You must obey the rules. (Ans: The rules must be obeyed.)',
          'Q: She can solve the problem. (Ans: The problem can be solved by her.)',
        ],
      },
      {
        id: 'voi_4',
        title: 'Questions',
        tags: ['HARD', 'TRAP'],
        forms: [
          'Q: Who wrote this book? (Ans: By whom was this book written?)',
          'Q: Did he break the window? (Ans: Was the window broken by him?)',
        ],
      },
      {
        id: 'voi_5',
        title: 'Imperative sentences',
        tags: ['TRAP', 'CONCEPT'],
        forms: [
          'Q: Close the door. (Ans: Let the door be closed.)',
          'Q: Please help me. (Ans: You are requested to help me.)',
        ],
      },
      {
        id: 'voi_6',
        title: 'Two objects',
        tags: ['HARD'],
        forms: ['Q: She gave him a gift. (Ans: He was given a gift by her. / A gift was given to him by her.)'],
      },
      {
        id: 'voi_7',
        title: 'Verbs with prepositions',
        tags: ['HARD', 'TRAP'],
        forms: ['Q: They laughed at him. (Ans: He was laughed at by them.)'],
      },
      {
        id: 'voi_8',
        title: 'Sentences with by-agent omitted or retained',
        tags: ['TRAP'],
        forms: ['Q: People speak English all over the world. (Ans: English is spoken all over the world.)'],
      },
      {
        id: 'voi_9',
        title: 'Passive to active',
        tags: ['EASY', 'HARD'],
        forms: ['Q: The cake was baked by Meena. (Ans: Meena baked the cake.)'],
      },
      {
        id: 'voi_10',
        title: 'Intransitive and stative verbs',
        tags: ['CONCEPT', 'TRAP'],
        forms: ['Q: Which sentence cannot be changed to passive? (a) He opened the door. (b) The train arrived late. (Ans: b)'],
      },
    ]
  ),

  makeEnglishTopic(
    'ssc_eng_t2_narration',
    'English · Voice & Narration',
    '7b. Direct & Indirect Speech',
    'Reporting verb tense, pronoun shifts, time/place words, and mixed speech.',
    25,
    'critical',
    [
      {
        id: 'nar_1',
        title: 'Statements',
        tags: ['EASY', 'CONCEPT'],
        forms: ['Q: He said, "I am tired." (Ans: He said that he was tired.)'],
      },
      {
        id: 'nar_2',
        title: 'Questions',
        tags: ['HARD', 'TRAP'],
        forms: [
          'Q: She asked, "Where do you live?" (Ans: She asked where I lived.)',
          'Q: He asked me, "Are you ready?" (Ans: He asked me if I was ready.)',
        ],
      },
      {
        id: 'nar_3',
        title: 'Commands and requests',
        tags: ['EASY', 'CONCEPT'],
        forms: [
          'Q: The teacher said to us, "Be quiet." (Ans: The teacher ordered us to be quiet.)',
          'Q: He said to her, "Please wait." (Ans: He requested her to wait.)',
        ],
      },
      {
        id: 'nar_4',
        title: 'Exclamations and wishes',
        tags: ['HARD'],
        forms: [
          'Q: She said, "Alas! I am ruined." (Ans: She exclaimed with sorrow that she was ruined.)',
          'Q: He said, "May you succeed!" (Ans: He wished that I might succeed.)',
        ],
      },
      {
        id: 'nar_5',
        title: 'Tense changes',
        tags: ['CONCEPT', 'TRAP'],
        forms: [
          'Q: He said, "I have finished." (Ans: He said that he had finished.)',
          'Q: He said, "The earth moves round the sun." (Ans: He said that the earth moves round the sun.)',
        ],
      },
      {
        id: 'nar_6',
        title: 'Time and place words',
        tags: ['TRAP', 'CONCEPT'],
        forms: ['Q: She said, "I will come here tomorrow." (Ans: She said that she would go there the next day.)'],
      },
      {
        id: 'nar_7',
        title: 'Pronoun changes',
        tags: ['TRAP'],
        forms: ['Q: Ram said to Shyam, "I will help you." (Ans: Ram told Shyam that he would help him.)'],
      },
      {
        id: 'nar_8',
        title: 'Mixed sentences',
        tags: ['HARD'],
        forms: ['Q: He said, "I am tired. Can I go home?" (Ans: He said that he was tired and asked if he could go home.)'],
      },
      {
        id: 'nar_9',
        title: 'Quotations inside quotations',
        tags: ['HARD'],
        forms: ['Q: She said, "My father said to me, \'Work hard.\'" (Ans: She said that her father had told her to work hard.)'],
      },
      {
        id: 'nar_10',
        title: 'Indirect to direct',
        tags: ['EASY', 'HARD'],
        forms: ['Q: She told me that she would call me the next day. (Ans: She said to me, "I will call you tomorrow.")'],
      },
    ]
  ),

  // 8. Other usage questions
  makeEnglishTopic(
    'ssc_eng_t2_other',
    'English · Other Usage',
    '8. Other Usage Questions',
    'Connectors, sentence correction, paragraph completion, punctuation, and verbal analogies.',
    20,
    'recommended',
    [
      {
        id: 'oth_1',
        title: 'Sentence connectors and transitions',
        tags: ['EASY', 'TRAP'],
        forms: ['Q: It was raining; ____, we stayed indoors. (Ans: therefore)'],
      },
      {
        id: 'oth_2',
        title: 'Select the correct sentence',
        tags: ['EASY', 'TRAP'],
        forms: ["Q: (a) She don't like tea. (b) She doesn't like tea. (c) She not like tea. (d) She doesn't likes tea. (Ans: b)"],
      },
      {
        id: 'oth_3',
        title: 'Select the incorrect sentence',
        tags: ['TRAP'],
        forms: ['Q: Which is incorrect? (a) He is taller than I. (b) She is more smarter than him. (c) They have left. (Ans: b)'],
      },
      {
        id: 'oth_4',
        title: 'Paragraph completion',
        tags: ['HARD'],
        forms: ['Q: Choose the best closing sentence for a paragraph about climate change and rising sea levels.'],
      },
      {
        id: 'oth_5',
        title: 'Sentence structure',
        tags: ['CONCEPT'],
        forms: [
          'Q: Identify the type. "Although he was tired, he kept working." (Ans: complex)',
          'Q: Identify the type. "She sang and he played." (Ans: compound)',
        ],
      },
      {
        id: 'oth_6',
        title: 'Odd word out',
        tags: ['EASY', 'TRAP'],
        forms: ['Q: Choose the odd one. cheerful, joyful, gloomy, merry (Ans: gloomy)'],
      },
      {
        id: 'oth_7',
        title: 'Word usage in context',
        tags: ['HARD', 'TRAP'],
        forms: ["Q: In which sentence is the word used correctly? (a) Don't loose the key. (b) Don't lose the key. (Ans: b)"],
      },
      {
        id: 'oth_8',
        title: 'Punctuation and capitalisation',
        tags: ['EASY', 'CONCEPT'],
        forms: ["Q: (a) Its raining. (b) It's raining. (Ans: b)"],
      },
      {
        id: 'oth_9',
        title: 'Analogy',
        tags: ['HARD'],
        forms: ['Q: Book : Library :: Painting : ? (Ans: Gallery)'],
        drillTip: 'Occasional pattern in Tier 2 mixed usage sets.',
      },
    ]
  ),
];

// =====================================================================
// SSC CGL TIER 2 MATHS: 6 MODULES · 32 TOPICS
// =====================================================================

const SSC_CGL_T2_MATHS_TOPICS: FocusTopic[] = [
  ...QUANT_ARITHMETIC_TOPICS,
  ...QUANT_ALGEBRA_GEOMETRY_TOPICS,
  ...QUANT_MENS_TRIG_STATS_TOPICS,
];

export const DEFAULT_FOCUS_TOPICS: FocusTopic[] = [
  ...SSC_CGL_T2_MATHS_TOPICS,
  ...SSC_CGL_T2_ENGLISH_TOPICS,
  ...GA_T2_TOPICS,
  ...COMPUTER_T2_TOPICS,
];
