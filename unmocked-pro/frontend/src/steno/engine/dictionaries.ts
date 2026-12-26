/**
 * Linguistic & SSC-rule lookup tables used to distinguish:
 * - Acceptable variations (0 mistakes)
 * - Abbreviation/expansion mismatches (1.0 full mistake)
 * - UK vs US spelling variants (0 or 0.5 depending on setting)
 * - Irregular singular/plural forms (0.5 half mistake)
 * - Valid distinct English words / confusables (1.0 substitution vs 0.5 spelling)
 */

export const DOT_ABBREVIATIONS = new Set([
  'mr',
  'mrs',
  'ms',
  'dr',
  'prof',
  'hon',
  'shri',
  'smt',
  'rev',
  'gen',
  'col',
  'lt',
  'capt',
  'maj',
  'st',
  'no',
  'nos',
  'vs',
  'etc',
  'rs',
  'sr',
  'jr',
  'govt',
  'dept',
  'inc',
  'ltd',
  'pvt',
  'co',
  'corp',
  'approx',
  'fig',
  'sec',
  'art',
  'vol',
  'ch',
  'p',
  'pp',
  'viz',
  'i.e',
  'e.g',
  'a.m',
  'p.m',
])

/**
 * Standard SSC-accepted honorifics/expressions that carry 0 penalty.
 * Keys normalize apostrophes and trailing periods.
 */
export const ACCEPTABLE_EQUIVALENT_GROUPS: string[][] = [
  ['honourable', 'honble', 'hon'],
  ['okay', 'ok'],
  ['percent', 'per cent'],
  ['alright', 'all right'],
  ['today', 'to-day'],
  ['tomorrow', 'to-morrow'],
  ['tonight', 'to-night'],
]

/**
 * Unauthorized abbreviation <-> full word pairs.
 * Per SSC guidelines, substituting an abbreviation for a dictated full word
 * (or expanding an abbreviation) counts as a Full Mistake (1.0).
 */
export const ABBREVIATION_PAIRS: [string, string[]][] = [
  ['dr', ['doctor']],
  ['mr', ['mister']],
  ['govt', ['government']],
  ['dept', ['department']],
  ['min', ['minimum', 'minister', 'minute']],
  ['max', ['maximum']],
  ['approx', ['approximately', 'approximate']],
  ['intl', ['international']],
  ['natl', ['national']],
  ['assoc', ['association']],
  ['sec', ['secretary', 'section', 'second']],
  ['pres', ['president']],
  ['jan', ['january']],
  ['feb', ['february']],
  ['mar', ['march']],
  ['apr', ['april']],
  ['aug', ['august']],
  ['sept', ['september']],
  ['sep', ['september']],
  ['oct', ['october']],
  ['nov', ['november']],
  ['dec', ['december']],
  ['mon', ['monday']],
  ['tue', ['tuesday']],
  ['wed', ['wednesday']],
  ['thu', ['thursday']],
  ['fri', ['friday']],
  ['sat', ['saturday']],
  ['sun', ['sunday']],
  ['etc', ['etcetera']],
  ['viz', ['namely']],
  ['vs', ['versus']],
  ['no', ['number']],
  ['ltd', ['limited']],
  ['pvt', ['private']],
  ['co', ['company']],
  ['corp', ['corporation']],
  ['univ', ['university']],
  ['prof', ['professor']],
  ['gen', ['general']],
  ['col', ['colonel']],
  ['capt', ['captain']],
  ['lt', ['lieutenant']],
  ['maj', ['major']],
  ['sr', ['senior']],
  ['jr', ['junior']],
  ['rs', ['rupees', 'rupee']],
  ['km', ['kilometre', 'kilometres', 'kilometer', 'kilometers']],
  ['kg', ['kilogram', 'kilograms']],
  ['cm', ['centimetre', 'centimetres', 'centimeter', 'centimeters']],
  ['mm', ['millimetre', 'millimetres', 'millimeter', 'millimeters']],
  ['info', ['information']],
  ['org', ['organisation', 'organization']],
  ['admin', ['administration']],
  ['rep', ['representative']],
  ['mp', ['member of parliament']],
  ['pm', ['prime minister']],
  ['cm', ['chief minister']],
]

