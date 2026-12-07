import { FocusTopic } from '../types';
import { makeCurriculumTopic, SubtypeSpec } from './syllabusHelpers';

function compTopic(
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
      sourceReason ||
      'SSC CGL Tier 2 Computer Knowledge · 20 Qs · 60 marks in 15 min (~45s/question · qualifying paper)',
    estimatedMinutes,
    priority,
    stages: ['tier_2'],
    specs,
  });
}

export const COMPUTER_T2_TOPICS: FocusTopic[] = [
  // 1. COMPUTER BASICS AND CLASSIFICATION
  compTopic('ssc_comp_basics', 'Computer · 1. Computer Basics', 'Computer Basics & Classification', 20, 'recommended', [
    {
      id: 'comp_bas_1',
      title: 'Generations of computers',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Which technology marked the first generation? (Ans: vacuum tubes)',
        'Q: Which generation used integrated circuits? (Ans: third)',
        'Q: Which generation used microprocessors? (Ans: fourth)',
      ],
    },
    {
      id: 'comp_bas_2',
      title: 'Types by size and purpose',
      tags: ['EASY'],
      forms: [
        'Q: Which type of computer is used for weather forecasting? (Ans: supercomputer)',
        'Q: Which computer type is used in hospital ICUs to measure and process data? (Ans: hybrid)',
      ],
    },
    {
      id: 'comp_bas_3',
      title: 'Milestones and inventors',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Who is called the father of the computer? (Ans: Charles Babbage)',
        'Q: Which was the first general-purpose electronic computer? (Ans: ENIAC)',
        "Q: Which was India's first supercomputer series? (Ans: PARAM)",
      ],
    },
    {
      id: 'comp_bas_4',
      title: 'Characteristics',
      tags: ['EASY', 'CONCEPT'],
      forms: ['Q: GIGO stands for: (Ans: Garbage In, Garbage Out)'],
    },
    {
      id: 'comp_bas_5',
      title: 'Number systems',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Binary 1101 in decimal. (Ans: 13)',
        'Q: Decimal 25 in binary. (Ans: 11001)',
        'Q: Hexadecimal F in decimal. (Ans: 15)',
      ],
    },
  ]),

  // 2. HARDWARE AND PERIPHERALS
  compTopic('ssc_comp_hw', 'Computer · 2. Hardware & Peripherals', 'Hardware & Peripherals', 25, 'critical', [
    {
      id: 'comp_hw_1',
      title: 'CPU components',
      tags: ['EASY', 'CONCEPT'],
      forms: [
        'Q: Which unit performs arithmetic and logical operations? (Ans: ALU)',
        'Q: Which register holds the address of the next instruction? (Ans: program counter)',
      ],
    },
    {
      id: 'comp_hw_2',
      title: 'Memory types',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Which memory is volatile: RAM or ROM? (Ans: RAM)',
        'Q: Which memory sits between the CPU and main memory? (Ans: cache)',
        'Q: Which is the fastest: register, cache, RAM, hard disk? (Ans: register)',
      ],
    },
    {
      id: 'comp_hw_3',
      title: 'Memory units',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: 1 byte equals how many bits? (Ans: 8)',
        'Q: 1 KB equals how many bytes? (Ans: 1,024)',
        'Q: 1 GB equals how many MB? (Ans: 1,024)',
      ],
    },
    {
      id: 'comp_hw_4',
      title: 'Storage devices',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Which storage device has no moving parts? (Ans: SSD)',
        'Q: Approximate capacity of a standard CD? (Ans: 700 MB)',
      ],
    },
    {
      id: 'comp_hw_5',
      title: 'Input devices',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Which is an input device: scanner, printer, monitor, speaker? (Ans: scanner)',
        'Q: MICR is mainly used for reading: (Ans: cheques in banking)',
        'Q: OMR is used to check: (Ans: marked answer sheets)',
      ],
    },
    {
      id: 'comp_hw_6',
      title: 'Output devices and printers',
      tags: ['EASY', 'TRAP'],
      forms: ['Q: Which is a non-impact printer: dot matrix, daisy wheel, laser, line printer? (Ans: laser)'],
    },
    {
      id: 'comp_hw_7',
      title: 'Ports and connectors',
      tags: ['EASY'],
      forms: [
        'Q: Which port carries digital audio and video together? (Ans: HDMI)',
        'Q: Which port is used for network cables? (Ans: Ethernet)',
      ],
    },
    {
      id: 'comp_hw_8',
      title: 'Motherboard and buses',
      tags: ['HARD', 'CONCEPT'],
      forms: [
        'Q: The main circuit board of a computer is the: (Ans: motherboard)',
        'Q: Name the three bus types. (Ans: address, data, control)',
      ],
    },
  ]),

  // 3. SOFTWARE AND PROGRAMMING BASICS
  compTopic('ssc_comp_sw', 'Computer · 3. Software & Programming', 'Software & Programming Basics', 20, 'recommended', [
    {
      id: 'comp_sw_1',
      title: 'System versus application software',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Which is system software: Windows, MS Word, Photoshop, Tally? (Ans: Windows)',
        'Q: MS Excel is what kind of software? (Ans: application software)',
      ],
    },
    {
      id: 'comp_sw_2',
      title: 'Programming languages',
      tags: ['EASY', 'CONCEPT'],
      forms: [
        'Q: Which language does the computer understand directly? (Ans: machine language)',
        'Q: Python is what kind of language? (Ans: high-level language)',
      ],
    },
    {
      id: 'comp_sw_3',
      title: 'Translators',
      tags: ['HARD', 'TRAP'],
      forms: [
        'Q: Which translator converts a whole program at once? (Ans: compiler)',
        'Q: Which translator executes code line by line? (Ans: interpreter)',
        'Q: Which translator converts assembly language to machine code? (Ans: assembler)',
      ],
    },
    {
      id: 'comp_sw_4',
      title: 'Firmware and BIOS',
      tags: ['EASY'],
      forms: ['Q: BIOS stands for: (Ans: Basic Input Output System)'],
    },
    {
      id: 'comp_sw_5',
      title: 'Licensing and open source',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Which is open-source: Linux, Windows, macOS? (Ans: Linux)',
        'Q: Software free to use but not modifiable is: (Ans: freeware)',
      ],
    },
    {
      id: 'comp_sw_6',
      title: 'Flowcharts and algorithms',
      tags: ['HARD'],
      forms: [
        'Q: Which flowchart symbol shows a decision? (Ans: diamond)',
        'Q: Which flowchart symbol marks start and end? (Ans: oval)',
      ],
    },
  ]),

  // 4. OPERATING SYSTEMS (WINDOWS)
  compTopic('ssc_comp_os', 'Computer · 4. Operating Systems', 'Operating Systems (Windows)', 25, 'critical', [
    {
      id: 'comp_os_1',
      title: 'Functions of an OS',
      tags: ['EASY', 'CONCEPT'],
      forms: ['Q: Which is not a function of an OS: memory management, file management, typing a document? (Ans: typing a document)'],
    },
    {
      id: 'comp_os_2',
      title: 'Types of OS',
      tags: ['HARD', 'TRAP'],
      forms: [
        'Q: Which OS responds within strict time limits? (Ans: real-time OS)',
        'Q: An OS that lets one user run many programs at once is: (Ans: multitasking)',
      ],
    },
    {
      id: 'comp_os_3',
      title: 'Windows keyboard shortcuts',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Shortcut to open Task Manager. (Ans: Ctrl + Shift + Esc)',
        'Q: Shortcut to switch between open windows. (Ans: Alt + Tab)',
        'Q: Shortcut to lock the computer. (Ans: Windows key + L)',
        'Q: Shortcut to show the desktop. (Ans: Windows key + D)',
      ],
    },
    {
      id: 'comp_os_4',
      title: 'File operations',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Key to rename a selected file. (Ans: F2)',
        'Q: Shortcut to delete permanently, skipping the Recycle Bin. (Ans: Shift + Delete)',
        'Q: Key to refresh. (Ans: F5)',
      ],
    },
    {
      id: 'comp_os_5',
      title: 'File extensions',
      tags: ['EASY'],
      forms: [
        'Q: Extension of an Excel workbook (2007 onward). (Ans: .xlsx)',
        'Q: Extension of a PowerPoint file. (Ans: .pptx)',
        'Q: Extension of an executable file. (Ans: .exe)',
      ],
    },
    {
      id: 'comp_os_6',
      title: 'File naming rules',
      tags: ['HARD', 'TRAP'],
      forms: ['Q: Which character is not allowed in a Windows file name: underscore, hyphen, asterisk, space? (Ans: asterisk)'],
    },
    {
      id: 'comp_os_7',
      title: 'Utilities and settings',
      tags: ['EASY'],
      forms: [
        'Q: Which tool shows running applications and processes? (Ans: Task Manager)',
        'Q: Which tool rearranges fragmented data on a disk? (Ans: disk defragmenter)',
      ],
    },
    {
      id: 'comp_os_8',
      title: 'Mobile operating systems',
      tags: ['EASY'],
      forms: [
        'Q: Android is developed by: (Ans: Google)',
        'Q: iOS is developed by: (Ans: Apple)',
      ],
    },
  ]),

  // 5. MS OFFICE (4 topic cards: Word, Excel, PowerPoint, Other Office)
  compTopic('ssc_comp_off_word', 'Computer · 5. MS Office', '5a. MS Word', 20, 'critical', [
    {
      id: 'comp_wrd_1',
      title: 'Formatting shortcuts',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Shortcut to make text bold. (Ans: Ctrl + B)',
        'Q: Shortcut to centre-align text. (Ans: Ctrl + E)',
        'Q: Shortcut to justify text. (Ans: Ctrl + J)',
      ],
    },
    {
      id: 'comp_wrd_2',
      title: 'Editing shortcuts',
      tags: ['EASY'],
      forms: [
        'Q: Shortcut to undo. (Ans: Ctrl + Z)',
        'Q: Shortcut to select all. (Ans: Ctrl + A)',
        'Q: Shortcut to print. (Ans: Ctrl + P)',
      ],
    },
    {
      id: 'comp_wrd_3',
      title: 'Features',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Which feature combines a main document with a data source to make personalised letters? (Ans: mail merge)',
        'Q: Which tool copies formatting from one text to another? (Ans: Format Painter)',
        'Q: Key for spell check. (Ans: F7)',
      ],
    },
    {
      id: 'comp_wrd_4',
      title: 'Views and layout',
      tags: ['EASY'],
      forms: [
        'Q: Which view shows how the document will look when printed? (Ans: Print Layout)',
        'Q: What are the two page orientations? (Ans: portrait and landscape)',
      ],
    },
  ]),

  compTopic('ssc_comp_off_excel', 'Computer · 5. MS Office', '5b. MS Excel', 25, 'critical', [
    {
      id: 'comp_xl_1',
      title: 'Cells and addressing',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: The intersection of a row and a column is called: (Ans: a cell)',
        'Q: Which is an absolute reference: A1, $A$1, A$1? (Ans: $A$1)',
      ],
    },
    {
      id: 'comp_xl_2',
      title: 'Formulas and functions',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Every formula starts with which sign? (Ans: =)',
        'Q: =SUM(A1:A3) where A1 = 2, A2 = 3 and A3 = 5. (Ans: 10)',
        'Q: Which function counts non-empty cells? (Ans: COUNTA)',
        'Q: Which function looks up a value in a table column? (Ans: VLOOKUP)',
      ],
    },
    {
      id: 'comp_xl_3',
      title: 'Limits and display',
      tags: ['HARD', 'TRAP'],
      forms: [
        'Q: How many rows does an .xlsx sheet have? (Ans: 1,048,576)',
        'Q: What does ##### in a cell usually mean? (Ans: the column is too narrow)',
      ],
    },
    {
      id: 'comp_xl_4',
      title: 'Shortcuts and sheets',
      tags: ['EASY'],
      forms: [
        'Q: Shortcut to insert a new worksheet. (Ans: Shift + F11)',
        'Q: Default name of the first worksheet. (Ans: Sheet1)',
      ],
    },
  ]),

  compTopic('ssc_comp_off_ppt', 'Computer · 5. MS Office', '5c. MS PowerPoint', 15, 'recommended', [
    {
      id: 'comp_ppt_1',
      title: 'Views and show controls',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Key to start the slide show from the beginning. (Ans: F5)',
        'Q: Shortcut to start the show from the current slide. (Ans: Shift + F5)',
      ],
    },
    {
      id: 'comp_ppt_2',
      title: 'Features',
      tags: ['EASY', 'CONCEPT'],
      forms: [
        'Q: Effects between slides are called: (Ans: transitions)',
        'Q: Effects applied to objects on a slide are called: (Ans: animations)',
      ],
    },
    {
      id: 'comp_ppt_3',
      title: 'File types',
      tags: ['HARD'],
      forms: ['Q: Which extension opens directly as a slide show? (Ans: .ppsx)'],
    },
  ]),

  compTopic('ssc_comp_off_other', 'Computer · 5. MS Office', '5d. Other Office Programs', 10, 'routine', [
    {
      id: 'comp_oth_1',
      title: 'Access and Outlook',
      tags: ['EASY'],
      forms: [
        'Q: Which MS Office program is a database? (Ans: Access)',
        'Q: Which MS Office program manages email? (Ans: Outlook)',
      ],
    },
  ]),

  // 6. INTERNET, BROWSERS, EMAIL AND NETWORKING
  compTopic('ssc_comp_net', 'Computer · 6. Internet & Networking', 'Internet, Browsers, Email & Networking', 30, 'critical', [
    {
      id: 'comp_net_1',
      title: 'Internet basics',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Who invented the World Wide Web? (Ans: Tim Berners-Lee)',
        'Q: URL stands for: (Ans: Uniform Resource Locator)',
        'Q: Which protocol is the secure version of HTTP? (Ans: HTTPS)',
      ],
    },
    {
      id: 'comp_net_2',
      title: 'Protocols',
      tags: ['HARD', 'TRAP'],
      forms: [
        'Q: Which protocol sends email? (Ans: SMTP)',
        'Q: Which protocols receive email? (Ans: POP3 and IMAP)',
        'Q: Which protocol transfers files between computers? (Ans: FTP)',
      ],
    },
    {
      id: 'comp_net_3',
      title: 'IP and DNS',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: DNS converts: (Ans: domain names to IP addresses)',
        'Q: IPv4 addresses are how many bits? (Ans: 32)',
      ],
    },
    {
      id: 'comp_net_4',
      title: 'Browsers and search engines',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Which is a search engine, not a browser: Chrome, Firefox, Google, Edge? (Ans: Google)',
        'Q: Which mode in a browser does not save browsing history? (Ans: private or incognito mode)',
      ],
    },
    {
      id: 'comp_net_5',
      title: 'Email',
      tags: ['EASY', 'TRAP'],
      forms: [
        "Q: In email, which field hides the recipient's address from others? (Ans: Bcc)",
        'Q: What does Cc stand for? (Ans: carbon copy)',
      ],
    },
    {
      id: 'comp_net_6',
      title: 'Downloading and uploading',
      tags: ['EASY'],
      forms: [
        'Q: Copying a file from the internet to your computer is: (Ans: downloading)',
        'Q: Sending a file from your computer to a server is: (Ans: uploading)',
      ],
    },
    {
      id: 'comp_net_7',
      title: 'Network types',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: A network covering one building is a: (Ans: LAN)',
        'Q: The largest network, the Internet, is a: (Ans: WAN)',
      ],
    },
    {
      id: 'comp_net_8',
      title: 'Network devices',
      tags: ['HARD', 'TRAP'],
      forms: [
        'Q: Which device connects different networks? (Ans: router)',
        'Q: Which device converts digital signals to analog and back? (Ans: modem)',
        'Q: Which device connects computers within a LAN? (Ans: switch)',
      ],
    },
    {
      id: 'comp_net_9',
      title: 'Topologies',
      tags: ['HARD', 'CONCEPT'],
      forms: ['Q: In which topology are all nodes connected to a central hub? (Ans: star)'],
    },
  ]),

  // 7. DATABASE AND SQL BASICS
  compTopic('ssc_comp_sql', 'Computer · 7. Database & SQL', 'Database & SQL Basics', 20, 'recommended', [
    {
      id: 'comp_sql_1',
      title: 'DBMS concepts',
      tags: ['EASY', 'CONCEPT'],
      forms: [
        'Q: A row in a table is called a: (Ans: record or tuple)',
        'Q: A column in a table is called a: (Ans: field or attribute)',
        'Q: Which key uniquely identifies each record? (Ans: primary key)',
      ],
    },
    {
      id: 'comp_sql_2',
      title: 'DBMS software',
      tags: ['EASY', 'TRAP'],
      forms: ['Q: Which is a database software: MySQL, Oracle, MS Access, or all of these? (Ans: all of these)'],
    },
    {
      id: 'comp_sql_3',
      title: 'SQL commands',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Which command retrieves data? (Ans: SELECT)',
        'Q: Which command removes a table and its structure? (Ans: DROP)',
        'Q: Which command removes rows but keeps the table? (Ans: DELETE)',
      ],
    },
    {
      id: 'comp_sql_4',
      title: 'SQL categories',
      tags: ['HARD', 'CONCEPT'],
      forms: [
        'Q: CREATE, ALTER and DROP belong to which category? (Ans: DDL)',
        'Q: COMMIT and ROLLBACK belong to which category? (Ans: TCL)',
        'Q: GRANT and REVOKE belong to which category? (Ans: DCL)',
      ],
    },
    {
      id: 'comp_sql_5',
      title: 'Clauses and functions',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Which clause filters rows? (Ans: WHERE)',
        'Q: Which clause sorts results? (Ans: ORDER BY)',
        'Q: Which function counts rows? (Ans: COUNT)',
      ],
    },
    {
      id: 'comp_sql_6',
      title: 'Relationships and normalisation',
      tags: ['HARD'],
      forms: ['Q: Normalisation is used to: (Ans: reduce data redundancy)'],
    },
  ]),

  // 8. ABBREVIATIONS AND TERMINOLOGY
  compTopic('ssc_comp_abbr', 'Computer · 8. Abbreviations & Terms', 'Abbreviations & Terminology', 20, 'critical', [
    {
      id: 'comp_ab_1',
      title: 'Common abbreviations',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: RAM stands for: (Ans: Random Access Memory)',
        'Q: USB stands for: (Ans: Universal Serial Bus)',
        'Q: GUI stands for: (Ans: Graphical User Interface)',
        'Q: ASCII stands for: (Ans: American Standard Code for Information Interchange)',
        'Q: HTML stands for: (Ans: HyperText Markup Language)',
        'Q: UPS stands for: (Ans: Uninterruptible Power Supply)',
      ],
    },
    {
      id: 'comp_ab_2',
      title: 'Abbreviations with look-alikes',
      tags: ['TRAP'],
      forms: [
        'Q: SIM stands for: (Ans: Subscriber Identity Module)',
        'Q: OCR stands for: (Ans: Optical Character Recognition)',
        'Q: PDF stands for: (Ans: Portable Document Format)',
      ],
    },
    {
      id: 'comp_ab_3',
      title: 'Terminology',
      tags: ['EASY', 'CONCEPT'],
      forms: [
        'Q: The process of starting a computer is called: (Ans: booting)',
        'Q: The smallest unit of a digital image is a: (Ans: pixel)',
        'Q: Text or an image that links to another page is a: (Ans: hyperlink)',
      ],
    },
    {
      id: 'comp_ab_4',
      title: 'Cache, cookies and buffers',
      tags: ['HARD', 'TRAP'],
      forms: [
        'Q: Small files that websites store on your computer: (Ans: cookies)',
        'Q: Temporary storage that smooths data transfer: (Ans: buffer)',
      ],
    },
    {
      id: 'comp_ab_5',
      title: 'Virtual memory and spooling',
      tags: ['HARD'],
      forms: ['Q: Use of hard-disk space as extra RAM is called: (Ans: virtual memory)'],
    },
  ]),

  // 9. CYBERSECURITY AND IT AWARENESS
  compTopic('ssc_comp_sec', 'Computer · 9. Cybersecurity & IT', 'Cybersecurity & IT Awareness', 25, 'critical', [
    {
      id: 'comp_sec_1',
      title: 'Types of malware',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Which malware replicates itself without attaching to a host file? (Ans: worm)',
        'Q: Malware disguised as useful software: (Ans: Trojan horse)',
        'Q: Malware that locks files and demands payment: (Ans: ransomware)',
        'Q: Software that secretly collects user information: (Ans: spyware)',
      ],
    },
    {
      id: 'comp_sec_2',
      title: 'Cyber attacks',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: Fraudulent emails that trick users into revealing passwords: (Ans: phishing)',
        'Q: Phishing done through SMS: (Ans: smishing)',
        'Q: An attack that floods a server with traffic to stop service: (Ans: DoS or DDoS)',
      ],
    },
    {
      id: 'comp_sec_3',
      title: 'Protection tools',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Which tool blocks unauthorised network access? (Ans: firewall)',
        'Q: Converting data into unreadable form to protect it: (Ans: encryption)',
        'Q: Logging in using a password and an OTP is: (Ans: two-factor authentication)',
      ],
    },
    {
      id: 'comp_sec_4',
      title: 'Cyber law and agencies',
      tags: ['HARD', 'CONCEPT'],
      forms: [
        'Q: In which year was the IT Act enacted in India? (Ans: 2000)',
        'Q: CERT-In stands for: (Ans: Indian Computer Emergency Response Team)',
      ],
    },
    {
      id: 'comp_sec_5',
      title: 'Digital India and fintech',
      tags: ['EASY', 'TRAP'],
      forms: [
        'Q: Which body developed UPI? (Ans: NPCI)',
        'Q: Which digital platform stores documents such as certificates in the cloud? (Ans: DigiLocker)',
      ],
    },
    {
      id: 'comp_sec_6',
      title: 'Emerging technology terms',
      tags: ['EASY', 'HARD'],
      forms: [
        'Q: What does IoT stand for? (Ans: Internet of Things)',
        'Q: SaaS stands for: (Ans: Software as a Service)',
        'Q: Technology that lets computers learn from data: (Ans: machine learning)',
      ],
    },
  ]),
];
