import { useState, useEffect, useRef } from 'react';
import { BookOpen, Clock, Settings, Users, ArrowRight, Play, ArrowLeft, FileText, CheckCircle2, ChevronRight, Copy, AlertCircle, Edit2, Check, Pause, Trash2, MessageCircle, Send, XCircle } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { socket } from '../socket';
import GlobalRoomReviews from '../components/GlobalRoomReviews';
import useAuthStore from '../store/useAuthStore';
import useChatStore from '../store/useChatStore';
import Tilt from 'react-parallax-tilt';
import { motion } from 'framer-motion';
import { parsePsvQuestions, parseQuizDuelPsv, shuffleQuestionBlocks } from '../utils/questionUtils';

const SECTION_BUCKETS = [
  {
    id: 'computer',
    keys: [
      'computer', 'hardware', 'peripherals', 'software', 'operating system', 'windows',
      'ms office', 'ms word', 'ms excel', 'ms powerpoint', 'access', 'outlook',
      'internet', 'networking', 'sql', 'dbms', 'abbreviations', 'cybersecurity',
      'malware', 'phishing', 'bios', 'cpu',
    ],
    match: /computer/i,
  },
  {
    id: 'quant',
    keys: [
      'quant', 'math', 'numerical', 'arithmetic', 'algebra', 'geom', 'trig', 'mensur',
      'data interp', 'statistics', 'probability', 'number system', 'simplification',
      'percentage', 'ratio', 'average', 'profit', 'interest', 'mixture', 'partnership',
      'time and work', 'speed and distance', 'ages', 'quadratic', 'surds', 'inequalities',
      'remainder', 'triangles', 'circles', '2d figures', '3d solids', 'heights',
    ],
    match: /quant|math|numerical/i,
  },
  { id: 'reasoning', keys: ['reason', 'intelligence', 'puzzle', 'syllog', 'seating', 'coding'], match: /reason|intelligence/i },
  {
    id: 'english',
    keys: [
      'english', 'comprehension', 'reading', 'grammar', 'vocab', 'cloze', 'essay', 'letter',
      'para jumbles', 'voice', 'narration', 'synonym', 'antonym', 'idiom', 'spelling',
      'phrasal', 'error spotting', 'sentence improvement', 'blanks', 'usage',
    ],
    match: /english|essay|letter/i,
  },
  {
    id: 'awareness',
    keys: [
      'awareness', 'general studies', 'polity', 'history', 'geography', 'science',
      'physics', 'chemistry', 'biology', 'economy', 'static', 'gk', 'current affairs',
    ],
    match: /awareness|general studies|\bga\b/i,
  },
];

function classifySectionBucket(subjectName, topicsText = '') {
  const raw = `${subjectName || ''} ${topicsText || ''}`.toLowerCase();
  if (!raw.trim()) return 'general';
  if (/^ga\b|\bga\s*·/i.test(String(subjectName || '').trim())) return 'awareness';
  for (const b of SECTION_BUCKETS) {
    if (b.match.test(subjectName || '') || b.keys.some(k => raw.includes(k))) {
      return b.id;
    }
  }
  return 'general';
}

const VIRTUAL_COMPUTER_SECTION = {
  name: 'Computer Knowledge',
  questions: 20,
  duration: 15,
  topics: [
    'Computer Basics & Classification',
    'Hardware & Peripherals',
    'Software & Programming Basics',
    'Operating Systems (Windows)',
    'MS Word',
    'MS Excel',
    'MS PowerPoint',
    'Internet, Browsers, Email & Networking',
    'Database & SQL Basics',
    'Abbreviations & Terminology',
    'Cybersecurity & IT Awareness',
  ],
};

function getTopicModeSections(bp) {
  const base = Array.isArray(bp?.sections) ? bp.sections : [];
  if (
    bp?.exam_id?.includes('SSC-CGL-T2') &&
    !base.some(sec => /computer/i.test(sec?.name || ''))
  ) {
    return [...base, VIRTUAL_COMPUTER_SECTION];
  }
  return base;
}

function buildDescriptivePrompt({ examName, subjectName, qCount, topicsList, nudgeRemedial }) {
  const isLetter = /letter/i.test(subjectName);
  const isTenMark = /10\s*mark/i.test(subjectName);
  const wordTarget = isLetter || isTenMark ? 150 : 250;

  let prompt = `Act as an expert examiner for the ${examName} exam.\n`;
  if (topicsList.length > 0) {
    prompt += `Generate EXACTLY ${qCount} descriptive questions for section "${subjectName}", distributed evenly across these topics: ${topicsList.join(', ')}.\n`;
  } else {
    prompt += `Generate EXACTLY ${qCount} descriptive questions for "${subjectName}".\n`;
  }
  prompt += `Mirror authentic ${examName} rigor, multi-dimensional depth, and directive verbs (Critically Analyze / Discuss / Evaluate / Formal Format).\n\n`;

  if (nudgeRemedial) {
    prompt += `NUDGE REMEDIAL FOCUS:\n- The student specifically flagged "${nudgeRemedial}" as a weak area. Emphasize conceptual nuance, boundary conditions, and common analytical blind spots on this theme.\n\n`;
  }

  prompt += `CRITICAL INSTRUCTIONS FOR DESCRIPTIVE EXAMS:\n`;
  prompt += `1. SUBJECTIVE ONLY: Do NOT generate multiple-choice options.\n`;
  if (isLetter) {
    prompt += `2. FORMAL LETTER STRUCTURE: Require proper formal letter structure (Sender, Recipient, Subject, Salutation, Body, Sign-off formatted with <br/>) within ~${wordTarget} words.\n`;
  } else {
    prompt += `2. ANALYTICAL DEPTH: Require structured multi-dimensional analysis (Context/Intro, Core Arguments + Constitutional/Economic/Data evidence, Way Forward) calibrated to ~${wordTarget} words per answer.\n`;
  }
  prompt += `3. KEYWORDS FOR LOCAL GRADING (CRITICAL): Think of 2 DIFFERENT VALID ANSWER ANGLES (Primary and Alternate). For each variant, list 10-15 scoring keywords/synonyms mixing core conceptual terms with concrete data points, schemes, articles, or committees. Separate the two keyword sets with the exact string " ::: " in Expected_Keywords (e.g., kw1, kw2 ::: kw3, kw4). Never use "|" inside this column.\n`;
  prompt += `4. MODEL ANSWERS (~${wordTarget} WORDS EACH): Include BOTH variants in Model_Answer using clean HTML: <strong>Primary Answer (~${wordTarget} words)</strong><br/><br/>...<br/><br/><strong>Alternate Answer (~${wordTarget} words)</strong>. Never use Markdown "###" headings inside text.\n\n`;

  prompt += `FORMAT RULES:\n`;
  prompt += `1. Output ONLY raw Pipe-Separated Values (|) rows. No conversational text or markdown code fences (\`\`\`).\n`;
  prompt += `2. DELIMITER SAFETY: Never use "|" or "###" inside Question_Text, Expected_Keywords, or Model_Answer. Never wrap cells in extra double quotes.\n`;
  prompt += `3. Append "###" at the VERY END of EVERY row.\n`;
  prompt += `4. ROW STRUCTURE: Q||[Question_Text]|[Expected_Keywords]|[Detailed_Model_Answer]###\n`;
  prompt += `5. Generate EXACTLY ${qCount} Q rows.\n\n`;
  prompt += `FORMAT HEADERS (Do not change columns):\nRow_Type|Passage_ID|Question_Text|Expected_Keywords|Model_Answer###\n\n`;
  prompt += `EXAMPLE:\nQ||Discuss the impact of digital public infrastructure on financial inclusion in India. (${wordTarget} words)|UPI, Jan Dhan, Aadhaar, last-mile delivery, DBT, JAM trinity ::: fintech, digital literacy, MSME credit, regulatory sandbox, interoperability|<strong>Primary Answer (~${wordTarget} words)</strong><br/><br/>Digital Public Infrastructure (DPI)...<br/><br/><strong>Alternate Answer (~${wordTarget} words)</strong><br/><br/>India's modular fintech stack...###\n\n`;
  return prompt;
}

function getExamSectionGuidance({ examId, secBucket, qCount, subtypeFocus }) {
  const focusText = `${subtypeFocus?.topic || ''} ${subtypeFocus?.type || ''}`.toLowerCase();
  const isDiFocus = /data interpretation|\btables?\b|\bbar graph|\bline graph|\bpie chart|\bmixed chart|\bhistogram|\bcaselet/i.test(focusText);
  const isCaseletFocus = /caselet/i.test(focusText);
  const isRcOrClozeFocus = /reading comprehension|cloze test/i.test(focusText);

  if (secBucket === 'computer') {
    return {
      title: 'SSC CGL TIER 2 COMPUTER KNOWLEDGE RULES:',
      allowDiCharts: false,
      allowPassages: false,
      rules: [
        'Match SSC CGL Tier 2 Module-I Computer Knowledge rigor (20 Qs in 15 min, qualifying cut-off paper).',
        'Test authentic MS Office shortcuts & tools (Word Ctrl+E/J/Format Painter/Mail Merge, Excel $A$1/COUNTA/VLOOKUP/row limits, PowerPoint F5/Shift+F5/transitions), Windows OS shortcuts/file naming rules, CPU/memory hierarchy/units, protocols (SMTP/POP3/IMAP/DNS/HTTP vs HTTPS), network devices, SQL categories (DDL/DML/DCL/TCL & clauses), and cybersecurity/IT Act/Digital India facts.',
        'Include realistic look-alike shortcut and abbreviation traps (Ctrl+E vs Ctrl+C, RAM vs Cache, DELETE vs DROP, phishing vs smishing).',
      ],
    };
  }

  if (examId.includes('UPSC-PRE')) {
    return {
      title: 'UPSC PRELIMS SPECIFIC RULES:',
      allowDiCharts: false,
      allowPassages: false,
      rules: [
        'Mix modern UPSC Prelims formats: "How many of the statements given above is/are correct? (Only one / Only two / All three / None)", Statement-I & Statement-II pairs (testing causal linkage), and classical multi-statement options separated with \\n.',
        'Build conceptual constitutional scenarios, chronological ordering, geographical mapping, environment/species traps, and applied science — avoid rote one-line trivia.',
        'Do NOT generate Data Interpretation (DI) charts or arithmetic puzzles for GS Paper 1.',
      ],
    };
  }

  if (examId.includes('IBPS') || examId.includes('SBI')) {
    const bySection = {
      quant: {
        allowDiCharts: true,
        allowPassages: true,
        rules: [
          qCount >= 10
            ? 'Include at least one linked DI set: 1 D chart -> 5 DQ questions (prefer Missing Table, Mixed DI, or Stacked Bar) OR 1 Caselet P passage -> 5 PQ questions — never generate orphan 1-question charts.'
            : 'Use D/DQ for chart-based DI or P/PQ for Caselet DI sets where relevant.',
          'Mix Quantity I vs Quantity II comparison, Data Sufficiency (Statements I & II separated by \\n), Wrong/Missing Number Series, and multi-stage Arithmetic.',
        ],
      },
      reasoning: {
        allowDiCharts: false,
        allowPassages: true,
        rules: [
          qCount >= 8
            ? 'Group Seating Arrangements, Floor/Box/Scheduling puzzles cleanly using 1 P row -> 5 linked PQ questions. Verify clues yield a single unique arrangement.'
            : 'Use P/PQ for multi-clue puzzles and seating sets; verify a unique arrangement before writing options.',
          'Mix Syllogisms ("Only a few" / "Possibility"), Coded Inequalities wrapped in \\( ... \\), Blood Relations, and Input-Output / Direction Sense separated cleanly with \\n.',
        ],
      },
      english: {
        allowDiCharts: false,
        allowPassages: true,
        rules: [
          qCount >= 8
            ? 'Include 1 P Reading Comprehension or 5-blank Cloze passage followed by linked PQ questions.'
            : 'Use P/PQ if generating Reading Comprehension or Cloze sets.',
          'Mix Para-Jumbles (labeled A, B, C, D with \\n), Word Swap, Phrase Replacement, Connectors, and split-segment Error Spotting (never use "|" inside sentences).',
        ],
      },
      awareness: {
        allowDiCharts: false,
        allowPassages: false,
        rules: [
          'Focus on RBI monetary policy tools, Banking/Financial awareness, priority-sector norms, Union Budget/schemes, and multi-statement traps linking static facts with current policy.',
        ],
      },
    };
    return {
      title: 'BANKING EXAM SPECIFIC RULES:',
      ...(bySection[secBucket] || {
        allowDiCharts: secBucket !== 'awareness',
        allowPassages: true,
        rules: [
          'Use linked D/DQ sets for Data Interpretation and P/PQ sets for puzzles, caselets, or passages.',
          'Keep banking-grade speed traps and statement-sufficiency reasoning sharp.',
        ],
      }),
    };
  }

  if (examId.includes('SSC') || examId.includes('RRB')) {
    const bySection = {
      quant: {
        allowDiCharts: isDiFocus ? !isCaseletFocus : !subtypeFocus?.topic && qCount >= 12 ? true : isDiFocus,
        allowPassages: isCaseletFocus,
        rules: isDiFocus
          ? [
              isCaseletFocus
                ? `Generate Caselet Data Interpretation sets using 1 P row -> 4-5 linked PQ questions matching "${subtypeFocus.type}".`
                : `Generate linked Data Interpretation sets using D rows -> DQ questions specifically matching the chart style "${subtypeFocus.type}" (set JSON "type" accordingly: bar, line, pie, table, stacked_bar, or mixed).`,
              'Keep calculations hand-solvable in ~45-60 seconds per question using clean ratios and percentages.',
            ]
          : [
              'Target authentic SSC/RRB Quant: tricky arithmetic (installments, dishonest dealer, mixture replacement, work efficiency, boats/trains) and Advance Math (algebraic identities, circle/triangle geometry theorems, trigonometry values/heights, 2D/3D mensuration, coordinate geometry, statistics/probability).',
              qCount >= 12 && !subtypeFocus?.type
                ? 'Optionally include 1 compact Data Interpretation D row -> 3-4 DQ questions matching SSC Tier 1/2 style.'
                : 'Keep calculations crisp and trick-driven using clean ratios or Pythagorean triples.',
            ],
      },
      reasoning: {
        allowDiCharts: false,
        allowPassages: false,
        rules: [
          'Test coded mathematical operators, tricky Number/Letter Series, Semantic/Number Analogies, Syllogisms (\\n-separated), Venn/Matrix logic, and unambiguously worded spatial/dice/mirror reasoning.',
          'Do NOT leak Quant geometry calculations or Reading Comprehension passages into Reasoning.',
        ],
      },
      english: {
        allowDiCharts: false,
        allowPassages: isRcOrClozeFocus || (!subtypeFocus?.type && qCount >= 10),
        rules: isRcOrClozeFocus
          ? [
              `Use 1 or more P passage rows (each 120-250 words cleanly matching Tier 2 level) followed by linked PQ questions that specifically test "${subtypeFocus.type}".`,
              'Ensure passage-based stems require genuine comprehension or contextual blank resolution rather than outside trivia.',
            ]
          : [
              'Test split Error Spotting ("(a) ... (b) ... (c) ... (d) No error" without "|"), Active/Passive Voice & Direct/Indirect Narration traps, PQRS Para-Jumbles (\\n-separated), Idioms/Homonyms, and contextual Vocabulary.',
              qCount >= 10 && !subtypeFocus?.type
                ? 'Include 1 P Cloze Test or Reading Comprehension passage -> 4-5 linked PQ questions.'
                : 'Keep grammar/usage traps strictly authentic to SSC CGL/CHSL/Steno.',
            ],
      },
      awareness: {
        allowDiCharts: false,
        allowPassages: false,
        rules: [
          'Focus on Constitutional Articles/Amendments/Schedules, historical chronology, NCERT Physics/Chemistry/Biology concepts, Geography, Economics, and non-trivial Static GK (zero Quant/Geometry).',
        ],
      },
    };
    return {
      title: 'SSC / RRB EXAM SPECIFIC RULES:',
      ...(bySection[secBucket] || {
        allowDiCharts: true,
        allowPassages: false,
        rules: ['Match authentic SSC/RRB Tier rigor, speed-tricks, and non-trivial distractors tailored to this section.'],
      }),
    };
  }

  return {
    title: 'UNIVERSAL EXAM RULES:',
    allowDiCharts: secBucket === 'quant' || secBucket === 'general',
    allowPassages: secBucket !== 'awareness',
    rules: [
      'Adapt question patterns strictly to the target section and exam style.',
      'Use D/DQ for data chart questions and P/PQ when questions share a passage, caselet, or multi-clue puzzle.',
    ],
  };
}