export const UK_US_PAIRS: [string, string][] = [
  ['colour', 'color'],
  ['colours', 'colors'],
  ['honour', 'honor'],
  ['honours', 'honors'],
  ['favour', 'favor'],
  ['favours', 'favors'],
  ['favourable', 'favorable'],
  ['labour', 'labor'],
  ['labours', 'labors'],
  ['neighbour', 'neighbor'],
  ['neighbours', 'neighbors'],
  ['behaviour', 'behavior'],
  ['endeavour', 'endeavor'],
  ['centre', 'center'],
  ['centres', 'centers'],
  ['centred', 'centered'],
  ['metre', 'meter'],
  ['metres', 'meters'],
  ['kilometre', 'kilometer'],
  ['kilometres', 'kilometers'],
  ['litre', 'liter'],
  ['litres', 'liters'],
  ['theatre', 'theater'],
  ['programme', 'program'],
  ['programmes', 'programs'],
  ['organise', 'organize'],
  ['organised', 'organized'],
  ['organising', 'organizing'],
  ['organisation', 'organization'],
  ['organisations', 'organizations'],
  ['realise', 'realize'],
  ['realised', 'realized'],
  ['recognise', 'recognize'],
  ['recognised', 'recognized'],
  ['analyse', 'analyze'],
  ['analysed', 'analyzed'],
  ['emphasise', 'emphasize'],
  ['emphasised', 'emphasized'],
  ['civilisation', 'civilization'],
  ['modernisation', 'modernization'],
  ['industrialisation', 'industrialization'],
  ['globalisation', 'globalization'],
  ['privatisation', 'privatization'],
  ['defence', 'defense'],
  ['offence', 'offense'],
  ['licence', 'license'],
  ['practice', 'practise'],
  ['travelling', 'traveling'],
  ['travelled', 'traveled'],
  ['cancelled', 'canceled'],
  ['counsellor', 'counselor'],
  ['catalogue', 'catalog'],
  ['dialogue', 'dialog'],
  ['cheque', 'check'],
  ['grey', 'gray'],
  ['judgement', 'judgment'],
  ['acknowledgement', 'acknowledgment'],
  ['fulfil', 'fulfill'],
  ['fulfilled', 'fulfilled'],
  ['enrol', 'enroll'],
  ['skilful', 'skillful'],
  ['toward', 'towards'],
  ['amongst', 'among'],
  ['whilst', 'while'],
  ['jewellery', 'jewelry'],
  ['plough', 'plow'],
  ['tyre', 'tire'],
  ['kerb', 'curb'],
  ['storey', 'story'],
  ['humour', 'humor'],
  ['rumour', 'rumor'],
  ['vigour', 'vigor'],
  ['rigour', 'rigor'],
  ['splendour', 'splendor'],
  ['valour', 'valor'],
  ['manoeuvre', 'maneuver'],
  ['paediatric', 'pediatric'],
  ['encyclopaedia', 'encyclopedia'],
  ['ageing', 'aging'],
  ['draft', 'draught'],
]

export const IRREGULAR_PLURALS: [string, string][] = [
  ['man', 'men'],
  ['woman', 'women'],
  ['child', 'children'],
  ['person', 'people'],
  ['foot', 'feet'],
  ['tooth', 'teeth'],
  ['mouse', 'mice'],
  ['goose', 'geese'],
  ['ox', 'oxen'],
  ['criterion', 'criteria'],
  ['phenomenon', 'phenomena'],
  ['analysis', 'analyses'],
  ['basis', 'bases'],
  ['crisis', 'crises'],
  ['thesis', 'theses'],
  ['diagnosis', 'diagnoses'],
  ['axis', 'axes'],
  ['datum', 'data'],
  ['medium', 'media'],
  ['memorandum', 'memoranda'],
  ['curriculum', 'curricula'],
  ['index', 'indices'],
  ['appendix', 'appendices'],
  ['stimulus', 'stimuli'],
  ['focus', 'foci'],
  ['radius', 'radii'],
  ['syllabus', 'syllabi'],
  ['formula', 'formulae'],
]

/**
 * Words ending in 's' that must NOT be stripped to form a fake singular-plural pair
 * (e.g. 'has' vs 'ha', 'was' vs 'wa', 'this' vs 'thi', 'its' vs 'it' - note 'its'/'it' is handled separately).
 */
