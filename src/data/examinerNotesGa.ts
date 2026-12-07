// Curated "what the examiner asks / tests" explanations for all 84 SSC CGL General Awareness subtypes.
// Keeps every subtype's example questions (`forms`) intact while highlighting what the examiner tests.

export const GA_EXAMINER_TIPS: Record<string, string> = {
  // 1. History — Ancient India (6)
  ga_anc_1: 'Matching distinctive Harappan finds (Great Bath, dockyard, ploughed field, bronze girl) to exact sites and modern states/rivers.',
  ga_anc_2: 'Distinguishing the four Vedas, Upanishad themes, Rigvedic river names (Parushni=Ravi, Vitasta=Jhelum), and Later Vedic shifts.',
  ga_anc_3: 'Mapping key life sites (Lumbini, Bodh Gaya, Sarnath, Kushinagar), Triratnas/sects, and exact Kings/Presidents of the 4 Buddhist Councils.',
  ga_anc_4: 'Linking Mauryan/Gupta kings to classical texts (Arthashastra, Mudrarakshasa, Indica), Ashokan Rock Edicts, and Chinese pilgrims (Fa-Hien vs. Hiuen Tsang).',
  ga_anc_5: 'Connecting specific Prashastis & rock inscriptions (Junagadh->Rudradaman I, Prayag->Samudragupta, Aihole->Pulakeshin II) cleanly without swapping rulers.',
  ga_anc_6: 'Identifying landmark temple/monument builders across Pallavas, Cholas, Rashtrakutas, and Chalukyas (Ellora Kailasa->Krishna I).',

  // 1. History — Medieval India (5)
  ga_med_1: 'Recalling dynasty order (Slave->Khilji->Tughlaq->Sayyid->Lodi), landmark reforms (token currency, market control, iqta), and founders.',
  ga_med_2: 'Pinpointing major Mughal battles/years, mansabdari/religious policies, and exact court chronicles (Baburnama, Ain-i-Akbari, Badshahnama—trap swapping authors).',
  ga_med_3: 'Pairing 16th-17th century battles & treaties cleanly with exact year and opposing commanders/signatories (Chanderi, Haldighati, Purandar).',
  ga_med_4: 'Identifying founders, capitals (Hampi), and foreign travellers (Nicolo Conti, Abdur Razzaq) of Vijayanagara, Bahmani, Maratha, and Ahom states.',
  ga_med_5: 'Matching Bhakti/Sufi saints to regions, philosophies (Advaita, Vishishtadvaita), orders (Chishti, Suhrawardi), and founders.',

  // 1. History — Modern India (7)
  ga_mod_1: 'Tracing European trading factories and decisive battles (Plassey 1757, Wandiwash 1760, Buxar 1764) plus treaties transferring Diwani rights.',
  ga_mod_2: 'Matching 1857 revolt centres (Delhi, Kanpur, Lucknow, Jhansi, Bihar) directly to Indian leaders and British suppressing commanders.',
  ga_mod_3: 'Pinpointing founders, founding years, cities, and journals of 19th-century reform movements (Brahmo, Arya, Prarthana, Satyashodhak).',
  ga_mod_4: 'Sequencing INC sessions/presidents, Partition of Bengal (1905), Gandhian movements (1917-1942), and revolutionary timelines cleanly without year swaps.',
  ga_mod_5: 'Linking specific Acts/reforms (Doctrine of Lapse, Permanent Settlement, Ilbert Bill, Vernacular Press Act) to exact Governors-General vs. Viceroys.',
  ga_mod_6: 'Distinguishing British Constitutional Acts (1909 Separate Electorates, 1919 Dyarchy, 1935 Provincial Autonomy) and 1940-46 Missions.',
  ga_mod_7: 'Recalling key princely-state integration operations (Hyderabad Operation Polo, Junagadh, Kashmir), Reorganisation Acts, and early Five-Year milestones.',

  // 1. History — Art & Culture (5)
  ga_art_1: 'Mapping Sangeet Natak Akademi classical dances and exponents accurately to home states (traps swap Kuchipudi/Kathakali/Mohiniyattam/Sattriya).',
  ga_art_2: 'Connecting regional harvest/religious festivals, fairs (Hornbill, Pongal, Bihu, Pushkar), and local names directly to states.',
  ga_art_3: 'Identifying Nagara vs. Dravida vs. Vesara temple styles, UNESCO sites, and state locations across India.',
  ga_art_4: 'Pairing iconic Hindustani/Carnatic musicians (Ravi Shankar, Bismillah Khan, Zakir Hussain, Hariprasad Chaurasia) to their exact instrument and gharana.',
  ga_art_5: 'Differentiating regional folk dances, paintings (Madhubani, Warli, Pattachitra), and tribal art forms across central/eastern/NE states.',

  // 2. Polity & Constitution (13)
  ga_pol_1: 'Knowing Preamble keywords, the 42nd Amendment additions, borrowed constitutional sources (Ireland=DPSP, UK, US, Canada), and "Basic Structure".',
  ga_pol_2: 'Matching exact Fundamental Right articles (14-32), citizen-only vs. all-person rights (15, 16, 19, 29, 30), and basic protections.',
  ga_pol_3: 'Comparing Supreme Court Art 32 vs. broader High Court Art 226 writ powers and matching each of the 5 Latin writ meanings cleanly.',
  ga_pol_4: 'Identifying key DPSP articles (40 Panchayat, 44 UCC, 48A, 50, 51) and Article 51A Fundamental Duties added by the 42nd/86th Amendments.',
  ga_pol_5: 'Testing eligibility, electoral college exclusions, impeachment/ordinance powers, and historical first/second officeholders for President & VP.',
  ga_pol_6: 'Pinpointing Lok Sabha/Rajya Sabha quorum (1/10th), Money Bill Art 110 (Speaker certifies!), Art 112 Budget, Joint Sitting Art 108, and Question Hour rules.',
  ga_pol_7: 'Recalling SC/HC judge retirement ages (65 vs. 62), appointment/removal procedures, judicial review articles, and High Court territorial jurisdiction.',
  ga_pol_8: 'Distinguishing Governor powers (pardon limits vs. President), Art 356 President Rule, and Art 169 creation/abolition of State Legislative Councils.',
  ga_pol_9: 'Comparing 73rd Amendment (Panchayati Raj, 11th Schedule, 29 items) vs. 74th Amendment (Municipalities, 12th Schedule, 18 items) & committees (Balwant Rai/Ashok Mehta).',
  ga_pol_10: 'Separating Constitutional bodies (EC 324, Finance Comm 280, CAG 148, UPSC 315) from Statutory/Non-constitutional bodies (NITI, NHRC, SEBI) cleanly.',
  ga_pol_11: 'Knowing landmark Constitutional Amendments (42nd, 44th property right, 61st voting age 18, 73/74, 86th Art 21A, 101st GST, 106th Women Reservation).',
  ga_pol_12: 'Separating Art 352 National Emergency (war/armed rebellion), Art 356 State Emergency, and Art 360 Financial Emergency.',
  ga_pol_13: 'Matching Constitution Parts, Articles 5-11 Citizenship, All 12 Schedules (10th Anti-Defection, 8th 22 languages), and linguistic states.',

  // 3. Geography & Environment (9)
  ga_geo_1: 'Pinpointing mountain ranges, passes (Zoji La, Nathu La, Shipki La), highest peaks (K2/Kanchenjunga/Anamudi), plateaus, and coastal subdivisions.',
  ga_geo_2: 'Tracing Himalayan vs. Peninsular rivers (west-flowing Narmada/Tapi!), tributaries, ancient Vedic names, lakes, and flagship multipurpose dams.',
  ga_geo_3: 'Linking Indian soil types (Alluvial, Black Regur for cotton, Laterite) and monsoon drivers (western disturbances, El Nino, rainfall maxima) to crops/regions.',
  ga_geo_4: 'Counting exact Indian states along Tropic of Cancer (8), IST 82.5°E (5), and longest land borders (Bangladesh!) or coastal lengths (Gujarat!).',
  ga_geo_5: 'Matching Rabi/Kharif/Zaid cropping seasons, top crop-producing states, and major coal/iron/mica/petroleum belts (Jharia, Digboi, Kolar).',
  ga_geo_6: 'Recalling Census 2011 extremes precisely: highest/lowest literacy, sex ratio, population density, and decadal growth states/UTs.',
  ga_geo_7: 'Knowing global geographical extremes (longest/deepest/largest), major straits/canals, grasslands (Steppes, Pampas), and Ring of Fire boundaries.',
  ga_geo_8: 'Distinguishing atmospheric layers (Troposphere weather, Stratosphere ozone), winds, ocean currents (warm vs. cold), and rock types (igneous/sedimentary/metamorphic).',
  ga_geo_9: 'Locating India’s first/largest/famous National Parks, Biosphere Reserves, Project Tiger (1973), Ramsar wetlands, and major conservation acts.',

  // 4. Economy & Banking (8)
  ga_eco_1: 'Comparing GDP/GNP/NNP at Factor Cost vs. Market Price, Five-Year Plan models (Harrod-Domar vs. Mahalanobis), and NITI Aayog transformation.',
  ga_eco_2: 'Distinguishing RBI quantitative/qualitative tools (Repo, Reverse Repo, CRR, SLR, Bank Rate), note-issuing authority (Re 1 Finance Ministry), and RBI nationalisation.',
  ga_eco_3: 'Distinguishing Revenue vs. Capital receipts/expenditure, Fiscal vs. Primary Deficit, GST slab/Council structure, and direct vs. indirect taxes.',
  ga_eco_4: 'Pairing flagship central welfare/employment schemes (PMJDY, MGNREGA, Ayushman Bharat, PM-KISAN) with exact launch year, ministry, and target.',
  ga_eco_5: 'Understanding Balance of Payments (Current vs. Capital account), depreciation vs. devaluation, FEMA 1999, and foreign trade institutions.',
  ga_eco_6: 'Separating look-alike global agency HQs (World Bank/IMF in DC vs. WTO/WHO/ILO in Geneva vs. UNESCO Paris vs. NDB Shanghai) and founding years.',
  ga_eco_7: 'Contrasting CPI vs. WPI weights (services included in CPI!), inflation terms (stagflation, deflation, Phillips curve), and core inflation.',
  ga_eco_8: 'Knowing MSP agency roles (CACP recommends, Cabinet approves), agricultural revolutions (White, Blue, Yellow), and NABARD/cooperative credit.',

  // 5. General Science — Physics (6)
  ga_phy_1: 'Mapping physical quantities to exact SI units (force newton, power watt, energy joule, pressure pascal) and scalar vs. vector distinctions.',
  ga_phy_2: 'Matching everyday phenomena cleanly to Newton’s 1st/2nd/3rd Laws, momentum conservation, centripetal force, and g variations (poles vs. equator).',
  ga_phy_3: 'Separating concave vs. convex mirrors & lenses (image nature, Myopia->concave vs. Hypermetropia->convex) and dispersion/TIR/scattering phenomena.',
  ga_phy_4: 'Checking medium dependency (sound longitudinal & needs medium, no vacuum!), decibel/frequency limits, and temperature/heat transfer modes.',
  ga_phy_5: 'Applying Ohm’s Law, series vs. parallel equivalent traps, magnetic rules (Fleming’s L/R), and device conversions (generator vs. motor).',
  ga_phy_6: 'Linking subatomic particle discoverers (Thomson, Rutherford, Chadwick), X-rays/Nobel pioneers, nuclear fission vs. fusion, and radioactivity units.',

  // 5. General Science — Chemistry (5)
  ga_che_1: 'Identifying atomic numbers, periodic group trends (noble gases, halogens, lightest metal lithium), isotopes vs. isobars, and valency.',
  ga_che_2: 'Recalling pH scale anchors, indicators (litmus, phenolphthalein), and common vs. chemical names (baking soda, washing soda, bleaching powder, POP).',
  ga_che_3: 'Memorizing exact alloy compositions (Brass=Cu+Zn, Bronze=Cu+Sn, Solder=Pb+Sn, Stainless Steel) and rusting/galvanisation reactions.',
  ga_che_4: 'Knowing hydrocarbon families, LPG/CNG main constituents (butane/propane vs. methane), allotropes of carbon, and acid mixtures like Aqua Regia (3 HCl : 1 HNO3).',
  ga_che_5: 'Connecting pollutants to environmental effects (SO2/NOx acid rain, CO haemoglobin binding, CFC ozone depletion) and aerobic/anaerobic terms.',

  // 5. General Science — Biology (6)
  ga_bio_1: 'Matching organelles to nicknames/functions (mitochondria ATP powerhouse, ribosome protein, lysosome suicide bag) and plant vs. animal cell walls.',
  ga_bio_2: 'Connecting vitamin chemical names & deficiencies (A-C-D-E-K, B-complex), bacterial/viral/protozoan vs. genetic diseases cleanly without mix-ups.',
  ga_bio_3: 'Tracing xylem (water upward) vs. phloem (food bidirectional), photosynthesis inputs/site, plant hormones (auxin, ethylene), and symbiotic nitrogen fixers.',
  ga_bio_4: 'Recalling Mendelian inheritance laws, XX/XY chromosomes, blood-group universal donor/recipient (O- / AB+), and DNA/evolution milestones.',
  ga_bio_5: 'Distinguishing Animalia/Plantae phylum diagnostic traits (Platyhelminthes flatworms single opening, Arthropoda largest phylum, Echinodermata tube feet).',
  ga_bio_6: 'Identifying deficiency syndromes (Kwashiorkor protein, Marasmus protein+calorie, Goitre iodine) and key immunizations (BCG, DPT, OPV).',

  // 6. Current Affairs (2026 items) (8)
  ga_ca_1: 'Recalling high-level 2026 constitutional, defence (CDS/Army chief), judicial (CJI), and RBI/regulatory appointments accurately.',
  ga_ca_2: 'Tracking 2026 Nobel Prizes, Booker/literary awards, National/Padma honours, and film awards without confusing fields or co-laureates.',
  ga_ca_3: 'Pinpointing 2026 tournament winners, hosts (T20 WC, Asian Games, CWG), India medal tallies, and future multi-sport hosts (2028/2030).',
  ga_ca_4: 'Matching 2026 international summits (BRICS, G20, SCO, COP) accurately to exact host cities, countries, and key themes/declarations.',
  ga_ca_5: 'Verifying late-2026 RBI policy repo rate, Union Budget 2026-27 deficit/targets, global index ranks, and bilateral trade/FTA effective dates.',
  ga_ca_6: 'Checking 2026 state assembly election winners, new Chief Ministers, political parties/alliances, and key parliamentary governance updates.',
  ga_ca_7: 'Covering 2026 ISRO space missions (Gaganyaan, Aditya/Chandrayaan), defence tests, and newly enacted Indian statutes/rules replacing colonial acts.',
  ga_ca_8: 'Following 2026 Blue Flag beaches, Ramsar additions, national e-waste/green district firsts, GI tags, and tribal/heritage commemoration days.',

  // 7. Static GK & Miscellaneous (6)
  ga_st_1: 'Matching Bharat Ratna/Padma/Khel Ratna milestones (first recipients, 2021 renaming, years) accurately without timeline slips.',
  ga_st_2: 'Recalling sports governing body HQs (BCCI, ICC, IOC), Olympic/Asian Indian pioneers, cup-to-sport links, and upcoming hosts.',
  ga_st_3: 'Pairing famous freedom-era and literary books directly to authors (Discovery of India, Gitanjali, Wings of Fire, Hind Swaraj).',
  ga_st_4: 'Distinguishing high-frequency national vs. international calendar days (Environment June 5, Science Feb 28, Teachers Sept 5 vs Oct 5) accurately.',
  ga_st_5: 'Separating UN specialised agencies by city (UNESCO Paris vs. WHO/WTO/ILO Geneva vs. UNICEF NY vs. FAO Rome) without headquarter confusion.',
  ga_st_6: 'Covering introductory computing GK embedded inside GA (inventors, basic abbreviations like CPU/RAM/ROM/HTTP).',
};