const TiltWrapper = ({ children }) => (
  <Tilt tiltMaxAngleX={2} tiltMaxAngleY={2} glareEnable={true} glareMaxOpacity={0.1} glarePosition="all" scale={1.01} transitionSpeed={1500} tiltReverse={true}>
    {children}
  </Tilt>
);

export default function Dashboard() {
  const navigate = useNavigate();
  const [blueprints, setBlueprints] = useState([]);
  const [pastTests, setPastTests] = useState([]);
  const [savedTests, setSavedTests] = useState([]);
  const [studyRooms, setStudyRooms] = useState([]);
  const [todos, setTodos] = useState([]);
  const [newTodoTitle, setNewTodoTitle] = useState('');
  const [newTodoTag, setNewTodoTag] = useState('');
  const [dailyUpdates, setDailyUpdates] = useState([]);
  const [availableDates, setAvailableDates] = useState([]);
  const [currentDate, setCurrentDate] = useState('');
  const [selectedExamTab, setSelectedExamTab] = useState('');
  const [showDailyCaPanel, setShowDailyCaPanel] = useState(false);
  const [selectedCaType, setSelectedCaType] = useState('all');
  
  const { setActiveRoomCode, clearLobbyMessages } = useChatStore();

  // Wizard State
  const [searchParams, setSearchParams] = useSearchParams();
  const step = parseInt(searchParams.get('step') || '0', 10); // 0 = Home, 1 = Blueprint, 2 = Mode, 3 = Generate & Input, 4 = Ready
  
  const setStep = (newStep) => {
    setSearchParams({ step: newStep.toString() });
  };
  const [selectedBp, setSelectedBp] = useState(null);
  const [testMode, setTestMode] = useState(''); // 'Full', 'Sectional', 'Topic'
  const [targetSubject, setTargetSubject] = useState(''); 
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [customQuestionCount, setCustomQuestionCount] = useState(20);
  const [customDuration, setCustomDuration] = useState(15);
  const [sectionData, setSectionData] = useState({}); // { "Quant": "...", "English": "..." }
  const [parsedTest, setParsedTest] = useState(null);
  const [error, setError] = useState('');
  const [copiedSection, setCopiedSection] = useState(null);
  const [expandedSection, setExpandedSection] = useState(null);
  const [nudgeFocus, setNudgeFocus] = useState(null);
  const [quizDuelTopics, setQuizDuelTopics] = useState('');
  const [quizDuelCount, setQuizDuelCount] = useState(10);
  const [quizDuelData, setQuizDuelData] = useState('');
  const [quizDuelParsed, setQuizDuelParsed] = useState(null);
  
  // Multiplayer State
  const [playMode, setPlayMode] = useState('Solo'); // 'Solo', 'Multiplayer'
  const [friendlyMode, setFriendlyMode] = useState('Real'); // 'Real', 'Friendly'
  const [joinCode, setJoinCode] = useState('');
  const [lobbyData, setLobbyData] = useState(null);
  const [activeRooms, setActiveRooms] = useState([]);
  const [editingNameId, setEditingNameId] = useState(null);
  const [editingNameValue, setEditingNameValue] = useState('');
  const [activeChessRooms, setActiveChessRooms] = useState([]);
  
  // Study Room State
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomDesc, setNewRoomDesc] = useState('');
  const [joinRoomCode, setJoinRoomCode] = useState('');
  
  const authUser = useAuthStore(state => state.user);
  const currentUser = authUser?.email ? authUser : JSON.parse(localStorage.getItem('unmocked_user') || '{}');
  const nudgeHandoffRef = useRef(false);

  const matchNudgeBlueprint = (bps, examParam, stageParam) => {
    if (!Array.isArray(bps) || bps.length === 0) return null;
    const e = String(examParam || '').toLowerCase();
    const s = String(stageParam || '').toLowerCase();
    if (!e || e === 'all') {
      return bps.find(b => b.exam_id === 'SSC-CGL-T2') || bps.find(b => b.options_count > 0) || bps[0];
    }

    if (e === 'ssc_cgl') {
      if (s === 'tier_1') {
        return bps.find(b => b.exam_id === 'SSC-CGL-T1') || bps.find(b => b.exam_id?.includes('SSC-CGL'));
      }
      return bps.find(b => b.exam_id === 'SSC-CGL-T2') || bps.find(b => b.exam_id === 'SSC-CGL-T1') || bps.find(b => b.exam_id?.includes('SSC-CGL'));
    }
    if (e === 'banking') {
      if (s === 'mains') {
        return bps.find(b => b.exam_id === 'IBPS-PO-PRE' || b.exam_id === 'SBI-PO-PRE');
      }
      return bps.find(b => b.exam_id === 'IBPS-PO-PRE') || bps.find(b => /IBPS|SBI/i.test(b.exam_id || b.exam_name || ''));
    }
    return bps.find(b =>
      (b.exam_id || '').toLowerCase().includes(e) ||
      (b.exam_name || '').toLowerCase().includes(e.replace(/_/g, ' '))
    ) || null;
  };

  const matchNudgeSection = (bp, subjectParam, topicParam) => {
    const secs = getTopicModeSections(bp);
    if (secs.length === 0) return null;
    const raw = `${subjectParam || ''} ${topicParam || ''}`.toLowerCase();
    if (!raw.trim()) return secs[0];

    const direct = secs.find(sec => sec.name.toLowerCase() === (subjectParam || '').toLowerCase());
    if (direct) return direct;

    const bucketId = classifySectionBucket(subjectParam, topicParam);
    if (bucketId === 'computer') {
      const compHit = secs.find(sec => /computer/i.test(sec.name));
      if (compHit) return compHit;
      return VIRTUAL_COMPUTER_SECTION;
    }
    const bucket = SECTION_BUCKETS.find(b => b.id === bucketId);
    if (bucket) {
      const hit = secs.find(sec => bucket.match.test(sec.name));
      if (hit) return hit;
    }
    return secs.find(sec => (subjectParam || '').toLowerCase().split(/\s+/).some(w => w.length > 3 && sec.name.toLowerCase().includes(w))) || secs[0];
  };

  useEffect(() => {
    let active = true;
    const loadDashboardForUser = (userObj) => {
      fetchBlueprints();

      if (userObj?.id) {
        fetch(`/api/test-results/${userObj.id}`)
          .then(res => res.json())
          .then(data => setPastTests(data))
          .catch(err => console.error(err));

        fetch(`/api/study-groups/user/${userObj.id}`)
          .then(res => res.json())
          .then(data => setStudyRooms(data))
          .catch(err => console.error(err));

        fetch(`/api/test-session/saved/${userObj.id}`)
          .then(res => res.json())
          .then(data => setSavedTests(Array.isArray(data) ? data : []))
          .catch(err => console.error(err));

        fetch(`/api/todos/${userObj.id}`)
          .then(res => res.json())
          .then(data => setTodos(Array.isArray(data) ? data : []))
          .catch(err => console.error(err));

        if (step === 0) {
          fetch('/api/active-rooms')
            .then(res => res.json())
            .then(data => setActiveRooms(data))
            .catch(err => console.error(err));

          fetch('/api/active-chess-rooms')
            .then(res => res.json())
            .then(data => setActiveChessRooms(data))
            .catch(err => console.error(err));
        }
      }
    };

    if (!currentUser.email) {
      // Recover session seamlessly from shared Nudge HTTP-only session cookie if present
      fetch('/api/nudge/auth/me')
        .then(res => (res.ok ? res.json() : null))
        .then(data => {
          if (!active) return;
          if (data?.user?.email) {
            useAuthStore.getState().setUser(data.user);
            loadDashboardForUser(data.user);
          } else {
            window.location.href = '/';
          }
        })
        .catch(() => {
          if (active) window.location.href = '/';
        });
    } else {
      loadDashboardForUser(currentUser);
    }

    return () => {
      active = false;
    };
  }, [currentUser.email, navigate]);

  useEffect(() => {
    socket.on('roomCreated', (data) => {
      setLobbyData(data);
      setActiveRoomCode(data.code);
      clearLobbyMessages();
      setStep(5);
    });
    
    socket.on('roomJoined', (data) => {
      setLobbyData(data);
      setActiveRoomCode(data.code);
      clearLobbyMessages();
      setStep(5);
    });

    socket.on('lobbyUpdated', (data) => {
      setLobbyData(data);
    });

    socket.on('roomClosed', () => {
      setLobbyData(null);
      setActiveRoomCode(null);
      clearLobbyMessages();
      setStep(0);
      alert('The host has closed the room.');
    });

    socket.on('gameStarted', (room) => {
      localStorage.setItem('active_test_data', JSON.stringify(room.testData));
      localStorage.setItem('multiplayer_room', JSON.stringify(room));
      const sessionId = 'multi-' + room.code;
      localStorage.setItem('current_test_session_id', sessionId);
      navigate('/test/' + sessionId + '?view=instructions');
    });
    
    socket.on('roomError', (err) => {
      setError(err);
    });
    
    return () => {
      socket.off('roomCreated');
      socket.off('roomJoined');
      socket.off('lobbyUpdated');
      socket.off('roomClosed');
      socket.off('gameStarted');
      socket.off('roomError');
    }
  }, []);

  // Safety check: if user refreshes on a later step without an active blueprint, bump them to step 1
  useEffect(() => {
    if (step > 1 && step < 5 && !selectedBp) {
      setSearchParams({ step: '1' });
    }
  }, [step, selectedBp, setSearchParams]);

  useEffect(() => {
    fetch('/api/daily-updates/dates')
      .then(res => res.json())
      .then(dates => {
        if (dates && dates.length > 0) {
          setAvailableDates(dates);
          setCurrentDate(dates[0]); // Default to latest
        }
      })
      .catch(err => console.error('Failed to fetch available dates', err));
  }, []);

  useEffect(() => {
    if (!currentDate) return;
    fetch(`/api/daily-updates?date=${currentDate}`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          const parsed = data
            .map(d => {
              try {
                return JSON.parse(d.content);
              } catch {
                return null;
              }
            })
            .filter(Boolean);
          setDailyUpdates(parsed);
          const names = parsed.map(p => p.exam_name || 'Daily Brief');
          setSelectedExamTab(prevTab => (names.includes(prevTab) ? prevTab : names[0] || ''));
          setSelectedCaType('all');
        } else {
          setDailyUpdates([]);
        }
      })
      .catch(err => console.error('Failed to fetch daily updates', err));
  }, [currentDate]);

  useEffect(() => {
    if (step === 3 && testMode === 'Full' && selectedBp && selectedBp.sections.length > 0) {
      setExpandedSection(selectedBp.sections[0].name);
    } else {
      setExpandedSection(null);
    }
  }, [step, testMode, selectedBp]);

  const fetchBlueprints = async () => {
    try {
      const res = await fetch('/api/blueprints');
      if (res.ok) {
        const bps = await res.json();
        setBlueprints(bps);

        if (!nudgeHandoffRef.current && searchParams.get('from') === 'nudge') {
          nudgeHandoffRef.current = true;
          const examParam = searchParams.get('exam') || '';
          const stageParam = searchParams.get('stage') || '';
          const subjectParam = searchParams.get('subject') || '';
          const topicParam = searchParams.get('topic') || '';
          const typeParam = searchParams.get('type') || '';
          const tagsParam = searchParams.get('tags') || '';
          const formsParam = searchParams.get('forms') || '';
          const tipParam = searchParams.get('tip') || '';

          const matchedBp =
            matchNudgeBlueprint(bps, examParam, stageParam) ||
            (topicParam || subjectParam
              ? bps.find(b => b.options_count > 0) || bps[0]
              : null);
          if (matchedBp) {
            setSelectedBp(matchedBp);
            const matchedSec = matchNudgeSection(matchedBp, subjectParam, topicParam);

            if (topicParam || typeParam) {
              setNudgeFocus({
                exam: examParam,
                stage: stageParam,
                subject: subjectParam,
                topic: topicParam,
                type: typeParam,
                tags: tagsParam ? tagsParam.split(',').map(s => s.trim()).filter(Boolean) : [],
                forms: formsParam ? formsParam.split(' ;; ').map(s => s.trim()).filter(Boolean) : [],
                tip: tipParam,
              });
              const label = topicParam && typeParam ? `${topicParam} — ${typeParam}` : (topicParam || typeParam);
              setTestMode('Topic');
              if (typeParam) {
                setCustomQuestionCount(10);
              }
              if (matchedSec) {
                setTargetSubject(matchedSec.name);
                setCustomDuration(matchedSec.duration || 15);
              }
              setSelectedTopics([label]);
              setSearchParams({ step: '2' }, { replace: true });
            } else if (subjectParam && matchedSec) {
              setNudgeFocus(null);
              setTestMode('Sectional');
              setTargetSubject(matchedSec.name);
              setSearchParams({ step: '2' }, { replace: true });
            }
          }
        }
      }
    } catch (err) { console.error(err); }
  };

  const getTimeAgo = (date) => {
    const seconds = Math.floor((new Date() - date) / 1000);
    if (seconds < 60) return 'just now';
    const mins = Math.floor(seconds / 60);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 30) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  const getExpectedCount = () => {
    if (!selectedBp) return 0;
    if (testMode === 'Sectional' && targetSubject) {
      const sec = selectedBp.sections.find(s => s.name === targetSubject);
      if (sec) return sec.questions;
    }
    if (testMode === 'Topic') {
      return customQuestionCount;
    }
    return selectedBp.sections.reduce((acc, sec) => acc + sec.questions, 0);
  };

  const generatePrompt = (subjectName, qCount) => {
    const examName = selectedBp?.exam_name || 'Exam';
    const examId = selectedBp?.exam_id || '';
    const optionsCount = selectedBp?.options_count !== undefined ? selectedBp.options_count : 4;
    const topicsList = testMode === 'Topic' && selectedTopics.length > 0 ? selectedTopics : [];
    const secBucket = classifySectionBucket(subjectName, topicsList.join(' '));
    const maxOptionLetter = String.fromCharCode(64 + optionsCount);

    const isNudgeMatched =
      testMode === 'Topic' &&
      nudgeFocus &&
      topicsList.some(t =>
        (nudgeFocus.topic && t.toLowerCase().includes(nudgeFocus.topic.toLowerCase())) ||
        (nudgeFocus.type && t.toLowerCase().includes(nudgeFocus.type.toLowerCase()))
      );
    const activeNudgeLabel = isNudgeMatched
      ? [nudgeFocus.topic, nudgeFocus.type].filter(Boolean).join(' — ')
      : '';
    const activeSubtypeFocus = isNudgeMatched ? nudgeFocus : null;

    if (optionsCount === 0) {
      return buildDescriptivePrompt({
        examName,
        subjectName,
        qCount,
        topicsList,
        nudgeRemedial: activeNudgeLabel,
      });
    }

    let prompt = `Act as an expert exam paper setter for the ${examName} exam.\n`;
    if (activeSubtypeFocus?.type) {
      prompt += `Generate EXACTLY ${qCount} multiple-choice questions for "${subjectName}" focused STRICTLY on topic "${activeSubtypeFocus.topic || subjectName}" -> specific subtype "${activeSubtypeFocus.type}".\n`;
    } else if (topicsList.length > 0) {
      prompt += `Generate EXACTLY ${qCount} multiple-choice questions for section "${subjectName}". Cover ALL of these topics: ${topicsList.join(', ')}.\n`;
    } else {
      prompt += `Generate EXACTLY ${qCount} multiple-choice questions for the section "${subjectName}".\n`;
    }
    prompt += `Ensure authentic ${examName} exam patterns, syllabus accuracy, and test-hall rigor.\n\n`;

    prompt += `SOLVE-FIRST VERIFICATION & QUALITY RULES:\n`;
    prompt += `1. SOLVE BEFORE WRITING OPTIONS: Completely solve every math, logic, or puzzle question in your mental scratchpad BEFORE constructing the ${optionsCount} options. Choose clean, hand-calculable numbers (integers, terminating fractions, exact Pythagorean triples, divisible percentages — avoid ugly calculator decimals unless Approximation is tested). Verify every puzzle/seating/syllogism has ONE unique solution and all ${optionsCount} options are mutually distinct.\n`;
    prompt += `2. EXAM DIFFICULTY MIX (${qCount} Qs) & TIME BUDGET:\n`;
    if (activeSubtypeFocus?.tags?.length > 0) {
      const tagSet = new Set(activeSubtypeFocus.tags);
      if (tagSet.has('EASY') && !tagSet.has('HARD')) {
        prompt += `   - Subtype tagged [${activeSubtypeFocus.tags.join(', ')}]: ~60% sub-30s core accuracy drills + ~40% deceptive-trap variants (never slow, tedious arithmetic).\n`;
      } else if (tagSet.has('HARD')) {
        prompt += `   - Subtype tagged [${activeSubtypeFocus.tags.join(', ')}]: ~25% crisp warm-ups + ~50% authentic Tier 2 multi-step/subtle variants + ~25% rank-decider edge cases.\n`;
      } else {
        prompt += `   - Subtype tagged [${activeSubtypeFocus.tags.join(', ')}]: ~30% quick rule recall + ~45% Tier 2 application + ~25% high-craft conceptual edge traps.\n`;
      }
    } else {
      prompt += `   - ~25% Easy-Medium (high-speed concept/formula traps, 25-40s target)\n`;
      prompt += `   - ~50% Medium-Hard (2-step PYQ-grade reasoning/calculations, 45-75s target)\n`;
      prompt += `   - ~25% Hard / Rank-Decider (multi-concept edge cases or nested logic)\n`;
    }
    prompt += `3. TRAP-BASED DISTRACTORS: Build incorrect options from real student errors (sign flips, wrong percentage base, inverse ratios, missing one constraint, partial truths) — avoid absurd or throwaway options.\n`;
    prompt += `4. DIAGNOSTIC EXPLANATIONS (CONCISE): Start with "Solution:" (crisp step-by-step/shortcut), then end with "Why trap fails:" (1 brief sentence on the closest wrong option). Keep explanations compact so long sets never truncate.\n\n`;

    if (topicsList.length > 0 || activeNudgeLabel) {
      prompt += `TOPIC COVERAGE, SUBTYPE ADAPTATION & ANTI-CLICHE RULES:\n`;
      if (activeSubtypeFocus?.type) {
        prompt += `- STRICT SUBTYPE LOCK: ALL ${qCount} questions MUST specifically test "${activeSubtypeFocus.type}" (within "${activeSubtypeFocus.topic || subjectName}"). Do NOT wander into other unrelated subtypes of "${activeSubtypeFocus.topic || subjectName}" — instead vary widely across different sub-cases, wording angles, and traps of "${activeSubtypeFocus.type}".\n`;
        if (activeSubtypeFocus.tags?.length > 0) {
          const hints = [];
          if (activeSubtypeFocus.tags.includes('TRAP')) {
            hints.push('emphasize look-alike traps, sign/base reversals, or grammar-vs-meaning catches and finish Explanations with "Trap Avoided: ..."');
          }
          if (activeSubtypeFocus.tags.includes('CONCEPT')) {
            hints.push('test underlying rule/theorem boundaries rather than blind rote substitution');
          }
          if (activeSubtypeFocus.tags.includes('HARD')) {
            hints.push('include tricky multi-rule combinations or subtle exceptions');
          }
          if (activeSubtypeFocus.tags.includes('EASY')) {
            hints.push('keep mental effort crisp and solvable within exam-hall speed');
          }
          prompt += `- COGNITIVE & TAG CALIBRATION [${activeSubtypeFocus.tags.join(' · ')}]: ${hints.join('; ')}.\n`;
        }
        if (activeSubtypeFocus.forms?.length > 0) {
          prompt += `- ARCHETYPE PATTERNS TO ADAPT (write 100% original fresh questions matching these exact patterns — NEVER copy numbers/sentences verbatim):\n`;
          activeSubtypeFocus.forms.forEach((f, idx) => {
            prompt += `  ${idx + 1}. ${f}\n`;
          });
        }
        if (activeSubtypeFocus.tip) {
          prompt += `- WHAT EXAMINER TESTS / SUBTYPE FOCUS: ${activeSubtypeFocus.tip}\n`;
        }
      } else if (topicsList.length > 0) {
        const approxEach = Math.max(1, Math.round(qCount / topicsList.length));
        prompt += `- Distribute all ${qCount} questions evenly across ALL ${topicsList.length} selected topic(s) (~${approxEach} Qs per topic when multiple apply).\n`;
        if (activeNudgeLabel) {
          prompt += `- NUDGE TARGET FOCUS: Emphasize edge cases and classic trap patterns for "${activeNudgeLabel}" and finish Explanations with "Trap Avoided: ...".\n`;
        }
      }
      prompt += `- ZERO CLONES: Never repeat the same algebraic template or number-swapped clone twice. Vary formats (direct solve, "which is NOT true", statement comparison/sufficiency, error spotting).\n\n`;
    }

    const guidance = getExamSectionGuidance({ examId, secBucket, qCount, subtypeFocus: activeSubtypeFocus });
    prompt += `${guidance.title}\n`;
    for (const rule of guidance.rules) {
      prompt += `- ${rule}\n`;
    }
    prompt += `\n`;

    let ruleIdx = 1;
    prompt += `FORMAT RULES (FOLLOW STRICTLY):\n`;
    prompt += `${ruleIdx++}. OPTIONS & ANSWER: Each question MUST have exactly ${optionsCount} non-empty options, and ONLY ONE option is correct. Correct_Option MUST be ONLY a single uppercase letter (A-${maxOptionLetter}), NEVER "Option A" or answer text.\n`;
    prompt += `${ruleIdx++}. RAW OUTPUT ONLY: Output ONLY raw Pipe-Separated Values (|) rows. Do NOT include intro/outro text, and do NOT wrap in markdown code fences (\`\`\`).\n`;
    prompt += `${ruleIdx++}. DELIMITER SAFETY: "|" is the ONLY column delimiter, and "###" is the ONLY row delimiter.\n`;
    prompt += `   - NEVER use "|" inside any question, passage, option, JSON, or explanation (use \\lvert x \\rvert instead of |x|, use \\(P(A \\mid B)\\) instead of P(A|B), and never use markdown pipe tables).\n`;
    prompt += `   - NEVER use "###" inside text or explanations (ONLY at the very end of every row).\n`;
    prompt += `   - Do NOT wrap cell contents in extra double quotes.\n`;
    prompt += `${ruleIdx++}. MATH, EQUATIONS & INEQUALITIES: Wrap formulas, fractions, roots, and reasoning inequalities in inline LaTeX \\( ... \\) (e.g. \\(\\frac{a}{b}\\), \\(x^2 + y^2\\), \\(A > B \\ge C\\)). Do NOT use $$...$$ display math or leave bare < or > un-wrapped outside \\( ... \\). Write currency as Rs. or USD (never bare $).\n`;
    prompt += `${ruleIdx++}. LINE BREAKS & READABILITY: For Syllogisms, Statements & Conclusions, Data Sufficiency, Blood Relations, Multi-statement questions, Para Jumbles, and Puzzles, ALWAYS separate statements/clues/conclusions with newlines (\\n) inside the cell.\n`;
    prompt += `${ruleIdx++}. ROW DELIMITER: Append "###" at the VERY END of EVERY row.\n`;
    if (guidance.allowPassages) {
      prompt += `${ruleIdx++}. PASSAGES & PUZZLES (P / PQ):\n`;
      prompt += `   - First emit the passage row: P|[Passage_ID]|[Full Passage Text]###\n`;
      prompt += `   - Immediately after, emit linked questions: PQ|[Passage_ID]|[Question_Text]|[Options...]|[Correct_Option]|[Explanation]###\n`;
      prompt += `   - Standalone questions use: Q||[Question_Text]|[Options...]|[Correct_Option]|[Explanation]###\n`;
      prompt += `   - Use unique Passage_IDs (p1, p2, ...). Note: P rows do NOT count toward the ${qCount} questions.\n`;
    } else {
      prompt += `${ruleIdx++}. STANDALONE QUESTIONS: Use Q||[Question_Text]|[Options...]|[Correct_Option]|[Explanation]### for every question row.\n`;
    }
    if (guidance.allowDiCharts) {
      prompt += `${ruleIdx++}. DATA INTERPRETATION (DI) CHARTS (D / DQ):\n`;
      prompt += `   - Emit valid single-line JSON on a D row right before its questions:\n`;
      prompt += `     D|[DI_Set_ID]|{"type":"bar|stacked_bar|line|pie|donut|radar|table|mixed","title":"Chart Title","xLabel":"X Axis","yLabel":"Y Axis","categories":["Cat1",...],"series":[{"name":"S1","values":[v1,...]}]}###\n`;
      prompt += `   - Advanced DI: Use "table" with "?" or "-" for Missing DI; use {"type":"mixed","title":"Combined DI","charts":[{...},{...}]} for Mixed DI; use P/PQ for Caselet DI.\n`;
      prompt += `   - Linked questions use: DQ|[DI_Set_ID]|[Question_Text]|[Options...]|[Correct_Option]|[Explanation]###\n`;
      prompt += `   - Use unique DI_Set_IDs (di1, di2, ...). Note: D rows do NOT count toward the ${qCount} questions.\n`;
    }
    prompt += `${ruleIdx}. EXACT COUNT: Generate EXACTLY ${qCount} question rows (counting Q${guidance.allowPassages ? ', PQ' : ''}${guidance.allowDiCharts ? ', DQ' : ''} rows only).\n`;

    prompt += `\nFORMAT HEADERS (Column order):\n`;
    let headers = ['Row_Type', 'Passage_ID', 'Text_Content'];
    for (let i = 1; i <= optionsCount; i++) headers.push(`Option_${String.fromCharCode(64 + i)}`);
    headers.push('Correct_Option');
    headers.push('Explanation');
    prompt += headers.join('|') + '###\n\n';

    prompt += `EXAMPLE OUTPUT:\n`;
    if (guidance.allowPassages) {
      if (optionsCount === 4) {
        prompt += `P|p1|Digital public infrastructure has transformed last-mile banking across rural regions...###\n`;
        prompt += `PQ|p1|What is the primary driver mentioned in the passage?|Subsidies|Digital public infrastructure|Cash transfers|Tax cuts|B|Solution: The passage directly credits digital public infrastructure. Why trap fails: Cash transfers are an outcome, not the driver.###\n`;
      } else {
        prompt += `P|p1|Seven persons A, B, C, D, E, F, and G sit in a row facing North. B sits third to the left of E...###\n`;
        prompt += `PQ|p1|Who sits at the extreme left end?|A|B|C|D|E|A|Solution: Fixing E leaves only one valid left-end slot for A. Why trap fails: B must have two seats to the left of E.###\n`;
      }
    }
    if (optionsCount === 4) {
      if (examId.includes('UPSC-PRE')) {
        prompt += `Q||Consider the following statements:\n1. The Money Bill can only be introduced in the Lok Sabha.\n2. The Rajya Sabha can amend or reject a Money Bill.\n3. The Speaker's certification on a Money Bill is final.\n\nHow many of the statements given above are correct?|Only one|Only two|All three|None|B|Solution: Statements 1 and 3 are correct under Article 110; Rajya Sabha can only recommend changes within 14 days (2 is false). Why trap fails: Confusing Financial Bill powers leads to choosing All three.###\n`;
      } else {
        prompt += `Q||Statements:\n1. All pens are books.\n2. Some books are pages.\n\nConclusions:\nI. Some pens are pages.\nII. Some books are pens.|Only I follows|Only II follows|Both I and II follow|Neither follows|B|Solution: All A are B directly implies Some B are A (Conclusion II). Why trap fails: No direct link is given between pens and pages (Conclusion I is only a possibility).###\n`;
        prompt += `Q||If \\(x \\neq 0\\) and \\(x + \\frac{1}{x} = 4\\), find \\(x^2 + \\frac{1}{x^2}\\).|12|14|16|18|B|Solution: Squaring gives \\(x^2 + 2 + \\frac{1}{x^2} = 16\\), so \\(16 - 2 = 14\\). Why trap fails: Choosing 18 adds 2 instead of subtracting 2.###\n`;
      }
    } else {
      prompt += `Q||Statements:\n1. All A are B.\n2. Some B are C.\n\nConclusions:\nI. Some A are C.\nII. No A is C.|Only I follows|Only II follows|Either I or II follows|Neither I nor II follows|Both I and II follow|C|Solution: A and C have no definite overlap, forming a complementary Some/No pair. Why trap fails: Picking Neither ignores the either-or complementary condition.###\n`;
    }
    if (guidance.allowDiCharts) {
      if (optionsCount === 4) {
        prompt += `D|di1|{"type":"bar","title":"Sales (in units)","xLabel":"Year","yLabel":"Units","categories":["2021","2022","2023"],"series":[{"name":"Model X","values":[120,150,180]},{"name":"Model Y","values":[90,110,140]}]}###\n`;
        prompt += `DQ|di1|What is the percentage increase in Model X sales from 2021 to 2023?|25%|40%|50%|60%|C|Solution: \\(\\frac{180-120}{120} \\times 100 = 50\\%\\). Why trap fails: Dividing by 180 instead of base year 120 yields 33.3%/~40%.###\n`;
      } else {
        prompt += `D|di1|{"type":"bar","title":"Production (in thousands)","xLabel":"Year","yLabel":"Units","categories":["2020","2021","2022"],"series":[{"name":"Company X","values":[120,135,150]},{"name":"Company Y","values":[100,115,130]}]}###\n`;
        prompt += `DQ|di1|What is the ratio of Company X to Company Y production in 2022?|15:13|13:15|10:9|5:4|15:14|A|Solution: \\(150:130 = 15:13\\). Why trap fails: Option B reverses the order Y:X.###\n`;
      }
    }

    return prompt;
  };

  const copyTextWithFallback = (textToCopy, key) => {
    const fallbackCopy = () => {
      const textArea = document.createElement("textarea");
      textArea.value = textToCopy;
      textArea.style.position = "fixed";
      textArea.style.left = "-999999px";
      textArea.style.top = "-999999px";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand('copy');
      } catch (error) {
        console.error("Failed to copy text: ", error);
      }
      document.body.removeChild(textArea);
    };

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(textToCopy).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
    
    setCopiedSection(key);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const handleCopyPrompt = (subjectName, qCount) => {
    copyTextWithFallback(generatePrompt(subjectName, qCount), subjectName);
  };

  const parseRawCsv = (csvString, optionsCount) => {
    return parsePsvQuestions(csvString, optionsCount);
  };

  const shuffleQuestions = (questions) => {
    return shuffleQuestionBlocks(questions);
  };

  const getSectionPreviewStatus = (rawData, expectedCount) => {
    if (!rawData || !rawData.trim()) return null;
    const optionsCount = selectedBp?.options_count !== undefined ? selectedBp.options_count : 4;
    try {
      const qs = parsePsvQuestions(rawData, optionsCount);
      return {
        ok: qs.length === expectedCount,
        count: qs.length,
        expected: expectedCount,
        error: null
      };
    } catch (err) {
      return {
        ok: false,
        count: 0,
        expected: expectedCount,
        error: err.message
      };
    }
  };

  const handleParseAndValidateAll = () => {
    setError('');
    try {
      const optionsCount = selectedBp.options_count !== undefined ? selectedBp.options_count : 4;
      let finalSections = [];
      let totalParsed = 0;

      if (testMode === 'Full') {
        for (let sec of selectedBp.sections) {
          const rawData = sectionData[sec.name] || '';
          if (!rawData.trim()) throw new Error(`Please provide data for section: ${sec.name}`);
          
          let parsedQs;
          try {
            parsedQs = parseRawCsv(rawData, optionsCount);
          } catch (secErr) {
            throw new Error(`[${sec.name}] ${secErr.message}`);
          }
          parsedQs = shuffleQuestions(parsedQs);
          if (parsedQs.length !== sec.questions) {
             throw new Error(`${sec.name} expects ${sec.questions} questions, but parsed ${parsedQs.length}.`);
          }
          finalSections.push({ ...sec, questions: parsedQs });
          totalParsed += parsedQs.length;
        }
      } else {
        const rawData = sectionData[targetSubject] || '';
        if (!rawData.trim()) throw new Error(`Please provide data for ${targetSubject}`);
        
        const parsedQs = parseRawCsv(rawData, optionsCount);
        const expectedForSec = getExpectedCount();
        if (testMode === 'Sectional' && parsedQs.length !== expectedForSec) {
           throw new Error(`Expected ${expectedForSec} questions, but parsed ${parsedQs.length}.`);
        }
        if (testMode === 'Topic' && parsedQs.length !== customQuestionCount) {
           throw new Error(`Expected ${customQuestionCount} questions, but parsed ${parsedQs.length}.`);
        }
        
        const sectionConfig = { ...(selectedBp.sections.find(s => s.name === targetSubject) || { name: targetSubject, duration: selectedBp.total_duration }) };
        if (testMode === 'Topic') sectionConfig.duration = customDuration;
        finalSections.push({ ...sectionConfig, questions: parsedQs });
        totalParsed += parsedQs.length;
      }

      const finalBlueprint = testMode === 'Topic' 
        ? { ...selectedBp, total_duration: customDuration } 
        : selectedBp;

      setParsedTest({
        test_id: 'test_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
        blueprint: finalBlueprint,
        mode: testMode,
        sections: finalSections,
        totalParsed: totalParsed,
        expectedCount: getExpectedCount()
      });
      if (testMode !== 'Topic') setCustomDuration(finalBlueprint.total_duration || 60);
      setStep(4);

    } catch (err) {
      setError(`Validation Failed: ${err.message}`);
    }
  };

  const handleJoinRoom = (code = joinCode) => {
    const trimmedCode = code.trim();
    if (!trimmedCode) return;
    setError('');
    
    socket.emit('joinRoom', { code: trimmedCode, user: currentUser });
  };

  const handleSaveName = (id) => {
    if (!editingNameValue.trim()) {
      setEditingNameId(null);
      return;
    }
    
    const user = JSON.parse(localStorage.getItem('unmocked_user') || '{}');
    if (user.id === id) {
      user.name = editingNameValue.trim();
      localStorage.setItem('unmocked_user', JSON.stringify(user));
    }
    
    socket.emit('updateName', { code: lobbyData.code, userId: id, newName: editingNameValue.trim() });
    
    setEditingNameId(null);
  };

  const handleLeaveRoom = () => {
    socket.emit('leaveRoom', { code: lobbyData.code, userId: currentUser.id });
    setLobbyData(null);
    setActiveRoomCode(null);
    clearLobbyMessages();
    setStep(0);
  };

  const handleCloseRoom = () => {
    if (window.confirm("Are you sure you want to close this room? Everyone will be kicked.")) {
      socket.emit('closeRoom', { code: lobbyData.code });
      setLobbyData(null);
      setStep(0);
    }
  };

  const handleTransferHost = (targetUserId) => {
    if (window.confirm("Are you sure you want to transfer host privileges to this user?")) {
      socket.emit('transferHost', { code: lobbyData.code, targetUserId });
    }
  };

  const handleCreateStudyRoom = async () => {
    if (!newRoomName.trim()) { setError('Room name is required'); return; }
    try {
      const res = await fetch('/api/study-groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newRoomName, description: newRoomDesc, user_id: currentUser.id })
      });
      if (res.ok) {
        const data = await res.json();
        navigate('/study-room/' + data.group_id);
      } else {
        const err = await res.json();
        setError(err.error);
      }
    } catch (e) { setError('Failed to create study room'); }
  };

  const handleJoinStudyRoom = async () => {
    if (!joinRoomCode.trim()) { setError('Room code is required'); return; }
    try {
      const res = await fetch('/api/study-groups/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ join_code: joinRoomCode, user_id: currentUser.id })
      });
      if (res.ok) {
        const data = await res.json();
        navigate('/study-room/' + data.group_id);
      } else {
        const err = await res.json();
        setError(err.error);
      }
    } catch (e) { setError('Failed to join study room'); }
  };

  const handleLaunchOrHost = () => {
    const finalMode = `${playMode}-${friendlyMode}`; 
    
    let finalTest = parsedTest;
    if (friendlyMode === 'Real' && testMode === 'Topic') {
      finalTest = {
        ...parsedTest,
        blueprint: { ...parsedTest.blueprint, total_duration: customDuration },
        sections: parsedTest.sections.map(sec => ({ ...sec, duration: customDuration }))
      };
    }

    if (playMode === 'Solo') {
      localStorage.setItem('active_test_data', JSON.stringify(finalTest));
      localStorage.setItem('test_game_mode', finalMode);
      const sessionId = 'solo-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5);
      localStorage.setItem('current_test_session_id', sessionId);
      localStorage.removeItem('multiplayer_room');
      navigate('/test/' + sessionId + '?view=instructions');
    } else {
      socket.emit('createRoom', { user: currentUser, testData: finalTest, mode: finalMode });
    }
  };

  const handleAddTodo = () => {
    if (!newTodoTitle.trim()) return;
    fetch('/api/todos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: currentUser.id, title: newTodoTitle, tag: newTodoTag })
    })
      .then(res => res.json())
      .then(data => {
        if (data && data.id) {
          setTodos([data, ...todos]);
          setNewTodoTitle('');
          setNewTodoTag('');
        }
      })
      .catch(console.error);
  };

  const handleToggleTodo = (id, currentStatus) => {
    fetch(`/api/todos/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_completed: !currentStatus })
    }).then(() => {
      setTodos(todos.map(t => t.id === id ? { ...t, is_completed: !currentStatus } : t));
    }).catch(console.error);
  };

  const handleDeleteTodo = (id) => {
    fetch(`/api/todos/${id}`, { method: 'DELETE' })
      .then(() => {
        setTodos(todos.filter(t => t.id !== id));
      })
      .catch(console.error);
  };

  const handleStartMultiplayer = () => {
    if (lobbyData && lobbyData.code) {
      socket.emit('startGame', { code: lobbyData.code });
    }
  };

  const renderWizardTracker = () => {
    if (step === 0 || step > 4) return null;
    const stages = [
      { num: 1, label: 'Select Exam' },
      { num: 2, label: 'Mode' },
      { num: 3, label: 'Generate & Input' },
      { num: 4, label: 'Launch' }
    ];

    return (
      <div style={{ display: 'flex', gap: '16px', marginBottom: '40px', alignItems: 'center', overflowX: 'auto', paddingBottom: '8px' }} className="animate-fade-in">
        {stages.map((st, i) => (
          <div key={st.num} style={{ display: 'flex', alignItems: 'center', gap: '8px', color: step >= st.num ? 'var(--accent-color)' : 'var(--text-secondary)' }}>
            <span style={{ width: '24px', height: '24px', borderRadius: '50%', background: step >= st.num ? 'var(--accent-color)' : 'var(--glass-border)', color: step >= st.num ? '#ffffff' : 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', fontWeight: 'bold' }}>{st.num}</span>
            <span style={{ whiteSpace: 'nowrap', fontSize: '0.9rem' }}>{st.label}</span>
            {i < stages.length - 1 && <ChevronRight size={16} style={{ color: 'var(--text-secondary)', marginLeft: '8px' }} />}
          </div>
        ))}
      </div>
    );
  };

  const renderDataInputBlock = (title, count) => {
    const isExpanded = testMode === 'Full' ? expandedSection === title : true;
    const previewStatus = getSectionPreviewStatus(sectionData[title], count);
    
    return (
      <div key={title} className="glass-panel" style={{ padding: '24px', marginBottom: '16px', transition: 'all 0.3s' }}>
        <div 
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: testMode === 'Full' ? 'pointer' : 'default' }}
          onClick={() => {
            if (testMode === 'Full') setExpandedSection(isExpanded ? null : title);
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <h3 className="geist-pixel" style={{ fontSize: '1.2rem', color: 'var(--text-primary)', margin: 0 }}>{title} ({count} Questions)</h3>
            {previewStatus && (
              previewStatus.error ? (
                <span style={{ fontSize: '0.78rem', padding: '2px 10px', borderRadius: '12px', background: 'rgba(239, 68, 68, 0.15)', color: '#fca5a5', border: '1px solid rgba(239, 68, 68, 0.4)' }}>
                  Parse Issue
                </span>
              ) : previewStatus.ok ? (
                <span style={{ fontSize: '0.78rem', padding: '2px 10px', borderRadius: '12px', background: 'var(--sage-soft)', color: 'var(--sage)', border: '1px solid var(--sage-border)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <CheckCircle2 size={14} /> {previewStatus.count} / {previewStatus.expected} ready
                </span>
              ) : (
                <span style={{ fontSize: '0.78rem', padding: '2px 10px', borderRadius: '12px', background: 'rgba(183, 121, 31, 0.12)', color: '#b7791f', border: '1px solid rgba(183, 121, 31, 0.35)' }}>
                  {previewStatus.count} / {previewStatus.expected} parsed
                </span>
              )
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {isExpanded && (
              <button className="btn btn-primary" onClick={(e) => { e.stopPropagation(); handleCopyPrompt(title, count); }} style={{ padding: '8px 16px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                {copiedSection === title ? <><CheckCircle2 size={16} /> Copied Prompt</> : <><Copy size={16} /> Copy AI Prompt</>}
              </button>
            )}
            {testMode === 'Full' && (
              <ChevronRight size={20} style={{ transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.2s', color: 'var(--text-secondary)' }} />
            )}
          </div>
        </div>
        
        {isExpanded && (
          <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid var(--border)' }} className="animate-fade-in">
            {testMode === 'Topic' && nudgeFocus?.type && (
              <div style={{ padding: '10px 14px', borderRadius: '10px', background: 'var(--sage-soft)', border: '1px solid var(--sage-border)', marginBottom: '12px', fontSize: '0.84rem' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
                  <strong style={{ color: 'var(--sage)' }}>Subtype Drill Adapted:</strong>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                    {nudgeFocus.topic ? `${nudgeFocus.topic} → ` : ''}{nudgeFocus.type}
                  </span>
                  {Array.isArray(nudgeFocus.tags) && nudgeFocus.tags.map(tag => (
                    <span key={tag} style={{ fontSize: '0.72rem', fontWeight: 700, padding: '2px 7px', borderRadius: '6px', background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                      {tag}
                    </span>
                  ))}
                </div>
                {nudgeFocus.tip && (
                  <div style={{ marginTop: '4px', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    <strong>Examiner tests:</strong> {nudgeFocus.tip}
                  </div>
                )}
              </div>
            )}
            <div style={{ background: 'var(--surface-raised)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border)', marginBottom: '16px' }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>Generated AI Prompt:</div>
              <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: '1.5', maxHeight: '120px', overflowY: 'auto', paddingRight: '8px' }}>
                {generatePrompt(title, count)}
              </pre>
            </div>

            <textarea 
              className="input-field" 
              value={sectionData[title] || ''} 
              onChange={e => setSectionData({ ...sectionData, [title]: e.target.value })} 
              onClick={e => e.stopPropagation()}
              placeholder={`Paste AI response for ${title} here (Pipe-Separated Values ending with ###)...`} 
              rows={6} 
              style={{ resize: 'vertical', fontFamily: 'monospace', fontSize: '0.85rem', background: 'var(--surface)' }} 
            />
            {previewStatus?.error && (
              <div style={{ marginTop: '10px', padding: '10px 14px', borderRadius: '8px', background: 'var(--tomato-muted)', border: '1px solid var(--tomato-border)', color: 'var(--tomato)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{previewStatus.error}</span>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const shareToStudyGroup = async () => {
    const targetGroupId = searchParams.get('groupId');
    if (!targetGroupId) return;
    try {
      const res = await fetch(`/api/study-groups/${targetGroupId}/tests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          test_id: parsedTest.test_id,
          test_data: parsedTest,
          user_id: currentUser.id,
          test_name: parsedTest.blueprint.exam_name
        })
      });
      if (res.ok) {
        navigate('/study-room/' + targetGroupId);
      }
    } catch (err) { console.error('Failed to share to group'); }
  };

  const generateQuizDuelPrompt = () => {
    const topics = quizDuelTopics || 'General Knowledge';
    const count = quizDuelCount || 10;
    
    let prompt = `Generate exactly ${count} quick-fire multiple-choice quiz questions for a rapid-fire quiz game.\n\n`;
    prompt += `TOPICS TO COVER: ${topics}\n\n`;
    prompt += `QUESTION STYLE:\n`;
    prompt += `- Short, punchy questions testing factual recall and quick thinking\n`;
    prompt += `- Focus on: percentages to fractions, formulas, dates, facts, conversions, definitions\n`;
    prompt += `- Each question should be answerable in under 15 seconds\n`;
    prompt += `- Difficulty: Easy to Medium (for leisure/casual play)\n`;
    prompt += `- Distractors should be plausible but clearly distinguishable from the correct answer\n\n`;
    prompt += `FORMAT RULES:\n`;
    prompt += `1. Each question MUST have exactly 4 non-empty options\n`;
    prompt += `2. Only ONE option is correct. Correct_Option MUST be ONLY a single uppercase letter (A, B, C, or D)\n`;
    prompt += `3. Output ONLY raw Pipe-Separated Values (|) rows. Do NOT wrap in markdown code fences (\`\`\`) or add intro/outro text\n`;
    prompt += `4. DELIMITER SAFETY: NEVER use "|" or "###" inside question text, options, or explanations\n`;
    prompt += `5. MATH/FORMULAS: Use inline LaTeX wrapped in \\( ... \\) (e.g., \\(\\pi r^2\\), \\(\\frac{1}{8}\\)). Do NOT use $$ display math\n`;
    prompt += `6. Append "###" at the VERY END of EVERY row\n`;
    prompt += `7. Use this EXACT row format:\n`;
    prompt += `Q||[Question Text]|[Option A]|[Option B]|[Option C]|[Option D]|[Correct Option Letter]|[Detailed Explanation. Tip to remember: ...]###\n\n`;
    prompt += `EXAMPLE:\n`;
    prompt += `Q||What is 12.5% as a fraction?|\\(\\frac{1}{8}\\)|\\(\\frac{1}{6}\\)|\\(\\frac{1}{4}\\)|\\(\\frac{1}{12}\\)|A|12.5% is half of 25% (1/4). Tip to remember: 100 divided by 12.5 is 8.###\n`;
    prompt += `Q||What is the chemical symbol for Gold?|Gd|Go|Au|Ag|C|The symbol comes from its Latin name "Aurum". Tip to remember: "A u" return my gold!###\n`;
    prompt += `Q||Area of a circle with radius \\(r\\) is?|\\(2\\pi r\\)|\\(\\pi r^2\\)|\\(\\pi d\\)|\\(2\\pi r^2\\)|B|The area is \\(\\pi\\) times the radius squared. Tip to remember: Area is squared (\\(r^2\\)), circumference is linear (\\(2\\pi r\\)).###\n\n`;
    prompt += `Generate exactly ${count} questions now. No headers, just the raw PSV rows. Ensure the explanation is detailed and always includes a "Tip to remember".`;
    
    return prompt;
  };

  const handleQuizDuelParse = () => {
    try {
      const raw = quizDuelData.trim();
      if (!raw) { setError('Please paste the AI response first.'); return; }
      
      const questions = parseQuizDuelPsv(raw);
      
      if (questions.length === 0) {
        setError('No valid questions found. Please check the format.');
        return;
      }
      
      const quizData = {
        topics: quizDuelTopics || 'General Knowledge',
        questionCount: questions.length,
        questions
      };
      
      setQuizDuelParsed(quizData);
      setError('');
    } catch (e) {
      setError('Failed to parse quiz data: ' + e.message);
    }
  };

  const launchQuizDuel = () => {
    localStorage.setItem('quiz_duel_data', JSON.stringify(quizDuelParsed));
    navigate('/quiz-duel');
  };

  if (step > 1 && step < 5 && !selectedBp) {
    return (
      <div className="dashboard-container flex-center">
        <p style={{ color: 'var(--text-secondary)' }}>Restoring session...</p>
      </div>
    );
  }

  return (
    <>
      <div style={{ position: 'relative', minHeight: '100vh', overflow: 'hidden' }}>
        <motion.div 
          initial={{ opacity: 0, y: 20, scale: 0.98 }} 
        animate={{ opacity: 1, y: 0, scale: 1 }} 
        transition={{ duration: 0.5, ease: "easeOut" }}
        style={{ position: 'relative', zIndex: 10, minHeight: '100vh' }}
      >
      <main style={{ padding: '80px 20px 60px', position: 'relative', zIndex: 1 }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }} className="animate-fade-in">
          <div>
            <h1 className="geist-pixel" style={{ fontSize: '2rem', marginBottom: '8px', color: 'var(--accent-color)' }}>
              Welcome, {currentUser.name}
            </h1>
            <p style={{ color: 'var(--text-secondary)' }}>Launch a new mock test to begin your preparation.</p>
          </div>
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
              <button className="btn btn-glass" onClick={() => setStep(7)}>Global Reviews</button>
              <button className="btn btn-glass" onClick={() => navigate('/profile')} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {currentUser.profile_pic ? (
                  <img src={currentUser.profile_pic} alt="Profile" style={{ width: '24px', height: '24px', borderRadius: '50%', objectFit: 'cover' }} />
                ) : (
                  <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'var(--c-primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 'bold' }}>
                    {(currentUser.name || "U").charAt(0).toUpperCase()}
                  </div>
                )}
                My Profile
              </button>
              <button className="btn btn-glass" onClick={async () => { await fetch('/api/nudge/auth/logout', { method: 'POST' }).catch(() => {}); useAuthStore.getState().logout(); window.location.href = '/'; }}>Logout</button>
              {currentUser.is_admin && (
                <Link to="/admin" style={{ textDecoration: 'none' }}><button className="btn btn-primary">Admin Panel</button></Link>
              )}
            </div>
        </header>

        {renderWizardTracker()}

        {step === 7 && (
          <GlobalRoomReviews currentUser={currentUser} onBack={() => setStep(0)} />
        )}

        {step === 8 && (
          <div className="animate-fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div>
                <h2 className="geist-pixel" style={{ fontSize: '1.5rem', marginBottom: '8px' }}>⚡ Quick Quiz Duel Setup</h2>
                <p style={{ color: 'var(--text-secondary)' }}>Set up a split-screen quiz battle for 2 players on one device.</p>
              </div>
              <button className="btn btn-glass" onClick={() => setStep(0)}>Cancel</button>
            </div>

            {!quizDuelParsed ? (
              <div className="glass-panel" style={{ padding: '32px' }}>
                {/* Step 1: Topics */}
                <div style={{ marginBottom: '24px' }}>
                  <label className="input-label" style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '8px', display: 'block' }}>📝 Topics to quiz on</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g. Percentage to Fractions, Trigonometry Formulas, Indian History, Chemical Symbols..."
                    value={quizDuelTopics}
                    onChange={e => setQuizDuelTopics(e.target.value)}
                    style={{ fontSize: '1rem', padding: '14px 16px' }}
                  />
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '6px' }}>Separate multiple topics with commas</p>
                </div>

                {/* Step 2: Question Count - Fully Custom */}
                <div style={{ marginBottom: '24px' }}>
                  <label className="input-label" style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '8px', display: 'block' }}>🔢 Number of Questions</label>
                  <input
                    type="number"
                    className="input-field"
                    min={3}
                    max={50}
                    value={quizDuelCount}
                    onChange={e => setQuizDuelCount(Math.max(3, Math.min(50, parseInt(e.target.value) || 3)))}
                    style={{ width: '120px', fontSize: '1.1rem', padding: '12px 16px', textAlign: 'center' }}
                  />
                  <span style={{ marginLeft: '12px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Min 3, Max 50</span>
                </div>

                {/* Step 3: Generated Prompt */}

                <div style={{ marginBottom: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <label className="input-label" style={{ fontSize: '1rem', fontWeight: '600', margin: 0 }}>🤖 AI Prompt</label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button className="btn btn-primary" onClick={() => copyTextWithFallback(generateQuizDuelPrompt(), 'quizduel')} style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
                        {copiedSection === 'quizduel' ? '✓ Copied!' : '📋 Copy Prompt'}
                      </button>
                    </div>
                  </div>
                  <pre style={{ background: 'var(--surface-raised)', padding: '16px', borderRadius: '10px', border: '1px solid var(--border)', whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-secondary)', maxHeight: '150px', overflowY: 'auto' }}>
                    {generateQuizDuelPrompt()}
                  </pre>
                </div>

                {/* Step 4: Paste Response */}
                <div style={{ marginBottom: '24px' }}>
                  <label className="input-label" style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '8px', display: 'block' }}>📥 Paste AI Response</label>
                  <textarea
                    className="input-field"
                    placeholder="Paste the AI-generated quiz questions here (Pipe-Separated Values ending with ###)..."
                    value={quizDuelData}
                    onChange={e => setQuizDuelData(e.target.value)}
                    rows={8}
                    style={{ resize: 'vertical', fontFamily: 'monospace', fontSize: '0.85rem', background: 'var(--surface)' }}
                  />
                </div>

                {error && <p style={{ color: 'var(--danger-color)', marginBottom: '16px', fontSize: '0.9rem' }}>{error}</p>}

                <button className="btn btn-primary" onClick={handleQuizDuelParse} style={{ padding: '12px 28px', fontSize: '1rem', width: '100%', background: 'var(--tomato)', color: '#ffffff', border: 'none' }}>
                  Parse & Validate Questions
                </button>
              </div>
            ) : (
              <div className="glass-panel" style={{ padding: '32px', textAlign: 'center' }}>
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>✅</div>
                <h3 className="geist-pixel" style={{ fontSize: '1.3rem', marginBottom: '8px' }}>Quiz Ready!</h3>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '8px' }}>
                  <strong>{quizDuelParsed.questions.length}</strong> questions on <strong>{quizDuelParsed.topics}</strong>
                </p>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '0.9rem' }}>
                  Grab a friend, hold the device between you, and start the duel!
                </p>
                <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                  <button className="btn btn-glass" onClick={() => setQuizDuelParsed(null)}>← Edit Questions</button>
                  <button className="btn btn-primary" onClick={launchQuizDuel} style={{ padding: '12px 32px', fontSize: '1.1rem', background: 'var(--tomato)', color: '#ffffff', border: 'none' }}>
                    🚀 Launch Quiz Duel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 0 && (
          <div className="animate-fade-in">

            <div className="glass-panel" style={{ padding: '32px', textAlign: 'center', marginBottom: '32px' }}>
              <BookOpen size={48} style={{ color: 'var(--accent-color)', margin: '0 auto 20px auto' }} />
              <h2 className="geist-pixel" style={{ fontSize: '1.6rem', marginBottom: '12px' }}>Ready to practice?</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '20px', maxWidth: '500px', margin: '0 auto 20px auto', fontSize: '0.95rem' }}>
                Create a highly accurate, AI-generated mock test modeled after standard competitive exams.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
                {selectedBp && (
                  <button className="btn btn-primary" onClick={() => setStep(2)} style={{ padding: '10px 24px', fontSize: '1rem' }}>
                    Launch {selectedBp.exam_name} <ArrowRight size={18} />
                  </button>
                )}
                <button className={selectedBp ? 'btn btn-glass' : 'btn btn-primary'} onClick={() => setStep(1)} style={{ padding: '10px 24px', fontSize: '1rem' }}>
                  {selectedBp ? 'Switch Exam Blueprint' : <>Start a New Mock Test <ArrowRight size={18} /></>}
                </button>
              </div>
              
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '20px', marginTop: '12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', width: '100%' }}>
                <h3 className="geist-pixel" style={{ fontSize: '1.1rem', color: 'var(--text-primary)' }}>Live Test Sessions</h3>
                {activeRooms.length === 0 ? (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>No live test sessions right now.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%', maxWidth: '500px' }}>
                    {activeRooms.map(r => (
                      <div key={r.code} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--surface-raised)', padding: '10px 14px', borderRadius: '10px', border: '1px solid var(--border)' }}>
                        <div style={{ textAlign: 'left' }}>
                          <div style={{ fontWeight: 'bold', color: 'var(--sage)', fontSize: '0.9rem' }}>{r.hostName}'s Room</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{r.examName} • {r.playersCount} Players</div>
                        </div>
                        <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '0.85rem' }} onClick={() => handleJoinRoom(r.code)}>
                          {r.state === 'LOBBY' ? `Join (${r.code})` : r.state === 'PLAYING' ? `Rejoin (${r.code})` : 'View Results'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                
                {activeChessRooms.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%', maxWidth: '500px', marginTop: '16px' }}>
                    <h3 className="geist-pixel" style={{ fontSize: '1rem', color: 'var(--text-primary)', margin: '0 0 4px 0' }}>Live Chess Matches</h3>
                    {activeChessRooms.map(r => (
                      <div key={r.code} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--surface-raised)', padding: '10px 14px', borderRadius: '10px', border: '1px solid var(--border)' }}>
                        <div style={{ textAlign: 'left' }}>
                          <div style={{ fontWeight: 'bold', color: 'var(--sage)', fontSize: '0.9rem' }}>{r.hostName}'s Chess Match</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{r.playersCount}/2 Players • {r.status}</div>
                        </div>
                        <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '0.85rem' }} onClick={() => navigate(`/chess/${r.code}`)}>
                          Join ({r.code})
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                
                <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                  <input type="text" className="input-field" placeholder="Enter test room code (6-digit)..." value={joinCode} onChange={e => setJoinCode(e.target.value)} style={{ width: '280px', fontSize: '0.9rem', padding: '8px 12px' }} />
                  <button className="btn btn-glass" style={{ padding: '8px 16px', fontSize: '0.9rem' }} onClick={() => handleJoinRoom()}>Join Private</button>
                </div>
                {error && step === 0 && <p style={{ color: 'var(--danger-color)', fontSize: '0.85rem' }}>{error}</p>}
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '32px', textAlign: 'center', marginBottom: '32px', border: '1px solid var(--tomato-border)' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'var(--tomato-muted)', color: 'var(--tomato)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px auto', fontSize: '22px' }}>⚡</div>
              <h2 className="geist-pixel" style={{ fontSize: '1.4rem', marginBottom: '12px' }}>Quick Quiz Duel</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '20px', maxWidth: '500px', margin: '0 auto 20px auto', fontSize: '0.95rem' }}>
                Face off on one device! A split-screen quiz for 2 players — perfect for learning facts, formulas & GK during leisure time.
              </p>
              <button className="btn btn-primary" onClick={() => setStep(8)} style={{ padding: '10px 24px', fontSize: '1rem', background: 'var(--tomato)', color: '#ffffff', border: 'none' }}>
                Start Quiz Duel <ArrowRight size={18} />
              </button>
            </div>

            {dailyUpdates.length > 0 && (() => {
              const activeUpdate = dailyUpdates.find(u => (u.exam_name || 'Daily Brief') === selectedExamTab) || dailyUpdates[0];
              const caList = Array.isArray(activeUpdate?.current_affairs) ? activeUpdate.current_affairs : [];
              const caTypes = Array.from(new Set(caList.map(c => c.type).filter(Boolean)));
              const visibleCa = selectedCaType === 'all' ? caList : caList.filter(c => c.type === selectedCaType);

              return (
                <div className="glass-panel" style={{ padding: '24px', marginBottom: '32px', border: '1px solid var(--sage-border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.06em', padding: '3px 10px', borderRadius: '999px', background: 'var(--sage-soft)', color: 'var(--sage)', border: '1px solid var(--sage-border)' }}>
                          Daily Brief {currentDate ? `· ${currentDate}` : ''}
                        </span>
                        {caList.length > 0 && (
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: '600' }}>
                            {caList.length} Current Affairs Briefs
                          </span>
                        )}
                      </div>
                      <h2 className="geist-pixel" style={{ fontSize: '1.2rem', color: 'var(--text-primary)', margin: 0 }}>
                        {activeUpdate?.main_topic || activeUpdate?.exam_name}
                      </h2>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      {availableDates.length > 1 && (
                        <select
                          className="input-field"
                          value={currentDate}
                          onChange={e => setCurrentDate(e.target.value)}
                          style={{ width: 'auto', padding: '6px 12px', fontSize: '0.85rem' }}
                        >
                          {availableDates.map(d => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      )}
                      <button
                        className="btn btn-glass"
                        onClick={() => setShowDailyCaPanel(prev => !prev)}
                        style={{ padding: '8px 14px', fontSize: '0.85rem' }}
                      >
                        {showDailyCaPanel ? 'Hide Digest' : `Read Digest (${caList.length || 1})`}
                      </button>
                    </div>
                  </div>

                  {showDailyCaPanel && (
                    <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid var(--glass-border)' }}>
                      {dailyUpdates.length > 1 && (
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
                          {dailyUpdates.map((u, idx) => {
                            const tabName = u.exam_name || `Brief ${idx + 1}`;
                            const active = tabName === (activeUpdate?.exam_name || 'Daily Brief');
                            return (
                              <button
                                key={tabName + idx}
                                className={`btn ${active ? 'btn-primary' : 'btn-glass'}`}
                                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                                onClick={() => { setSelectedExamTab(tabName); setSelectedCaType('all'); }}
                              >
                                {tabName}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {caList.length > 0 ? (
                        <>
                          {caTypes.length > 1 && (
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '16px' }}>
                              <button
                                className={`btn ${selectedCaType === 'all' ? 'btn-primary' : 'btn-glass'}`}
                                style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                                onClick={() => setSelectedCaType('all')}
                              >
                                All ({caList.length})
                              </button>
                              {caTypes.map(t => (
                                <button
                                  key={t}
                                  className={`btn ${selectedCaType === t ? 'btn-primary' : 'btn-glass'}`}
                                  style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                                  onClick={() => setSelectedCaType(t)}
                                >
                                  {t}
                                </button>
                              ))}
                            </div>
                          )}

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxHeight: '460px', overflowY: 'auto', paddingRight: '4px' }}>
                            {visibleCa.map((item, idx) => (
                              <div key={item.headline + idx} style={{ padding: '16px', borderRadius: '12px', background: 'var(--surface-raised)', border: '1px solid var(--border)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', marginBottom: '8px', flexWrap: 'wrap' }}>
                                  <div>
                                    <span style={{ display: 'inline-block', fontSize: '0.72rem', fontWeight: 'bold', textTransform: 'uppercase', padding: '2px 8px', borderRadius: '6px', background: 'var(--tomato-muted)', color: 'var(--tomato)', marginBottom: '6px' }}>
                                      {item.type}
                                    </span>
                                    <h3 style={{ fontSize: '1rem', fontWeight: 'bold', margin: 0, color: 'var(--text-primary)' }}>
                                      {item.headline}
                                    </h3>
                                  </div>
                                  {blueprints.length > 0 && (
                                    <button
                                      className="btn btn-glass"
                                      style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                                      onClick={() => {
                                        const bp = blueprints.find(b => b.exam_id === 'SSC-CGL-T2') || blueprints.find(b => b.options_count > 0) || blueprints[0];
                                        if (bp) {
                                          const gaSec = bp.sections?.find(s => /awareness|general studies/i.test(s.name)) || bp.sections?.[0];
                                          setSelectedBp(bp);
                                          setTestMode('Topic');
                                          if (gaSec) setTargetSubject(gaSec.name);
                                          setSelectedTopics([`${item.type}: ${item.headline}`]);
                                          setStep(2);
                                        }
                                      }}
                                    >
                                      Practice MCQs →
                                    </button>
                                  )}
                                </div>
                                <p style={{ fontSize: '0.9rem', lineHeight: 1.6, color: 'var(--text-secondary)', margin: '0 0 10px 0' }}>
                                  {item.paragraph}
                                </p>
                                {item.exam_hook && (
                                  <div style={{ padding: '8px 12px', borderRadius: '8px', background: 'var(--sage-soft)', border: '1px solid var(--sage-border)', fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                                    <strong style={{ color: 'var(--sage)' }}>Exam Hook: </strong>{item.exam_hook}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </>
                      ) : (
                        <div style={{ padding: '14px', borderRadius: '10px', background: 'var(--surface-raised)', border: '1px solid var(--border)', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                          {activeUpdate?.subtopics && <p style={{ margin: '0 0 10px 0' }}><strong>Subtopics:</strong> {String(activeUpdate.subtopics)}</p>}
                          {Array.isArray(activeUpdate?.dedicated_sources) && activeUpdate.dedicated_sources.length > 0 && (
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                              {activeUpdate.dedicated_sources.map((src, i) => (
                                src?.url && /^https?:\/\//i.test(src.url.trim()) ? (
                                  <a key={i} href={src.url.trim()} target="_blank" rel="noreferrer" className="btn btn-glass" style={{ padding: '5px 10px', fontSize: '0.78rem', textDecoration: 'none' }}>
                                    {src.source_name || `Source ${i + 1}`} ↗
                                  </a>
                                ) : null
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            <TiltWrapper>
            <div className="glass-panel" style={{ padding: '24px', marginBottom: '32px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid var(--glass-border)', paddingBottom: '16px' }}>
                <h2 className="geist-pixel" style={{ fontSize: '1.4rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '10px', margin: 0 }}>
                  <CheckCircle2 size={24} style={{ color: 'var(--success-color)' }} /> Study To-Do List
                </h2>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{todos.filter(t => t.is_completed).length} / {todos.length} Completed</span>
              </div>

              <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="What do you need to study?" 
                  value={newTodoTitle} 
                  onChange={e => setNewTodoTitle(e.target.value)} 
                  onKeyDown={e => e.key === 'Enter' && handleAddTodo()}
                  style={{ flex: 1, padding: '10px 16px', fontSize: '0.95rem' }} 
                />
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="Tag (e.g. Exam/Subject)" 
                  value={newTodoTag} 
                  onChange={e => setNewTodoTag(e.target.value)} 
                  onKeyDown={e => e.key === 'Enter' && handleAddTodo()}
                  style={{ width: '180px', padding: '10px 16px', fontSize: '0.95rem' }} 
                />
                <button className="btn btn-primary" onClick={handleAddTodo} style={{ padding: '0 20px', borderRadius: '8px' }}>Add</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {todos.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>Your study list is empty. Add a topic above!</div>
                ) : (
                  todos.map(todo => (
                    <div key={todo.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'var(--glass-bg)', borderRadius: '8px', border: '1px solid var(--glass-border)', transition: 'all 0.2s', opacity: todo.is_completed ? 0.7 : 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                        <div 
                          onClick={() => handleToggleTodo(todo.id, todo.is_completed)}
                          style={{ width: '20px', height: '20px', borderRadius: '4px', border: `2px solid ${todo.is_completed ? 'var(--success-color)' : 'var(--text-secondary)'}`, background: todo.is_completed ? 'var(--success-color)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all 0.2s' }}
                        >
                          {todo.is_completed && <Check size={14} color="#fff" />}
                        </div>
                        <span style={{ fontSize: '1rem', color: 'var(--text-primary)', textDecoration: todo.is_completed ? 'line-through' : 'none', cursor: 'pointer' }} onClick={() => handleToggleTodo(todo.id, todo.is_completed)}>
                          {todo.title}
                        </span>
                        {todo.tag && (
                          <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '12px', background: 'var(--sage-soft)', color: 'var(--sage)', border: '1px solid var(--sage-border)' }}>{todo.tag}</span>
                        )}
                      </div>
                      <button 
                        onClick={() => handleDeleteTodo(todo.id)}
                        style={{ background: 'transparent', border: 'none', color: 'var(--danger-color)', cursor: 'pointer', padding: '4px', display: 'flex', alignItems: 'center', opacity: 0.7 }}
                        title="Delete task"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
            </TiltWrapper>

            {savedTests.length > 0 && (
              <TiltWrapper>
              <div className="glass-panel" style={{ padding: '32px', marginBottom: '40px', border: '1px solid rgba(183, 121, 31, 0.35)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h2 className="geist-pixel" style={{ fontSize: '1.5rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Pause size={22} style={{ color: '#b7791f' }} /> Saved Tests
                  </h2>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{savedTests.length} paused {savedTests.length === 1 ? 'test' : 'tests'}</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
                  {savedTests.map(st => {
                    const mins = Math.floor((st.time_left || 0) / 60);
                    const secs = (st.time_left || 0) % 60;
                    const savedDate = st.saved_at ? new Date(st.saved_at.replace(' ', 'T') + 'Z') : null;
                    const timeAgo = savedDate ? getTimeAgo(savedDate) : '';
                    return (
                      <div key={st.id} className="glass-card" style={{ padding: '20px', borderColor: 'rgba(183, 121, 31, 0.35)', position: 'relative' }}>
                        <button
                          onClick={() => {
                            if (window.confirm('Delete this saved test? This cannot be undone.')) {
                              fetch(`/api/test-session/saved/${st.id}`, { method: 'DELETE' })
                                .then(() => setSavedTests(prev => prev.filter(s => s.id !== st.id)))
                                .catch(() => {});
                            }
                          }}
                          style={{ position: 'absolute', top: '12px', right: '12px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: '4px' }}
                          title="Delete saved test"
                        >
                          <Trash2 size={14} />
                        </button>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '8px', color: 'var(--text-primary)', paddingRight: '24px' }}>{st.exam_name}</h3>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Clock size={13} /> {mins}m {secs}s left</span>
                          <span>Q{st.current_question + 1} • Sec {st.current_section + 1}</span>
                          <span>{st.game_mode?.replace('-', ' ')}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{timeAgo}</span>
                          <button
                            className="btn btn-primary"
                            style={{ padding: '8px 20px', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                            onClick={() => navigate(`/test/${st.session_id}?resumeId=${st.id}`)}
                          >
                            <Play size={14} /> Resume
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              </TiltWrapper>
            )}

            <div className="glass-panel" style={{ padding: '32px', marginBottom: '40px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h2 className="geist-pixel" style={{ fontSize: '1.5rem', color: 'var(--text-primary)' }}>My Study Rooms</h2>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <button className="btn btn-glass" onClick={() => setStep(6)}>Create / Join Room</button>
                </div>
              </div>
              
              {studyRooms.length > 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
                  {studyRooms.map(room => (
                    <div key={room.id} className="glass-card" style={{ padding: '20px', cursor: 'pointer', transition: 'all 0.2s' }} onClick={() => navigate('/study-room/' + room.id)} onMouseOver={e => e.currentTarget.style.borderColor = 'var(--accent-color)'} onMouseOut={e => e.currentTarget.style.borderColor = 'var(--glass-border)'}>
                      <h3 style={{ fontSize: '1.2rem', fontWeight: 'bold', marginBottom: '8px' }}>{room.name}</h3>
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '16px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{room.description || 'No description'}</p>
                      <div style={{ fontSize: '0.8rem', color: 'var(--accent-color)', display: 'flex', justifyContent: 'space-between' }}>
                        <span>Code: {room.join_code}</span>
                        <span>{room.member_count} Members</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', textAlign: 'center', padding: '24px' }}>You haven't joined any Study Rooms yet. Create or join one to collaborate with friends!</p>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div className="glass-panel" style={{ padding: '24px' }}>
                <h3 className="geist-pixel" style={{ fontSize: '1.2rem', marginBottom: '12px' }}>Recent Tests</h3>
                {pastTests.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '300px', overflowY: 'auto' }}>
                    {pastTests.map(test => (
                      <div key={test.id} style={{ background: 'var(--surface-raised)', padding: '12px', borderRadius: '10px', border: '1px solid var(--border)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                          <strong style={{ color: 'var(--sage)' }}>{test.exam_name}</strong>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{new Date(test.created_at.replace(' ', 'T') + 'Z').toLocaleString()}</span>
                        </div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>{test.game_mode.replace('-', ' ')}</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                             <span>Score: {test.score.toFixed(2)} | Acc: {test.accuracy.toFixed(0)}%</span>
                             <button className="btn btn-glass" style={{ padding: '4px 12px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }} onClick={() => navigate(`/review/${test.id}`)}>
                               <BookOpen size={14} /> Review
                             </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>You have not taken any tests yet.</p>
                )}
              </div>
              <div className="glass-panel" style={{ padding: '24px' }}>
                <h3 className="geist-pixel" style={{ fontSize: '1.2rem', marginBottom: '12px' }}>Analytics</h3>
                {pastTests.length > 0 ? (
                   <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                     <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', background: 'var(--surface-raised)', border: '1px solid var(--border-subtle)', borderRadius: '10px' }}>
                       <span>Total Tests Taken</span>
                       <strong style={{ color: 'var(--sage)' }}>{pastTests.length}</strong>
                     </div>
                     <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', background: 'var(--surface-raised)', border: '1px solid var(--border-subtle)', borderRadius: '10px', marginBottom: '16px' }}>
                       <span>Average Accuracy</span>
                       <strong style={{ color: 'var(--sage)' }}>{(pastTests.reduce((acc, t) => acc + t.accuracy, 0) / pastTests.length).toFixed(0)}%</strong>
                     </div>
                     <div style={{ width: '100%', height: 200 }}>
                       <ResponsiveContainer>
                         <LineChart data={pastTests.slice().reverse().map((t, idx) => ({ name: `Test ${idx+1}`, accuracy: t.accuracy }))} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                           <CartesianGrid strokeDasharray="3 3" stroke="rgba(78, 115, 85, 0.16)" />
                           <XAxis dataKey="name" stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} />
                           <YAxis stroke="var(--text-secondary)" fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
                           <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '10px', color: 'var(--text-primary)' }} itemStyle={{ color: 'var(--sage)' }} />
                           <Line type="monotone" dataKey="accuracy" stroke="var(--sage)" strokeWidth={3} dot={{ fill: 'var(--surface)', stroke: 'var(--sage)', strokeWidth: 2, r: 4 }} activeDot={{ r: 6, fill: 'var(--tomato)' }} />
                         </LineChart>
                       </ResponsiveContainer>
                     </div>
                   </div>
                ) : (
                   <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Take a test to generate performance insights.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="animate-fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 className="geist-pixel" style={{ fontSize: '1.5rem' }}>Select an Exam Blueprint</h2>
              <button className="btn btn-glass" onClick={() => setStep(0)}>Cancel</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
              {blueprints.map(bp => (
                <div key={bp.id} className="glass-card" style={{ padding: '24px', cursor: 'pointer', transition: 'all 0.2s' }} onClick={() => { setSelectedBp(bp); setStep(2); }} onMouseOver={e => e.currentTarget.style.borderColor = 'var(--accent-color)'} onMouseOut={e => e.currentTarget.style.borderColor = 'var(--glass-border)'}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 'bold', marginBottom: '8px' }}>{bp.exam_name}</h3>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                    {bp.total_duration} mins • {bp.sections.length} Sections {bp.has_sectional_timing ? '• Strict Timings' : ''}
                  </div>
                </div>
              ))}
              {blueprints.length === 0 && <p style={{ color: 'var(--text-secondary)' }}>No blueprints available. Ask an Admin to create some.</p>}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="animate-fade-in glass-panel" style={{ padding: '32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
              <div>
                <h2 className="geist-pixel" style={{ fontSize: '1.5rem', marginBottom: '8px' }}>Select Test Scope</h2>
                <p style={{ color: 'var(--text-secondary)' }}>How do you want to generate questions for <strong>{selectedBp.exam_name}</strong>?</p>
              </div>
              <button className="btn btn-glass" onClick={() => setStep(1)}>Back</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '40px' }}>
              <div className="glass-card" style={{ padding: '20px', cursor: 'pointer', borderColor: testMode === 'Full' ? 'var(--accent-color)' : 'var(--glass-border)' }} onClick={() => { setTestMode('Full'); setTargetSubject(''); }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '4px' }}>Full Mock Exam</h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Generate separate prompts for all sections.</p>
              </div>
              <div className="glass-card" style={{ padding: '20px', cursor: 'pointer', borderColor: testMode === 'Sectional' ? 'var(--accent-color)' : 'var(--glass-border)' }} onClick={() => { setTestMode('Sectional'); setTargetSubject(''); }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '4px' }}>Sectional Test</h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Focus on a specific section like English or Quant.</p>
              </div>
              <div className="glass-card" style={{ padding: '20px', cursor: 'pointer', borderColor: testMode === 'Topic' ? 'var(--accent-color)' : 'var(--glass-border)' }} onClick={() => { setTestMode('Topic'); setTargetSubject(''); setSelectedTopics([]); }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 'bold', marginBottom: '4px' }}>Topic Wise</h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Focus on highly specific topics within a section.</p>
              </div>
            </div>

            {testMode && (
              <div className="animate-fade-in">
                {testMode === 'Sectional' && (
                  <div style={{ marginBottom: '24px' }}>
                    <label className="input-label" style={{ marginBottom: '12px', display: 'block' }}>Select Target Section</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                      {selectedBp.sections.map((sec, i) => (
                        <button 
                          key={i}
                          onClick={() => setTargetSubject(sec.name)}
                          style={{
                            padding: '12px 20px', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s',
                            border: `1px solid ${targetSubject === sec.name ? 'var(--accent-color)' : 'var(--glass-border)'}`,
                            background: targetSubject === sec.name ? 'rgba(74, 222, 128, 0.1)' : 'var(--glass-bg)',
                            color: targetSubject === sec.name ? 'var(--accent-color)' : 'var(--text-primary)',
                            fontWeight: targetSubject === sec.name ? 'bold' : 'normal'
                          }}
                        >
                          {sec.name} <span style={{ fontSize: '0.85em', opacity: 0.8 }}>({sec.questions} Qs)</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {testMode === 'Topic' && (() => {
                  const topicSections = getTopicModeSections(selectedBp);
                  const currentSec = topicSections.find(s => s.name === targetSubject);
                  const availableTopics = Array.from(new Set([...(currentSec?.topics || []), ...selectedTopics]));
                  return (
                  <div className="animate-fade-in" style={{ marginBottom: '24px' }}>
                    <label className="input-label" style={{ marginBottom: '12px', display: 'block' }}>Step 1: Select Section</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '24px' }}>
                      {topicSections.map((sec, i) => (
                        <button 
                          key={i}
                          onClick={() => { setTargetSubject(sec.name); setSelectedTopics([]); setNudgeFocus(null); setCustomDuration(sec.duration || 15); }}
                          style={{
                            padding: '12px 20px', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s',
                            border: `1px solid ${targetSubject === sec.name ? 'var(--accent-color)' : 'var(--glass-border)'}`,
                            background: targetSubject === sec.name ? 'rgba(74, 222, 128, 0.1)' : 'var(--glass-bg)',
                            color: targetSubject === sec.name ? 'var(--accent-color)' : 'var(--text-primary)',
                            fontWeight: targetSubject === sec.name ? 'bold' : 'normal'
                          }}
                        >
                          {sec.name}
                        </button>
                      ))}
                    </div>

                    {targetSubject && (
                        <div className="animate-fade-in">
                          <label className="input-label" style={{ marginBottom: '12px', display: 'block' }}>Step 2: Select Topics (Multi-select)</label>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '24px' }}>
                            {availableTopics.map((topic, i) => {
                              const isSelected = selectedTopics.includes(topic);
                              return (
                                <button 
                                  key={i}
                                  onClick={() => {
                                    if (isSelected) setSelectedTopics(selectedTopics.filter(t => t !== topic));
                                    else setSelectedTopics([...selectedTopics, topic]);
                                  }}
                                  style={{
                                    padding: '8px 16px', borderRadius: '20px', fontSize: '0.9rem', cursor: 'pointer', transition: 'all 0.2s',
                                    border: `1px solid ${isSelected ? 'var(--accent-color)' : 'var(--glass-border)'}`,
                                    background: isSelected ? 'var(--accent-color)' : 'var(--surface-raised)',
                                    color: isSelected ? '#ffffff' : 'var(--text-secondary)',
                                    fontWeight: isSelected ? 'bold' : 'normal'
                                  }}
                                >
                                  {topic}
                                </button>
                              )
                            })}
                            {availableTopics.length === 0 && <p style={{ color: 'var(--text-secondary)' }}>No predefined topics for this section.</p>}
                          </div>

                          <label className="input-label" style={{ marginBottom: '12px', display: 'block' }}>Step 3: Number of Questions</label>
                          <input 
                            type="number" 
                            className="input-field" 
                            value={customQuestionCount} 
                            onChange={e => setCustomQuestionCount(Math.max(1, parseInt(e.target.value) || 1))} 
                            min="1" max="100" 
                            style={{ width: '150px' }}
                          />
                        </div>
                    )}
                  </div>
                  );
                })()}
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button className="btn btn-primary" onClick={() => setStep(3)} disabled={!targetSubject && testMode !== 'Full'}>
                    Proceed to Generation <ArrowRight size={18} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="animate-fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
              <div>
                <h2 className="geist-pixel" style={{ fontSize: '1.5rem', marginBottom: '8px' }}>Generate & Input Data</h2>
                <p style={{ color: 'var(--text-secondary)' }}>Copy the tailored prompt for each section, run it in your preferred AI chat, and paste the response below.</p>
              </div>
              <button className="btn btn-glass" onClick={() => setStep(2)}>Back</button>
            </div>


            {error && (
              <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--danger-color)', color: '#fca5a5', padding: '16px', borderRadius: '8px', marginBottom: '24px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                <AlertCircle size={20} />
                <span style={{ fontSize: '0.95rem' }}>{error}</span>
              </div>
            )}

            {testMode === 'Full' ? (
              selectedBp.sections.map(sec => renderDataInputBlock(sec.name, sec.questions))
            ) : (
              renderDataInputBlock(targetSubject, getExpectedCount())
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
              <button className="btn btn-primary" onClick={handleParseAndValidateAll} style={{ padding: '12px 32px', fontSize: '1.1rem' }}>
                Parse & Validate All <ArrowRight size={18} />
              </button>
            </div>
          </div>
        )}

        {step === 4 && parsedTest && (
          <div className="animate-fade-in">
            <div className="glass-panel" style={{ padding: '40px', maxWidth: '800px', margin: '0 auto' }}>
              <h2 className="geist-pixel" style={{ fontSize: '2rem', marginBottom: '24px', textAlign: 'center' }}>Select Game Mode</h2>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '40px' }}>
                <div>
                  <label className="input-label" style={{ marginBottom: '12px', display: 'block' }}>Play Type</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div className="glass-card" onClick={() => setPlayMode('Solo')} style={{ padding: '16px', cursor: 'pointer', borderColor: playMode === 'Solo' ? 'var(--accent-color)' : 'var(--glass-border)' }}>
                      <h4 style={{ margin: '0 0 4px 0' }}>Solo</h4>
                      <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Take the test alone.</p>
                    </div>
                    <div className="glass-card" onClick={() => setPlayMode('Multiplayer')} style={{ padding: '16px', cursor: 'pointer', borderColor: playMode === 'Multiplayer' ? 'var(--accent-color)' : 'var(--glass-border)' }}>
                      <h4 style={{ margin: '0 0 4px 0' }}>Multiplayer</h4>
                      <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Host a room and invite friends.</p>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="input-label" style={{ marginBottom: '12px', display: 'block' }}>Ruleset</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div className="glass-card" onClick={() => setFriendlyMode('Real')} style={{ padding: '16px', cursor: 'pointer', borderColor: friendlyMode === 'Real' ? 'var(--accent-color)' : 'var(--glass-border)' }}>
                      <h4 style={{ margin: '0 0 4px 0' }}>Real Exam Mode</h4>
                      <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Strict timers. Answers revealed at the end.</p>
                    </div>
                    <div className="glass-card" onClick={() => setFriendlyMode('Friendly')} style={{ padding: '16px', cursor: 'pointer', borderColor: friendlyMode === 'Friendly' ? 'var(--accent-color)' : 'var(--glass-border)' }}>
                      <h4 style={{ margin: '0 0 4px 0' }}>Friendly Mode</h4>
                      <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>No timers. Instant answers or synchronized pacing.</p>
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ background: 'var(--surface-raised)', border: '1px solid var(--border)', padding: '24px', borderRadius: '14px', marginBottom: '40px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Exam:</span>
                  <strong style={{ color: 'var(--text-primary)' }}>{parsedTest.blueprint.exam_name}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Parsed Questions:</span>
                  <strong style={{ color: parsedTest.totalParsed === parsedTest.expectedCount ? 'var(--accent-color)' : 'var(--warning-color)' }}>
                    {parsedTest.totalParsed} / {parsedTest.expectedCount} Expected
                  </strong>
                </div>
                {friendlyMode === 'Real' && testMode === 'Topic' && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Duration (Minutes):</span>
                    <input 
                      type="number" 
                      className="input-field" 
                      value={customDuration} 
                      onChange={e => setCustomDuration(Math.max(1, parseInt(e.target.value) || 1))} 
                      min="1" max="300" 
                      style={{ width: '100px', textAlign: 'center', padding: '6px 10px', fontSize: '1rem', fontWeight: 'bold' }}
                    />
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
                <button className="btn btn-glass" onClick={() => setStep(3)}>Back to Editor</button>
                {searchParams.get('groupId') ? (
                  <button className="btn btn-primary" onClick={shareToStudyGroup} style={{ padding: '12px 32px', fontSize: '1.1rem', background: 'var(--sage)', color: '#ffffff' }}>
                    Share to Study Room <ArrowRight size={20} />
                  </button>
                ) : (
                  <button className="btn btn-primary" onClick={handleLaunchOrHost} style={{ padding: '12px 32px', fontSize: '1.1rem' }}>
                    {playMode === 'Multiplayer' ? 'Create Lobby' : 'Launch Test'} <Play size={20} />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {step === 5 && lobbyData && (
          <div className="animate-fade-in">
            <div className="glass-panel" style={{ padding: '40px', maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
              <h2 className="geist-pixel" style={{ fontSize: '2.5rem', marginBottom: '8px', color: 'var(--accent-color)' }}>{lobbyData.code}</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '40px' }}>Share this 6-digit Room Code with your friends.</p>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px', textAlign: 'left', background: 'var(--surface-raised)', border: '1px solid var(--border)', padding: '16px', borderRadius: '12px' }}>
                 <div>
                    <strong style={{ color: 'var(--text-secondary)' }}>Mode:</strong><br/>
                    <span style={{ fontSize: '1.1rem' }}>{lobbyData.mode.replace('-', ' ')}</span>
                 </div>
                 <div style={{ textAlign: 'right' }}>
                    <strong style={{ color: 'var(--text-secondary)' }}>Exam:</strong><br/>
                    <span style={{ fontSize: '1.1rem' }}>{lobbyData.testData?.blueprint?.exam_name || 'Multiplayer Exam'}</span>
                 </div>
              </div>

              <div style={{ textAlign: 'left', marginBottom: '40px' }}>
                <h3 className="geist-pixel" style={{ fontSize: '1.2rem', marginBottom: '16px' }}>Players in Lobby ({1 + lobbyData.guests.length})</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
                  <div className="glass-card" style={{ padding: '16px', borderColor: 'var(--accent-color)', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {lobbyData.host.profile_pic ? (
                      <img src={lobbyData.host.profile_pic} alt="Host Profile" style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                    ) : (
                      <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--sage)', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', flexShrink: 0 }}>{lobbyData.host.name.charAt(0).toUpperCase()}</div>
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {editingNameId === lobbyData.host.id ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <input type="text" className="input-field" value={editingNameValue} onChange={e => setEditingNameValue(e.target.value)} style={{ padding: '4px 8px', fontSize: '0.9rem', width: '100%' }} autoFocus onKeyDown={e => e.key === 'Enter' && handleSaveName(lobbyData.host.id)} />
                          <button onClick={() => handleSaveName(lobbyData.host.id)} style={{ background: 'transparent', border: 'none', color: 'var(--accent-color)', cursor: 'pointer' }}><Check size={16} /></button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{lobbyData.host.name}</span>
                          {currentUser.id === lobbyData.host.id && (
                            <button onClick={() => { setEditingNameId(lobbyData.host.id); setEditingNameValue(lobbyData.host.name); }} style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                              <Edit2 size={12} />
                            </button>
                          )}
                        </div>
                      )}
                      <span style={{ fontSize: '0.8rem', color: 'var(--accent-color)', display: 'block' }}>Host</span>
                    </div>
                  </div>
                  {lobbyData.guests.map((g, i) => (
                    <div key={i} className="glass-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                      {g.profile_pic ? (
                        <img src={g.profile_pic} alt="Guest Profile" style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                      ) : (
                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--glass-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', flexShrink: 0 }}>{g.name.charAt(0).toUpperCase()}</div>
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        {editingNameId === g.id ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <input type="text" className="input-field" value={editingNameValue} onChange={e => setEditingNameValue(e.target.value)} style={{ padding: '4px 8px', fontSize: '0.9rem', width: '100%' }} autoFocus onKeyDown={e => e.key === 'Enter' && handleSaveName(g.id)} />
                            <button onClick={() => handleSaveName(g.id)} style={{ background: 'transparent', border: 'none', color: 'var(--accent-color)', cursor: 'pointer' }}><Check size={16} /></button>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{g.name}</span>
                            {currentUser.id === g.id && (
                              <button onClick={() => { setEditingNameId(g.id); setEditingNameValue(g.name); }} style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                                <Edit2 size={12} />
                              </button>
                            )}
                          </div>
                        )}
                        {currentUser.id === lobbyData.host.id && (
                          <button onClick={() => handleTransferHost(g.id)} style={{ background: 'transparent', border: 'none', color: 'var(--accent-color)', fontSize: '0.8rem', cursor: 'pointer', padding: 0, marginTop: '4px', display: 'block' }}>
                            Make Host
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {lobbyData.host.id === currentUser.id ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <button className="btn btn-primary" onClick={handleStartMultiplayer} style={{ padding: '12px 32px', fontSize: '1.2rem', width: '100%' }}>
                    Start Exam <Play size={20} />
                  </button>
                  <button onClick={handleCloseRoom} style={{ background: 'transparent', border: '1px solid var(--danger-color)', color: 'var(--danger-color)', padding: '12px', borderRadius: '8px', cursor: 'pointer', width: '100%' }}>
                    Close Room
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ padding: '16px', background: 'rgba(74, 222, 128, 0.1)', borderRadius: '8px', color: 'var(--accent-color)' }}>
                    Waiting for Host to start the exam...
                  </div>
                  <button onClick={handleLeaveRoom} style={{ background: 'transparent', border: '1px solid var(--text-secondary)', color: 'var(--text-secondary)', padding: '12px', borderRadius: '8px', cursor: 'pointer', width: '100%' }}>
                    Leave Room
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 6: Create/Join Study Room */}
        {step === 6 && (
          <div className="animate-fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 className="geist-pixel" style={{ fontSize: '1.5rem' }}>Study Rooms</h2>
              <button className="btn btn-glass" onClick={() => setStep(0)}>Back to Home</button>
            </div>
            
            {error && (
              <div style={{ backgroundColor: 'var(--tomato-muted)', border: '1px solid var(--tomato-border)', color: 'var(--tomato)', padding: '16px', borderRadius: '10px', marginBottom: '24px' }}>
                {error}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
              <div className="glass-panel" style={{ padding: '32px' }}>
                <h3 className="geist-pixel" style={{ fontSize: '1.3rem', marginBottom: '24px', color: 'var(--accent-color)' }}>Create a New Room</h3>
                <label className="input-label" style={{ marginBottom: '8px', display: 'block' }}>Room Name</label>
                <input type="text" className="input-field" placeholder="E.g. SSC Study Group" value={newRoomName} onChange={e => setNewRoomName(e.target.value)} style={{ marginBottom: '16px' }} />
                
                <label className="input-label" style={{ marginBottom: '8px', display: 'block' }}>Description (Optional)</label>
                <textarea className="input-field" placeholder="What is this group about?" value={newRoomDesc} onChange={e => setNewRoomDesc(e.target.value)} rows={3} style={{ marginBottom: '24px', resize: 'none' }} />
                
                <button className="btn btn-primary" onClick={handleCreateStudyRoom} style={{ width: '100%' }}>Create Study Room</button>
              </div>

              <div className="glass-panel" style={{ padding: '32px' }}>
                <h3 className="geist-pixel" style={{ fontSize: '1.3rem', marginBottom: '24px', color: 'var(--accent-color)' }}>Join an Existing Room</h3>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>Ask your friend for their 6-digit Study Room code.</p>
                
                <label className="input-label" style={{ marginBottom: '8px', display: 'block' }}>Room Code</label>
                <input type="text" className="input-field" placeholder="Enter 6-Digit Code" value={joinRoomCode} onChange={e => setJoinRoomCode(e.target.value)} style={{ marginBottom: '24px' }} />
                
                <button className="btn btn-primary" onClick={handleJoinStudyRoom} style={{ width: '100%' }}>Join Study Room</button>
              </div>
            </div>
          </div>
        )}

        </div>
      </main>
    </motion.div>
    </div>
    </>
  );
}