export const NON_PLURAL_S_WORDS = new Set([
  'as', 'is', 'was', 'has', 'his', 'this', 'thus', 'yes', 'us', 'bus', 'gas',
  'plus', 'less', 'ness', 'miss', 'loss', 'pass', 'mass', 'boss', 'toss',
  'across', 'always', 'perhaps', 'towards', 'against', 'besides', 'whereas',
  'sometimes', 'series', 'species', 'news', 'means', 'politics', 'economics',
  'statistics', 'mathematics', 'physics', 'ethics', 'its', 'ours', 'yours',
  'theirs', 'hers', 'ourselves', 'themselves', 'himself', 'herself', 'itself',
])

/**
 * Confusable word groups: if master and typed belong to the same group (or are both
 * known distinct English words), replacing one with the other is a Substitution (1.0)
 * rather than a Spelling Error (0.5).
 */
export const CONFUSABLE_GROUPS: string[][] = [
  ['affect', 'effect'],
  ['accept', 'except'],
  ['access', 'excess'],
  ['adapt', 'adopt', 'adept'],
  ['advice', 'advise'],
  ['allude', 'elude'],
  ['altar', 'alter'],
  ['amend', 'emend'],
  ['angel', 'angle'],
  ['apposite', 'opposite'],
  ['assent', 'ascent'],
  ['bare', 'bear'],
  ['birth', 'berth'],
  ['board', 'bored'],
  ['brake', 'break'],
  ['breath', 'breathe'],
  ['bridal', 'bridle'],
  ['buy', 'by', 'bye'],
  ['canvas', 'canvass'],
  ['capital', 'capitol'],
  ['cast', 'caste', 'cost'],
  ['cease', 'seize'],
  ['censure', 'censor'],
  ['cite', 'site', 'sight'],
  ['coarse', 'course'],
  ['collision', 'collusion'],
  ['complement', 'compliment'],
  ['confidant', 'confident'],
  ['continual', 'continuous'],
  ['corporeal', 'corporal'],
  ['council', 'counsel'],
  ['credible', 'creditable'],
  ['dairy', 'diary'],
  ['decent', 'descent', 'dissent'],
  ['defer', 'differ'],
  ['defuse', 'diffuse'],
  ['desert', 'dessert'],
  ['device', 'devise'],
  ['die', 'dye'],
  ['discreet', 'discrete'],
  ['disease', 'decease'],
  ['dual', 'duel'],
  ['eligible', 'illegible'],
  ['elicit', 'illicit'],
  ['eminent', 'imminent'],
  ['ensure', 'insure', 'assure'],
  ['envelop', 'envelope'],
  ['fair', 'fare'],
  ['farther', 'further'],
  ['flour', 'flower'],
  ['for', 'four', 'fore'],
  ['form', 'from', 'firm'],
  ['forth', 'fourth'],
  ['grate', 'great'],
  ['heal', 'heel'],
  ['hear', 'here'],
  ['hole', 'whole'],
  ['human', 'humane'],
  ['idle', 'idol', 'ideal'],
  ['imply', 'infer'],
  ['industrial', 'industrious'],
  ['judicial', 'judicious'],
  ['knew', 'new'],
  ['knight', 'night'],
  ['know', 'no', 'now'],
  ['later', 'latter'],
  ['lead', 'led'],
  ['lessen', 'lesson'],
  ['loose', 'lose'],
  ['made', 'maid'],
  ['mail', 'male'],
  ['main', 'mane'],
  ['manner', 'manor'],
  ['marital', 'martial'],
  ['meat', 'meet'],
  ['medal', 'meddle'],
  ['minor', 'miner'],
  ['moral', 'morale'],
  ['morning', 'mourning'],
  ['naval', 'navel'],
  ['ordinance', 'ordnance'],
  ['pair', 'pare', 'pear'],
  ['passed', 'past'],
  ['peace', 'piece'],
  ['peak', 'peek', 'pique'],
  ['personal', 'personnel'],
  ['plain', 'plane'],
  ['policy', 'police', 'polite'],
  ['poor', 'pour'],
  ['populace', 'populous'],
  ['pray', 'prey'],
  ['precede', 'proceed'],
  ['prescribe', 'proscribe'],
  ['principal', 'principle'],
  ['profit', 'prophet'],
  ['quiet', 'quite', 'quit'],
  ['rain', 'reign', 'rein'],
  ['raise', 'raze', 'rise'],
  ['read', 'red'],
  ['right', 'rite', 'write'],
  ['role', 'roll'],
  ['root', 'route'],
  ['sail', 'sale'],
  ['scene', 'seen'],
  ['seam', 'seem'],
  ['sense', 'since'],
  ['sole', 'soul'],
  ['some', 'sum', 'same'],
  ['son', 'sun'],
  ['stair', 'stare'],
  ['stake', 'steak'],
  ['stationary', 'stationery'],
  ['statue', 'statute', 'stature'],
  ['steal', 'steel'],
  ['suite', 'sweet'],
  ['tail', 'tale'],
  ['than', 'then'],
  ['their', 'there', "they're"],
  ['threw', 'through', 'though', 'thought'],
  ['throne', 'thrown'],
  ['to', 'too', 'two'],
  ['toe', 'tow'],
  ['urban', 'urbane'],
  ['vain', 'vane', 'vein'],
  ['vary', 'very'],
  ['waist', 'waste'],
  ['wait', 'weight'],
  ['waive', 'wave'],
  ['ware', 'wear', 'where', 'were'],
  ['way', 'weigh', 'why'],
  ['weak', 'week'],
  ['weather', 'whether'],
  ['which', 'witch'],
  ['whose', "who's"],
  ['wood', 'would'],
  ['word', 'work'],
  ['your', "you're"],
  ['in', 'on', 'an', 'at', 'it', 'is', 'as', 'of', 'or', 'do', 'go', 'so', 'be', 'my', 'we', 'he', 'me', 'up', 'us'],
  ['and', 'end', 'are', 'our', 'out', 'off', 'one', 'won', 'own'],
  ['this', 'that', 'these', 'those', 'they', 'them', 'the', 'she', 'her', 'his'],
  ['had', 'has', 'have', 'was', 'war', 'way', 'may', 'can', 'con', 'not', 'nor'],
  ['get', 'got', 'give', 'gave', 'take', 'took', 'make', 'made', 'come', 'came'],
  ['will', 'well', 'wall', 'shall', 'should', 'could', 'would'],
  ['want', 'went', 'what', 'when', 'with', 'within', 'without'],
  ['most', 'must', 'more', 'much', 'many', 'any', 'some', 'such'],
  ['live', 'life', 'line', 'time', 'part', 'past', 'post', 'plan', 'play'],
  ['matter', 'master', 'member', 'number', 'person', 'prison', 'reason', 'season'],
  ['office', 'officer', 'county', 'country', 'public', 'publish', 'report', 'resort'],
  ['major', 'mayor', 'nation', 'notion', 'action', 'active', 'social', 'special'],
  ['local', 'legal', 'house', 'horse', 'power', 'paper', 'price', 'prize'],
  ['state', 'start', 'order', 'other', 'point', 'print', 'hard', 'hand', 'land', 'mind', 'find'],
]

