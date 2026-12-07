// Curated "what the examiner asks / tests" explanations for all 65 SSC CGL Computer Knowledge subtypes.
// Keeps every subtype's example questions (`forms`) intact while surfacing exact exam-angle cues.

export const COMPUTER_EXAMINER_TIPS: Record<string, string> = {
  // 1. Computer Basics & Classification (5)
  comp_bas_1: 'Matching each of the 5 computer generations cleanly to its switching element (1st Vacuum Tubes -> 2nd Transistors -> 3rd ICs -> 4th Microprocessors -> 5th AI/ULSI).',
  comp_bas_2: 'Classifying micro, mini, mainframe, supercomputer (weather/scientific), and hybrid (ICU ECG+computing) computers by scale and data type.',
  comp_bas_3: 'Recalling pioneers (Babbage, Ada Lovelace, Turing, Von Neumann), early milestones (ENIAC, UNIVAC), and India’s PARAM/Mihir supercomputers.',
  comp_bas_4: 'Recognizing core computing attributes (speed, accuracy, diligence, versatility, zero IQ) and GIGO (Garbage In, Garbage Out) principles.',
  comp_bas_5: 'Converting between Binary, Octal, Decimal, and Hexadecimal (noting A-F = 10-15) cleanly without bit-order reversal errors.',

  // 2. Hardware & Peripherals (8)
  comp_hw_1: 'Distinguishing ALU (arithmetic/logic), Control Unit (fetch/decode timing), and special CPU registers (Program Counter, MAR, MDR, Accumulator).',
  comp_hw_2: 'Comparing memory volatility (RAM vs. ROM/EPROM/EEPROM) and strict speed-vs-cost hierarchy (Registers -> Cache -> RAM -> SSD/HDD).',
  comp_hw_3: 'Enforcing binary 1024-step memory units (1 nibble = 4 bits, 1 byte = 8 bits, KB/MB/GB/TB) without slipping to decimal 1000 powers.',
  comp_hw_4: 'Contrasting magnetic (HDD), optical (CD ~700MB, DVD 4.7GB, Blu-ray 25GB), and solid-state (SSD flash, no moving parts) storage media.',
  comp_hw_5: 'Identifying purely input peripherals (scanner, trackball, joystick, light pen) and banking/exam optical-magnetic readers (MICR, OMR, OCR, BCR).',
  comp_hw_6: 'Separating impact printers (dot matrix, daisy wheel, line—strikes ribbon) from faster non-impact printers (laser, inkjet, thermal).',
  comp_hw_7: 'Matching external interfaces directly to signals/devices (HDMI audio+video, VGA analog video, RJ45 Ethernet networking, USB hot-plug).',
  comp_hw_8: 'Distinguishing system motherboard buses (unidirectional Address vs. bidirectional Data vs. Control bus) and BIOS/CMOS hardware chips.',

  // 3. Software & Programming Basics (6)
  comp_sw_1: 'Sorting System software (OS, device drivers, utilities) cleanly from Application software (Word, Excel, browsers, Tally).',
  comp_sw_2: 'Classifying Low-level (Machine binary 0/1, Assembly mnemonics) vs. High-level languages (Python, C, Java) and processor readability.',
  comp_sw_3: 'Contrasting Compiler (whole source at once -> fast run) vs. Interpreter (line-by-line debugging) vs. Assembler (assembly -> machine code).',
  comp_sw_4: 'Knowing Firmware stored in non-volatile ROM, BIOS startup diagnostics (POST power-on self test), and UEFI role during boot.',
  comp_sw_5: 'Distinguishing Open-source software (source accessible & modifiable like Linux) from proprietary freeware (no cost, closed code) and shareware.',
  comp_sw_6: 'Matching standard ANSI flowchart shapes (Oval start/stop, Parallelogram I/O, Rectangle process, Diamond decision/branch) accurately.',

  // 4. Operating Systems (Windows) (8)
  comp_os_1: 'Identifying core OS kernel duties (memory, process, file, device management, UI) vs. end-user application tasks.',
  comp_os_2: 'Distinguishing batch, time-sharing/multitasking, multi-user, and strict-deadline Real-Time OS (RTOS) examples.',
  comp_os_3: 'Recalling exact Windows productivity hotkeys (Ctrl+Shift+Esc Task Manager, Alt+Tab window switch, Win+L lock, Win+D desktop, Win+E Explorer).',
  comp_os_4: 'Testing file-explorer actions where traps swap Delete (Recycle Bin) vs. Shift+Delete (permanent bypass), F2 rename, F5 refresh, and Cut/Copy/Paste.',
  comp_os_5: 'Matching modern Office XML extensions (.docx, .xlsx, .pptx) vs. legacy (.doc/.xls), executable (.exe), batch (.bat), and compressed (.zip) types.',
  comp_os_6: 'Remembering the 9 reserved Windows filename characters (\\ / : * ? " < > |) that are illegal compared to underscore, hyphen, or space.',
  comp_os_7: 'Knowing built-in Windows utilities (Task Manager processes/CPU, Disk Defragmenter, Disk Cleanup, Snipping Tool, Control Panel/Settings).',
  comp_os_8: 'Recognizing mobile OS ecosystems & owners (Android-Google open source base, iOS-Apple, HarmonyOS) and mobile app formats.',

  // 5a. MS Word (4)
  comp_wrd_1: 'Testing formatting shortcuts where Ctrl+E (Centre) and Ctrl+J (Justify) often trap students expecting Ctrl+C or guessing.',
  comp_wrd_2: 'Checking universal editing hotkeys (Ctrl+Z undo, Ctrl+Y redo, Ctrl+H find & replace, Ctrl+K hyperlink, Ctrl+A select all, Ctrl+P print).',
  comp_wrd_3: 'Identifying high-frequency MS Word tools: Mail Merge (bulk personalised docs), Format Painter, Header/Footer, Footnote vs. Endnote, and F7 Spell Check.',
  comp_wrd_4: 'Distinguishing document views (Print Layout vs. Web vs. Outline vs. Read Mode) and Portrait vs. Landscape page orientation.',

  // 5b. MS Excel (4)
  comp_xl_1: 'Recognizing cell coordinates, Name Box vs. Formula Bar, and Absolute ($A$1), Relative (A1), and Mixed ($A1 / A$1) references.',
  comp_xl_2: 'Enforcing "=" formula prefix and distinguishing COUNT (numbers only) vs. COUNTA (non-empty) vs. COUNTBLANK, plus SUM, AVERAGE, IF, and VLOOKUP.',
  comp_xl_3: 'Recalling modern Excel grid limits (1,048,576 rows x 16,384 columns XFD), error codes (#VALUE!, #DIV/0!, #REF!, #NAME?), and ##### column-width alerts.',
  comp_xl_4: 'Matching Excel navigation/workbook shortcuts (Shift+F11 new sheet, Ctrl+; date, Ctrl+Shift+: time, Ctrl+Home A1) and default Sheet1 naming.',

  // 5c. MS PowerPoint (3)
  comp_ppt_1: 'Separating F5 (start slideshow from Slide 1) vs. Shift+F5 (from current slide), Esc exit, and Normal vs. Slide Sorter views.',
  comp_ppt_2: 'Distinguishing Slide Transitions (whole-slide entrance effects) from Animations (object/text motion inside a single slide) and Slide Master layouts.',
  comp_ppt_3: 'Distinguishing standard editable .pptx presentation files from direct auto-play .ppsx Slide Show files.',

  // 5d. Other Office Programs (1)
  comp_oth_1: 'Identifying core non-Word/Excel suite members: MS Access (RDBMS database), MS Outlook (email/calendar client), and OneNote.',

  // 6. Internet, Browsers, Email & Networking (9)
  comp_net_1: 'Separating Web (Tim Berners-Lee) from Internet (ARPANET), parsing URL anatomy, and checking HTTP vs. encrypted HTTPS (TLS/SSL).',
  comp_net_2: 'Pairing exact protocols to roles & ports: SMTP sends email (port 25/587), POP3/IMAP receive email, FTP/SFTP transfer files, HTTP/S browse.',
  comp_net_3: 'Distinguishing IPv4 (32-bit dotted quad, Classes A-E) vs. IPv6 (128-bit hex), MAC addresses (48-bit), and DNS domain-to-IP resolution.',
  comp_net_4: 'Separating Web Browsers (Chrome, Edge, Firefox, Safari) from Search Engines (Google, Bing, DuckDuckGo) and Private/Incognito behavior (no local history).',
  comp_net_5: 'Checking email addressing fields (To, Cc visible vs. Bcc hidden privacy!), Spam/Junk vs. Phishing, and attachment limits.',
  comp_net_6: 'Distinguishing directional file transfers (Downloading server->client vs. Uploading client->server) and bandwidth vs. throughput.',
  comp_net_7: 'Comparing network coverage ranges: PAN (Bluetooth) -> LAN (building) -> MAN (city) -> WAN (Internet global scale).',
  comp_net_8: 'Distinguishing OSI/hardware device duties cleanly: Repeater (boost signal), Hub (broadcast), Switch (LAN MAC table), Router (connect networks/IP), Modem (modulate/demodulate).',
  comp_net_9: 'Comparing topologies by fault tolerance and hub/cable design: Star (central hub), Bus (backbone), Ring (token), Mesh (redundant point-to-point).',

  // 7. Database & SQL Basics (6)
  comp_sql_1: 'Translating relational terminology: Relation = Table, Tuple = Row/Record, Attribute = Column/Field, plus Primary vs. Foreign vs. Candidate Keys.',
  comp_sql_2: 'Identifying relational DBMS platforms (MySQL, PostgreSQL, Oracle, SQL Server, MS Access) vs. spreadsheets or programming languages.',
  comp_sql_3: 'Distinguishing destructive/query SQL verbs: SELECT (read), INSERT/UPDATE, and TRAP differences between DELETE (rows, logged), TRUNCATE (all rows fast), and DROP (entire table structure).',
  comp_sql_4: 'Classifying SQL sub-languages cleanly: DDL (CREATE/ALTER/DROP schema), DML (SELECT/INSERT/UPDATE/DELETE data), TCL (COMMIT/ROLLBACK), DCL (GRANT/REVOKE).',
  comp_sql_5: 'Knowing SQL execution clauses (WHERE row filter vs. HAVING group filter, GROUP BY, ORDER BY ASC/DESC) and aggregate functions (COUNT, SUM, AVG, MAX, MIN).',
  comp_sql_6: 'Understanding why normalization (1NF, 2NF, 3NF, BCNF) is performed: minimize data redundancy and prevent update/insert/delete anomalies.',

  // 8. Abbreviations & Terminology (5)
  comp_ab_1: 'Recalling exact full forms for core computing acronyms (RAM, ROM, USB, GUI, ASCII, HTML, HTTP, UPS, CPU, ALU, BIOS) word-for-word.',
  comp_ab_2: 'Spotting slight single-word look-alike traps in full forms (SIM=Subscriber Identity, OCR=Optical Character Recognition, PDF=Portable Document Format, MICR, Wi-Fi).',
  comp_ab_3: 'Separating warm vs. cold booting, pixel resolution, hyperlink/anchor navigation, and clipboard copy-paste mechanics.',
  comp_ab_4: 'Distinguishing Web Cookies (browser-side user/session state files), Web Cache (speeding repeat fetches), and RAM Buffers (rate-matching queues).',
  comp_ab_5: 'Explaining Virtual Memory (paging overflow from RAM onto disk swap) vs. Spooling (queuing print/I/O jobs smoothly in background).',

  // 9. Cybersecurity & IT Awareness (6)
  comp_sec_1: 'Distinguishing malware behaviors strictly: Virus (needs host file), Worm (self-replicates across networks alone), Trojan (disguised safe app), Ransomware (encrypts+extorts), Spyware/Keylogger.',
  comp_sec_2: 'Identifying social-engineering and traffic attacks: Phishing (email), Smishing (SMS), Vishing (voice), Spoofing, Man-in-the-Middle, and DoS/DDoS flooding.',
  comp_sec_3: 'Matching defensive controls to threats: Firewall (packet filtering/block access), Antivirus, Encryption/Cryptography (plaintext->ciphertext), and 2FA/MFA.',
  comp_sec_4: 'Recalling Indian cyber law milestones (IT Act 2000, Section 66A struck down, DPDP Act), CERT-In national response team role, and digital signatures.',
  comp_sec_5: 'Linking Indian DPI/fintech platforms to operators cleanly: UPI & RuPay (NPCI), DigiLocker cloud certificates, UMANG, BHIM, and AEPS.',
  comp_sec_6: 'Recognizing modern IT terms clearly: IoT (connected physical sensors), Cloud tiers (SaaS/PaaS/IaaS), AI vs. Machine Learning, Blockchain, and Phishing defense.',
};
