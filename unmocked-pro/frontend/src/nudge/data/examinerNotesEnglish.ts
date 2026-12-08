// Curated "what the examiner asks / tests" explanations for all 152 SSC CGL English subtypes.
// Keeps every subtype's example questions (`forms`) intact while surfacing exact exam-angle cues.

export const ENGLISH_EXAMINER_TIPS: Record<string, string> = {
  // 1. Reading Comprehension (16)
  rc_1: 'Synthesizing all paragraphs to spot the main point; traps pick options that are too narrow (1 detail) or too broad beyond the text.',
  rc_2: 'Capturing scope and core subject without clickbait exaggerations or sub-headings that fit only a single paragraph.',
  rc_3: 'Scanning explicitly stated dates, names, and numbers accurately while dodging swapped entities or false "only / always" modifiers.',
  rc_4: 'Auditing multi-statement I / II options line by line against exact wording—one twisted qualifier (never, exclusively, before) flips truth value.',
  rc_5: 'Careful negative-stem scanning: picking the one option NOT stated or contradicted, without mistakenly selecting a true fact under time pressure.',
  rc_6: 'Drawing the closest logical deduction unstated in words without importing outside general knowledge or unsupported leaps.',
  rc_7: 'Reading adjective choice, contrast words, and irony cues to distinguish critical/cynical/analytical from flat neutral or sarcastic tones.',
  rc_8: 'Identifying WHY the author wrote the text (warn, inform, compare, persuade, criticize) beyond summarizing WHAT topic it mentions.',
  rc_9: 'Inferring contextual word meaning inside that exact sentence rather than defaulting to a dictionary primary meaning.',
  rc_10: 'Checking polarity (opposite vs. same) carefully after verifying how the target word functions grammatically and contextually in the line.',
  rc_11: 'Tracing backward from pronouns/demonstratives (this, it, such, former/latter) to the exact antecedent noun phrase or clause.',
  rc_12: 'Separating root trigger from secondary consequence or symptom when multiple chronological events appear in one paragraph.',
  rc_13: 'Asking why an example, statistic, or contrast paragraph exists structurally (illustrate a claim, concede a flaw, pivot argument).',
  rc_14: 'Matching register, grammatical fit, and directional contrast cues ("after fresh evidence", "despite") to slot the exact missing word.',
  rc_15: 'Following trailing transition clues in the final 1-2 lines ("This shift raises a further challenge...") to predict logical continuation.',
  rc_16: 'Spotting embedded Tier 2 spelling or grammar errors quoted straight out of a comprehension passage (double letters, agreement, tense).',

  // 2. Cloze Test (10)
  cloze_1: 'Testing fixed verb/adjective prepositions (suffer from, capable of, accede to) alongside trailing preposition clues immediately after the blank.',
  cloze_2: 'Listening for phonetic vowel sounds ("an MBA / an hour") and definite geographical/unique-noun "the" vs. general zero-article usage.',
  cloze_3: 'Anchoring blank verb tense to time clauses ("By the time", "since 2015", "for") across the surrounding 2-3 sentences.',
  cloze_4: 'Finding the true head noun far ahead of interrupting "of ..." / "along with ..." phrases before picking singular vs. plural verbs.',
  cloze_5: 'Reading contrast vs. cause-effect polarity across both clauses (Although/Nevertheless vs. Since/Therefore) before choosing linkers.',
  cloze_6: 'Enforcing objective case (me/him/them) after prepositions ("between you and me") and checking pronoun-antecedent number agreement.',
  cloze_7: 'Choosing adverbs over adjectives for action verbs, comparatives for "of the two", and positive vs. negative meaning fit.',
  cloze_8: 'Distinguishing near-synonyms by collocation and sentence tone (alleviate poverty vs. accelerate growth)—where look-alike sounds act as traps.',
  cloze_9: 'Recognizing context-driven phrasal verbs and prepositional idioms (call off, put out, carry out) whose particle reverses literal sense.',
  cloze_10: 'Evaluating multi-sentence cause-effect coherence ("As a result...", "However...") before selecting semantically opposing clauses.',

  // 3a. Subject-Verb Agreement (7)
  sva_1: 'Ignoring intervening prepositional phrases ("The price of vegetables") so the verb matches only the true head noun ("price -> has").',
  sva_2: 'Knowing inherently plural collective nouns (police, cattle, peasantry) vs. context-dependent unit collectives (jury divided -> plural).',
  sva_3: 'Applying singular verbs strictly with distributive pronouns (each, every, either/neither of + plural noun -> singular verb).',
  sva_4: 'Distinguishing subjects ending in "-s" that stay singular (Mathematics, news, measles, physics) vs. "My mathematics are weak" edge uses.',
  sva_5: 'Applying TWO opposing rules without mixing them: "along with / as well as" agrees with the FIRST subject; "neither...nor / either...or" with the NEARER subject.',
  sva_6: 'Finding the delayed post-verb subject in "There is/are ..." and "Here comes..." inversions before choosing verb number.',
  sva_7: 'Treating distance, money, weight, and time spans as ONE unified singular block ("Five hundred rupees is") unless split into discrete units.',

  // 3b. Tenses (6)
  ten_1: 'Spotting habitual/universal markers (every night, always, usually) vs. ongoing-action markers and choosing base present/simple past cleanly.',
  ten_2: 'Distinguishing point-in-time "since" (2015, Monday) from duration "for" (five years) and noticing perfect-continuous triggers instead of simple present.',
  ten_3: 'Sequencing two past events strictly: earlier completed event takes Past Perfect (had + V3), later event takes Simple Past (reached).',
  ten_4: 'Enforcing imaginary subjunctive ("If I were") and 3rd conditional pairing ("If had + V3 -> would have + V3", never "would pass").',
  ten_5: 'Back-shifting reported/subordinate verbs ("will -> would", "can -> could") when the main reporting clause sits in past tense.',
  ten_6: 'Rejecting "-ing" progressive forms on stative/perception verbs (know, own, love, belong, understand, appear) by converting to simple/perfect tense.',

  // 3c. Articles & Determiners (4)
  art_1: 'Judging "a" vs. "an" strictly by INITIAL PRONUNCIATION SOUND (silent h -> "an hour", consonant y-sound -> "a university", "an MBA").',
  art_2: 'Testing "the" with mountain ranges, rivers, oceans, unique landmarks, holy books, and superlatives—while avoiding "the" before single peaks/languages.',
  art_3: 'Checking zero-article nouns (routine meals, languages, subjects, sports, abstract concepts in general sense) vs. specified instances.',
  art_4: 'Testing countability + polarity: "few/a few/the few" (countable) vs. "little/a little" (uncountable), and "fewer" (plural count) vs. "less" (uncountable).',

  // 3d. Prepositions (5)
  prep_1: 'Verifying memorized fixed adjective/verb pairings (afraid of, suffer from, cope with, senior to, accede to) instead of L1 Hindi-to-English translations.',
  prep_2: 'Picking "at" (clock times/spots), "on" (days/dates), and "in" (months/years/enclosed spaces) accurately alongside duration prepositions.',
  prep_3: 'Distinguishing "between" (two distinct items or pairwise mutual links) from "among" (more than two/collective groups).',
  prep_4: 'Spotting direct transitive verbs that reject prepositions in active voice (discuss, describe, order, enter, comprise, await -> NO "about/into/of/for").',
  prep_5: 'Matching noun-specific prepositions cleanly (reason FOR, solution TO, interest IN, confidence IN, key TO) rather than generic "of".',

  // 3e. Pronouns (5)
  pro_1: 'Applying nominative vs. objective case after prepositions ("between you and me"), "let", and "who" (subject) vs. "whom" (object).',
  pro_2: 'Enforcing singular possessive pronouns ("his/her/its") with "each/every/neither/either/everyone/one" (never "their" or "his" with "one -> one\'s").',
  pro_3: 'Knowing verbs that DEMAND reflexives when objectless (enjoy, avail, pride, absent, acquit) vs. verbs that FORBID reflexives (keep, stop, bathe, hide).',
  pro_4: 'Enforcing "that" over "which/who" right after superlatives, "all/only/none/same", and mixed person + animal antecedents.',
  pro_5: 'Detecting unclear third-person antecedents ("he/it/they" referring to two nouns) and choosing non-ambiguous rewrites.',

  // 3f. Adjectives, Adverbs & Comparison (5)
  adj_1: 'Separating linking verbs (taste/smell/feel + adjective) from action verbs (+ adverb), plus deceptive "-ly" pairs (hard vs. hardly, late vs. lately).',
  adj_2: 'Testing comparative "er" for pairs ("better of the two"), banning double comparatives ("more taller"), and splitting elder/older vs. farther/further.',
  adj_3: 'Flagging non-gradable absolute adjectives (unique, ideal, perfect, complete, universal, supreme) that never accept "more/most/very".',
  adj_4: 'Ordering multiple pre-noun modifiers cleanly (Opinion -> Size -> Age -> Shape -> Colour -> Origin -> Material -> Purpose).',
  adj_5: 'Checking parallel comparative terms ("as tall as", never "so/as...than"), "the same...that/as", and comparing like items ("climate of Delhi vs. that of Pune").',

  // 3g. Conjunctions & Connectors (3)
  conj_1: 'Checking exact fixed correlative pairs: Hardly/Scarcely...when, No sooner...than, Not only...but also, Both...and, Though...yet (or comma).',
  conj_2: 'Eliminating redundant double-conjunction pairs ("Although...but", "Because...so", "Since...therefore") and verifying cause vs. contrast sense.',
  conj_3: 'Removing hidden double negatives after "unless/until/forbid/prohibit/deny" and pairing "lest" strictly with "should" (no "not" or "will").',

  // 3h. Modals, Infinitives & Gerunds (3)
  mod_1: 'Testing polite permission ("May I"), obligation ("must"), past habit ("used to"), modal + bare V1 (never "to"), and "would rather + V1 / past".',
  mod_2: 'Knowing high-frequency verbs fixed to GERUNDS (enjoy, avoid, deny, admit, mind, look forward to, addicted to) vs. TO-INFINITIVES (decide, hope, refuse).',
  mod_3: 'Applying bare infinitive (V1 without "to") cleanly after active causative/perception verbs (make, let, bid, see, hear, had better, would rather).',

  // 3i. Sentence Structure & Other Errors (8)
  str_1: 'Enforcing identical grammatical form across coordinated series, comparisons, and "neither...nor" / "both...and" items (gerund=gerund, noun=noun).',
  str_2: 'Checking whether the noun immediately after an opening "-ing / -ed" participle phrase is actually the doer of that opening action.',
  str_3: 'Stripping sneaky SSC tautologies: return back, repeat again, enter into, discuss about, cousin brother, final conclusion, mutually together.',
  str_4: 'Treating permanently uncountable nouns (advice, luggage, baggage, information, furniture, scenery, poetry) as strictly singular without "-s" or "many".',
  str_5: 'Applying apostrophe rules cleanly across plural "-s\'" endings, compound nouns (sister-in-law\'s), joint vs. separate possession, and inanimate exceptions.',
  str_6: 'Converting embedded WH-clauses back to normal Subject-Verb order ("where he is going", not "where is he going") and inverting "Neither/So + Aux + Subj".',
  str_7: 'Matching positive/negative polarity on tags (never/seldom/hardly -> positive tag!), "Let\'s -> shall we", and "I am -> aren\'t I".',
  str_8: 'Testing nerve under negative marking: spotting genuinely grammatically sound sentences instead of hallucinating a tiny error.',

  // 4a. Sentence Improvement (6)
  imp_1: 'Upgrading an underlined grammatical error cleanly without changing tense, voice, or intended meaning of the original sentence.',
  imp_2: 'Replacing slightly off-worded idioms/prepositions (e.g. "in cloud nine" -> "on cloud nine") with exact standard idiomatic phrasing.',
  imp_3: 'Applying negative-adverb inversion ("Never have I", "Seldom does she") and cleaner dangling-free clause syntax.',
  imp_4: 'Choosing the shortest grammatically tight option that strips redundant modifiers ("own personal", "reason is because").',
  imp_5: 'Recognizing when the underlined phrase is ALREADY idiomatic and optimal (avoiding over-correction traps on "No improvement").',
  imp_6: 'Preferring crisp active conciseness over bloated passive repetition while preserving full tense and voice accuracy.',

  // 4b. Fill in the Blanks (9)
  fib_1: 'Resolving single-blank grammar constraints via prepositions, correlative pairs, tense markers, and strict agreement clues.',
  fib_2: 'Eliminating distractor words using tonal clues ("audience fell asleep -> monotonous") rather than picking impressive-sounding unrelated words.',
  fib_3: 'Testing interdependent dual blanks where BOTH words must satisfy grammar, collocation, and logic simultaneously (avoiding 1-blank matches).',
  fib_4: 'Completing exact fixed words inside well-known idioms and expressions where near-synonyms break the idiom.',
  fib_5: 'Selecting precise verb + particle collocations ("give up", "fall through", "call off") matching surrounding sentence context.',
  fib_6: 'Reading relationship between two clauses (contrast vs. consequence vs. condition) to drop the right transition adverb/conjunction.',
  fib_7: 'Completing half sentences using inverted/conditional clause consistency ("Had she..., she would have...").',
  fib_8: 'Matching two-slot correlative conjunctions and fixed collocation pairs without splitting mismatched halves.',
  fib_9: 'Tracking signal pivots ("Although", "Despite", "Rather than") to lock exact opposing or reinforcing tone polarity.',

  // 5. Para Jumbles & Sentence Ordering (10)
  pj_1: 'Linking intro noun -> pronoun -> time progression -> conclusion across 4 shuffled sentences via opening and mandatory-pair cues.',
  pj_2: 'Anchoring fixed S1 -> P/Q/R/S -> fixed S6 by checking BOTH how S1 hands off to the first sentence AND how the last leads directly into S6.',
  pj_3: 'Tracking multi-step thematic arc, sub-topic shifts, and backward pronoun/determiner chains across 5-6 long Tier 2 sentences.',
  pj_4: 'Identifying inseparable two-sentence bridges (Question->Answer, Acronym->Full Form, Noun->Pronoun, General->Specific) to cut options in half.',
  pj_5: 'Selecting an independent, acronym/noun-introducing sentence and ruling out sentences starting with "He/This/However/Also/Therefore".',
  pj_6: 'Checking pronoun number/gender (he/they/it/these) and definite-article shift ("a scheme ... the scheme") to enforce exact precedence.',
  pj_7: 'Mapping logical connectors (However, Moreover, Similarly, Consequently) so contrast/addition/result words never open or contradict nearby claims.',
  pj_8: 'Ordering historical, process, or narrative steps strictly by explicit year markers, sequence cues ("first... later... finally"), and cause->effect.',
  pj_9: 'Detecting the subtle off-theme/tone outlier that shares keywords with the topic but breaks the specific central thread of the other four.',
  pj_10: 'Checking backward demonstratives ("This led to...") AND forward compatibility at every slot to pinpoint the single seamless insertion point.',

  // 6a. Synonyms (4)
  syn_1: 'Matching exact primary meaning of high-frequency Tier 2 adjectives/verbs/nouns cleanly while dodging antonym or sound-alike distractors.',
  syn_2: 'Using surrounding sentence contrast/definition clues to pin the exact contextual meaning of an unfamiliar underlined word.',
  syn_3: 'Breaking down Latin/Greek roots (epi-, ubi-, bene-, mal-, circum-) and high-register literary words tested in recent Tier 2 papers.',
  syn_4: 'Distinguishing fine shades of register/intensity (e.g. frugal vs. stingy, stubborn vs. determined) without falling for loose near-synonyms.',

  // 6b. Antonyms (4)
  ant_1: 'Identifying true opposite meaning accurately while checking emotional tone (positive vs. negative polarity) across all four options.',
  ant_2: 'Spotting deceptive prefix reversals (e.g. flammable = inflammable, valuable vs. invaluable!) where "in-/dis-" does NOT flip the meaning.',
  ant_3: 'Deriving target word polarity from sentence context first before selecting the sharpest opposing option.',
  ant_4: 'High-speed direction check trap: ensuring you do NOT accidentally click the SYNONYM sitting right at Option A under time stress.',

  // 6c. One-Word Substitution (6)
  ows_1: 'Recognizing root morphemes for personalities, attitudes, and professions (phil-, mis-, anthrop-, -logist) accurately.',
  ows_2: 'Separating "-logy" (sciences/studies) and "-cracy / -archy" (systems of rule: plutocracy vs. oligarchy vs. bureaucracy).',
  ows_3: 'Distinguishing close "-ible / -able / in-" quality adjectives (illegible vs. unreadable vs. ineligible; incredible vs. incredulous).',
  ows_4: 'Differentiating specific storage/animal/group-living nouns (apiary vs. aviary, archive vs. anthology, dormitory vs. orphanage).',
  ows_5: 'Matching exact Greek root pairings inside "-phobia" (fear) and "-mania" (obsession) without swapping hydro/hygro or pyro/pneumo.',
  ows_6: 'Separating look-alike "-cide / -gamist / -vore" options that differ by ONE root prefix (fratricide vs. patricide vs. regicide).',

  // 6d. Idioms & Phrases (5)
  idi_1: 'Selecting figurative idiomatic sense while aggressively rejecting literal word-for-word paraphrase distractors.',
  idi_2: 'Inferring idiom meaning from surrounding cause-and-effect sentence cues even when encountering an unfamiliar Tier 2 idiom.',
  idi_3: 'Recognizing colourful origin/metaphor idioms (animal, body, colour) where literal imagery misleads hurried test-takers.',
  idi_4: 'Distinguishing action-oriented verbal idioms whose small particle changes ("bear with" vs. "bear out") alter meaning entirely.',
  idi_5: 'Extracting the moral/practical principle behind classic proverbs without confusing similarly worded sayings.',

  // 6e. Spelling & Confusables (4)
  spl_1: 'Testing double-consonant danger words (accommodate, embarrass, occurrence, privilege, committee, vacuum, questionnaire) and positive vs. "misspelt" stems.',
  spl_2: 'Testing look-alike / sound-alike pairs with distinct grammar & meaning (accept/except, principal/principle, stationary/stationery, discreet/discrete).',
  spl_3: 'Picking the contextually right member of a confused pair inside a sentence (affect verb vs. effect noun, advise vs. advice, loose vs. lose).',
  spl_4: 'Checking strict SSC British English spelling standard (colour, favour, centre, cheque, programme, analyse) vs. US variants.',

  // 6f. Phrasal Verbs & Foreign Phrases (3)
  phr_1: 'Distinguishing subtle particle shifts on the same base verb (put off vs. put out vs. put up with; turn down vs. turn up).',
  phr_2: 'Matching phrasal verb sense and tense/voice fit directly into sentence blanks ("give up", "fall through", "look into").',
  phr_3: 'Testing high-frequency Latin/French expressions used in legal/formal English (bona fide, status quo, sine die, ad hoc, ex officio).',

  // 7a. Active & Passive Voice (10)
  voi_1: 'Swapping Subject <-> Object cleanly while holding exact TENSE constant (V1/V5 -> is/am/are + V3; V2 -> was/were + V3).',
  voi_2: 'Adding exact passive markers: "being" for continuous tenses and "been" for perfect tenses—omitting "being/been" is the #1 distractor.',
  voi_3: 'Inserting bare "be" cleanly between modal and V3 (must obey -> must be obeyed) without changing tense or dropping the modal.',
  voi_4: 'Converting Who -> By whom / Whom -> Who, keeping auxiliary BEFORE subject in passive questions, and matching Do/Did -> Is/Was.',
  voi_5: 'Handling "Let + obj + be + V3" vs. "You are ordered/requested/advised to..." when imperative has no explicit object or has "Please/Kindly".',
  voi_6: 'Recognizing BOTH valid passives when ditransitive verbs take two objects (person-subject vs. thing-subject with "to/for").',
  voi_7: 'Carrying fixed verb prepositions intact right next to V3 ("laughed at by them", never dropping "at") and testing non-"by" prepositions (known TO, amazed AT).',
  voi_8: 'Omitting vague generic agents ("people", "someone", "police" when obvious) cleanly without inventing wrong agents on reversal.',
  voi_9: 'Spotting the exact active tense behind "is/was/has been/was being + V3" without slipping between Simple Past and Past Perfect.',
  voi_10: 'Recognizing intransitive/non-action verbs (arrive, sleep, die, seem, resemble) that have no direct object and CANNOT be passivized.',

  // 7b. Direct & Indirect Speech (10)
  nar_1: 'Applying reported-speech back-shift (present -> past, past simple -> past perfect), "said to -> told", and adding/preserving "that".',
  nar_2: 'Removing "that" before wh-words, inserting "if/whether" for yes/no questions, and converting inverted question order back to ASSERTIVE (S + V) without "?".',
  nar_3: 'Picking accurate reporting verb (ordered/requested/advised/forbade) + "to + V1" (dropping "please/kindly", and banning "not" with "forbade").',
  nar_4: 'Replacing "Alas/Hurrah/Bravo/What!" with "exclaimed with sorrow/joy/surprise" + "that" declarative clause, and converting "May -> might".',
  nar_5: 'Enforcing past back-shift EXCEPT when reporting verb is present/future OR quote states a universal truth/scientific fact ("earth moves round sun").',
  nar_6: 'Converting all nearness words cleanly (now->then, here->there, this->that, today->that day, tomorrow->next day, ago->before) consistently.',
  nar_7: 'Applying 1-2-3 / SON rule (1st person -> Speaker, 2nd -> Listener, 3rd -> No change) cleanly without losing who "he/him" refers to.',
  nar_8: 'Joining multi-clause direct quotes (statement + question/command) with distinct reporting verbs ("added that ... and asked if...").',
  nar_9: 'Peeling nested dialogue quotes layer by layer while aligning every embedded pronoun and tense step cleanly.',
  nar_10: 'Reversing indirect speech back to exact direct punctuation, present/future tense, question order, and original "here/tomorrow" markers.',

  // 8. Other Usage Questions (9)
  oth_1: 'Selecting exact logical relation (contrast, addition, cause, example) among sentence-joining adverbs (therefore, however, nevertheless).',
  oth_2: 'Auditing all 4 full-sentence options across SVA, tense, negation ("doesn\'t like"), and comparison at once.',
  oth_3: 'Negated question stem trap: spotting the SINGLE FLAWED sentence (e.g. double comparative "more smarter") while skipping 3 clean sentences.',
  oth_4: 'Matching tone, scope, and logical synthesis of preceding lines to select the concluding sentence without introducing brand-new claims.',
  oth_5: 'Classifying simple (1 finite clause), compound (FANBOYS coordinating), and complex (subordinating although/because/which) sentences.',
  oth_6: 'Grouping 3 synonyms/category-mates quickly to isolate the single semantic or tone outlier.',
  oth_7: 'Distinguishing homophone spelling/grammar abuse inside full sentences (loose/lose, stationary/stationery, practice/practise, advice/advise).',
  oth_8: 'Spot-checking "its" (possessive) vs. "it\'s" (it is), semicolon vs. comma-splice joins, and proper-noun capitalization.',
  oth_9: 'Identifying exact functional/part-whole/place relationship (Item : Place :: Item : Place) without reversing left-to-right pair order (occasional Tier 2 pattern).',
};