/**
 * Compact core English lexicon of ~1,200 common valid words frequently appearing in
 * parliamentary, economic, judicial, and administrative SSC passages.
 * If a typed word exists in this lexicon and differs from master word, it indicates
 * a different valid word was typed (Substitution 1.0) rather than a typo (Spelling 0.5).
 */
const COMMON_ENGLISH_WORDS_RAW = `
a about above accept according account across act action active activity actual actually add added addition
additional address administration admit adopted advance advantage advice advise affair affairs affect
after again against age agency agenda ago agree agreed agreement ahead aid aim air all allow allowed
almost alone along already also although always among amount an analysis and another answer any anyone
anything apart appeal appear appeared approach appropriate approval approve area areas argue argument arise
around arrange arrangement article articles as ask asked aspect aspects assembly assess assessment asset
assets assist assistance associate associated association assume ensure assure at attach attack attempt
attend attention attitude attract authority authorize available average avoid award aware away
back bad balance ban bank banks base based basic basically basis be bear became because become becomes
becoming been before began begin beginning behalf behind being belief believe below benefit benefits best
better between beyond big bill billion bills bit black block blood board body book books border born both
bottom bound box boy branch brand break brief bright bring brings broad broke broken brother brought
budget build building built burden bureau business but buy by
cabinet call called calling came campaign can cannot capacity capital card care career careful carefully
carry carried case cases cash cast cause caused causes cease central centre center century certain
certainly chain chair chairman challenge challenges chance change changed changes channel chapter charge
charges check checks chief child children choice choose chose chosen church circle citizen citizens city
civil claim claimed claims class clean clear clearly client climate close closed closely closer club
coach coal coast code cold collect collection college colour color combine combined come comes coming
command comment comments commission commissioner commit commitment committee common commonly communicate
communication community company compare compared comparison compel complete completely complex comply
component components compose composition comprehensive computer concede concentrate concept concern
concerned concerning conclude conclusion condition conditions conduct conference confidence confirm
conflict conform confront congress connect connected connection conscious consensus consent consequence
consequences consider considerable considerably considered considering consist consistent constant
constantly constitute constitution constitutional construct construction consult consultation consumer
consumption contact contain contained contains contemporary content contest context continue continued
continues continuing continuous contract contrast contribute contribution control controlled controversial
controversy convention conventional conversation convert convince cope copy core corner corporate
corporation correct correctly cost costs could council counsel count counter country countries county
couple courage course court courts cover covered covers create created creates creation creative credit
crime criminal crisis criteria criterion critical criticism criticize crop crops cross crowd crucial
cultural culture cup current currently custom customer cut cuts
daily damage danger dangerous dark data date dated daughter day days dead deal dealing deals dealt dear
death debate debt decade decades decide decided decision decisions declare declared decline declined
decrease dedicate deep deeply defeat defend defence defense deficit define defined definite definitely
degree delay delete deliberate deliberately deliver delivered delivery demand demands democracy democratic
demonstrate demonstrated denial deny department departments depend dependent depends deposit depression
depth deputy derive describe described description deserve design designed designer desire desk despite
destroy detail detailed details detect determine determined develop developed developing development
devices device devote dialogue diary did die died differ difference differences different differently
difficult difficulty digital dimension direct directed direction directly director directors dirty
disagree disappear disappoint disaster discipline disclose discover discovered discovery discuss discussed
discussion disease dismiss disorder display dispute distance distinct distinction distribute distribution
district disturb diverse diversity divide divided division do doctor document documents does doing dollar
dollars domestic dominant dominate done door doors double doubt down draft drag drama dramatic draw drawn
dream dress drink drive driven driver drop dropped drug drugs dry due during dust duty
each eager ear earlier early earn earned earnings earth ease easily east eastern easy eat economic
economics economy edge edit edition editor educate education educational effect effective effectively
effects efficiency efficient effort efforts eight either elect elected election elections electric
electricity electronic element elements elevate eleven eliminate else elsewhere embark embrace emerge
emergency emission emotion emphasis emphasize employ employee employees employer employment empty enable
enacted enclose encounter encourage encouraged end ended ending endless endorse enemy energy enforce
enforcement engage engaged engine engineer engineering enhance enjoy enormous enough enquire enquiry
enroll ensure enter entered enterprise entertainment entire entirely entitle entity entrance entry
environment environmental equal equally equip equipment equivalent era error errors escape especially
essential essentially establish established establishment estate estimate estimated etc eternal ethic
ethics evaluate evaluation even evening event events eventually ever every everybody everyday everyone
everything everywhere evidence evident evil evolve exact exactly examine examined example exceed
excellent except exception excess exchange excite excitement exclude exclusive excuse execute executive
exercise exert exist existence existing expand expansion expect expectation expected expenditure expense
expenses expensive experience experienced experiment expert experts explain explained explanation explicit
exploit explore export exports expose express expressed expression extend extended extension extensive
extent external extra extraordinary extreme extremely eye eyes
face faced faces facility facilities fact factor factors factory facts fail failed failure fair fairly
faith fall fallen false familiar family famous fan far farm farmer farmers fashion fast fat father
fault favour favor favourable fear feasible feature features federal fee feed feel feeling feels feet
fell fellow felt female fence festival few fewer field fields fifteen fifth fifty fight figure figures
file filed fill filled film final finally finance financial find finding findings fine finger finish
finished fire firm firms first fiscal fish fit five fix fixed flag flat flight floor flow flower fly
focus focused fold follow followed following follows food foot football for force forced forces foreign
forest forever forget forgive form formal format formed former forms formula forth fortune forty forward
found foundation founded founder four fourth frame framework free freedom freely freeze french frequent
frequently fresh friend friendly friends friendship from front fruit frustrate fuel full fully fun
function functions fund fundamental funding funds funny further furthermore future
gain gained gallery game games gap garden gas gate gather gathered gave general generally generate
generated generation generous gentle gentleman genuine get gets getting giant gift girl girls give
given gives giving glad glass global glory go goal goals god goes going gold gone good goods got govern
government governments governor grab grace grade gradual gradually graduate grain grand grant granted
grants graph grasp grass grateful grave great greater greatest greatly green grew ground grounds group
groups grow growing grown growth guarantee guard guess guest guide guideline guidelines guilty gun guy
habit had hair half hall hand handed handle handled hands hang happen happened happens happy hard
hardly harm harmony harsh has hat hate have having he head headed heading health healthy hear heard
hearing heart heat heaven heavily heavy height held hell hello help helped helpful helping hence her
here heritage hero herself hesitate hidden hide high higher highest highlight highly highway hill him
himself hint hire his historian historic historical history hit hold holder holding holds hole holiday
home honest honour honor honourable hope hoped hopeful hopefully horizon horror horse hospital host
hot hotel hour hours house household houses how however huge human humane humanity humour humor hundred
hundreds hung hungry hunt hurry hurt husband
i ice idea ideal ideas identical identify identity if ignore ill illegal illness illustrate image
images imagine immediate immediately immense impact implement implementation implication imply import
importance important impose impossible impress impression improve improved improvement in incentive
incident include included includes including income incorporate increase increased increasing
increasingly incredible indeed independent index india indian indicate indicated indication individual
individuals industrial industry inevitable inevitably infant inflation influence inform informal
information infrastructure ingredient initial initially initiative inject injure injury inner innocent
input inquiry inside insight insist inspect inspection inspire install instance instant instead
institution institutional institutions instruct instruction instrument instruments insufficient insure
insurance intact integrate integration integrity intellect intellectual intelligence intelligent intend
intended intense intensive intent intention interact interaction interest interested interesting internal
international internet interpret interpretation interrupt interval intervene intervention interview into
introduce introduced introduction invade invalid invasion invest investigate investigation investment
investor investors invite invited involve involved involvement iron is island issue issued issues it its
itself
jail january job jobs join joined joint joke journal journalist journey joy judge judgement judgment
judicial july jump june junior jurisdiction just justice justify
keen keep keeps kept key kick kid kids kill killed kind kindly king kingdom kitchen knee knew knife
knock know knowing knowledge known knows
label labour labor lack lacked lady laid lake land landed landing landscape language large largely larger
largest last late lately later latest latter laugh launch launched law laws lawyer lay layer lead leader
leaders leadership leading leads leaf league lean learn learned learning least leather leave leaves led
left leg legal legislation legislative legislature legitimate leisure lend length less lessen lesson let
letter letters level levels liberal liberty library licence license lie life lift light like likely
limit limitation limited limits line lines link linked links lip liquid list listed listen literally
literary literature little live lived lives living load loan loans local locate located location lock
log logic logical lone long longer look looked looking looks loose lose loss lost lot lots loud love
lovely low lower loyal luck lucky lunch
machine machinery mad made magazine magic mail main mainly maintain maintained maintenance major majority
make makes making male man manage managed management manager mandate manner manual manufacture many map
march margin mark marked market marketing markets marriage married marry mass massive master match mate
material materials math matter matters mature maximum may maybe mayor me meal mean meaning means meant
measure measured measurement measures meat mechanism media medical medicine medium meet meeting meetings
member members membership memory men mental mention mentioned menu mere merely merit message messages
metal meter method methods middle might mild mile miles military milk million millions mind minds mine
mineral minimal minimum minister ministry minor minority minute minutes miracle mirror miss missed
mission mistake mistakes mix mixed mixture mobile mode model models moderate modern modest modify
moment moments money monitor month monthly months mood moon moral morale more moreover morning mortal
most mostly mother motion motivate motive motor mount mountain mouse mouth move moved movement moves
moving much multiple murder muscle museum music must mutual my myself mystery
nail naked name named namely names narrow nation national nations native natural naturally nature naval
near nearby nearly neat necessary necessity neck need needed needs negative neglect negotiate
negotiation neighbour neighbor neighbourhood neither nerve nervous net network neutral never
nevertheless new newly news newspaper next nice night nine ninety no nobody nod noise nominal none
nonetheless noon nor norm normal normally north northern nose not note noted notes nothing notice
noticed notion novel now nowhere nuclear number numbers numerous nurse nut
object objection objective obligation observe observed obtain obtained obvious obviously occasion
occasional occasionally occupation occupy occur occurred occurrence ocean october odd odds of off
offence offense offend offer offered offering office officer officers official officials often oil
okay old older omit omitted on once one ongoing online only onto open opened opening operate operated
operating operation operational operations operator opinion opponent opportunity oppose opposed opposite
opposition opt option options or oral orange order ordered orders ordinary organ organic organisation
organization organize organized origin original originally other others otherwise ought our ours
ourselves out outcome outcomes outer outlet outline output outside outstanding over overall overcome
overlook overnight oversee owe owing own owned owner ownership
pace pack package page pages paid pain painful paint pair palace pale panel panic paper papers parent
parents park parliament parliamentary part partial partially participant participate participation
particular particularly partly partner partnership parts party pass passage passed passenger passion
past pat path patient pattern pause pay payment payments peace peaceful peak peer pen penalty pending
people per perceive percent percentage perception perfect perfectly perform performance perhaps period
permanent permission permit permitted person personal personality personally personnel perspective
persuade phase phenomenon philosophy phone photo photograph phrase physical physically piano pick picked
picture pictures piece pile pilot pin pink pioneer pipe pitch place placed places plain plan plane planet
planned planning plans plant plants plastic plate platform play played player players playing please
pleased pleasure plenty plot plus pocket poem poet poetry point pointed points pole police policies
policy polish polite political politician politicians politics poll polls pollution pool poor pop popular
population port portion pose position positive possess possession possibility possible possibly post
potential potentially pound pour poverty power powerful practical practically practice practise praise
pray prayer precede precedent precise precisely predict prefer preference pregnant prepare prepared
presence present presentation preserve president presidential press pressure presumably pretend pretty
prevail prevent previous previously price prices pride primary prime primitive prince principal principle
principles print prior priority prison prisoner private privilege prize probable probably problem
problems procedure procedures proceed process processes produce produced producer produces product
production productive productivity profession professional professor profile profit profits program
programme programmes progress progressive prohibit project projection projects prominent promise promised
promote promoted promotion prompt proof proper properly property proportion proposal propose proposed
prospect protect protection protein protest proud prove proved provide provided provides provision
provisions provoke public publication publicity publish published pull pulled pump punch punish
punishment purchase pure purely purpose purposes pursue push pushed put puts putting
qualification qualify quality quantity quarter queen question questions quick quickly quiet quietly
quit quite quote
race racial radar radical radio rail railway rain raise raised rally ran random range rank rapid rapidly
rare rarely rate rates rather ratio rational raw reach reached react reaction read reader reading ready
real realistic reality realize realise really realm rear reason reasonable reasonably reasons rebel
rebuild recall receive received recent recently reception recession recognition recognize recognise
recommend recommendation record recorded records recover recovery recruit red reduce reduced reduction
refer reference referred reflect reflection reform refuse refused regard regarding regardless regime region
regional register registered regret regular regularly regulate regulation regulations reinforce reject
rejected relate related relation relations relationship relationships relative relatively relax release
released relevant reliable relief religion religious rely remain remained remaining remains remark
remarkable remarks remember remind remote removal remove removed render renew rent repair repeat
repeated replace replaced replacement reply report reported reporter reports represent representation
representative representatives republic republican reputation request require required requirement
requirements research reserve reserved resident residents resign resist resistance resolution resolve
resolved resort resource resources respect respective respectively respond response responsibility
responsible rest restaurant restore restrain restrict restriction result resulted results resume retail
retain retire retirement retreat return returned reveal revealed revenue reverse review revise
revolution revolutionary reward rhythm rice rich rid ride rider ridge right rights rigid ring rise
risk risks rival river road roads rob rock role roll rolled roman roof room rooms root roots rope rose
rough roughly round route routine row royal rub rubber rude ruin rule ruled rules run running runs rural
rush russian
sacred sad safe safely safety said sail sake salary sale sales salt same sample sanction sand satellite
satisfy sauce save saved saving savings saw say saying says scale scan scandal scared scene schedule
scheme scholar school schools science scientific scientist scientists scope score screen script sea
seal search season seat second secondary secret secretary section sections sector secure security see
seed seek seeking seem seemed seems seen seize select selection self sell senate senator send sending
senior sense sensitive sentence separate separated sequence series serious seriously servant serve served
service services session set sets setting settle settlement seven several severe severely sex sexual
shade shadow shake shall shallow shame shape share shared shares sharp she sheep sheer sheet shelf
shell shelter shift shine ship shirt shock shoe shoot shop shore short shortage shortly shot should
shoulder shout show showed shown shows shut sick side sides sight sign signal signature significance
significant significantly silence silent silver similar similarly simple simply sin since sing single
sink sir sister sit site sites sitting situation six sixteen sixty size skill skills skin sky slave sleep
slice slide slight slightly slip slow slowly small smart smell smile smoke smooth snap snow so social
society soft software soil solar sold soldier soldiers sole solely solid solution solve solved some
somebody somehow someone something sometimes somewhat somewhere son song soon sorry sort soul sound
sounds source sources south southern space span spare speak speaker speaking special specialist species
specific specifically specify speech speed spend spending spent sphere spin spirit spiritual spite split
spokesman sponsor sport sports spot spread spring square squeeze stable staff stage stair stake stamp
stand standard standards standing stands star stare start started starting starts state stated statement
statements states station statistics status stay stayed steady steal steam steel steep stem step steps
stick stiff still stimulate stock stomach stone stood stop stopped storage store stored stores storm
story straight strain strange stranger strategic strategy stream street strength strengthen stress
stretch strict strictly strike string strip stroke strong strongly structural structure struggle stuck
student students studied studies study stuff stupid style subject subjects submit submitted subsequent
substance substantial substantially substitute subtle succeed success successful successfully such
sudden suddenly suffer suffered sufficient sugar suggest suggested suggestion suicide suit suitable
suite sum summary summer summit sun super superior supply support supported supporter supporters
suppose supposed supreme sure surely surface surgery surprise surprised surrounding survey survive
suspect suspend sustain swallow swear sweep sweet swim swing switch symbol sympathy symptom system
systems
table tables tackle tag tail take taken takes taking tale talent talk talked talking tall tank tap tape
target task tasks taste tax taxes tea teach teacher teachers teaching team teams tear technical
technique technology teenager teeth telephone television tell tells temperature temporary ten tend
tendency tender tennis tension tent term terms terrible territory terror terrorism test tested tests
text than thank thanks that the theatre theater their theirs them theme themselves then theory therapy
there thereby therefore these they thick thin thing things think thinking third thirsty thirteen thirty
this thorough thoroughly those though thought thoughts thousand thousands thread threat threaten three
threw throat through throughout throw thrown thrust thumb thus ticket tide tie tied tight till time
times timing tiny tip tired tissue title to tobacco today toe together told tolerate toll tomorrow ton
tone tongue tonight too took tool tools tooth top topic total totally touch touched tough tour tourist
toward towards tower town trace track trade tradition traditional traffic tragedy trail train trained
training transfer transform transition translate translation transmit transport transportation trap
travel tray treat treated treatment treaty tree trees tremendous trend trends trial trials tribe trick
tried tries trip triumph troop troops trouble truck true truly trust truth try trying tube tune tunnel
turn turned turning turns twelve twenty twice twin two type types typical typically
ugly ultimate ultimately unable uncertain uncle under undergo underlie underlying understand
understanding undertake undertaken undo unemployment unexpected unfair unfold unfortunately unhappy
uniform union unique unit unite united unity universal universe university unknown unless unlike
unlikely unlimited unlock unnecessary unpleasant until unusual up update upgrade upon upper upset
urban urge urgent us usage use used useful user users uses using usual usually utility utilize
vacant vacation vaccine vacuum vague valid validity valley valuable value values van vanish variable
variant variation variety various vary vast vegetable vehicle venture venue verb verbal verdict version
versus very vessel veteran via viable victim victory video view viewed views village violate violation
violence violent virtual virtually virtue virus visible vision visit visited visitor visual vital voice
voices volume voluntary volunteer vote voted voter voters votes vulnerable
wage wages wait waited waiting wake walk walked walking wall walls wander want wanted wants war warm
warn warned warning warrant was wash waste watch watched water wave waves way ways we weak weakness
wealth wealthy weapon weapons wear wearing weather web wedding week weekend weeks weigh weight welcome
welfare well went were west western wet what whatever wheat wheel when whenever where whereas whereby
whether which while whilst whip whisper white who whoever whole wholly whom whose why wide widely
widen widespread widow width wife wild will willing win wind window windows wine wing winner winter
wipe wire wisdom wise wish wished with withdraw within without witness woman women won wonder wonderful
wood wooden wool word words wore work worked worker workers working works workshop world worried worry
worse worst worth worthy would wound wrap write writer writes writing written wrong wrote
yard yeah year years yellow yes yesterday yet yield you young younger your yours yourself youth zero
zone
`

export const COMMON_ENGLISH_WORDS = new Set(
  COMMON_ENGLISH_WORDS_RAW.trim().split(/\s+/),
)
