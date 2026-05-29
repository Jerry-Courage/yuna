/**
 * Expanded content seed — rich flashcards with images, diagram-based quiz questions,
 * organized by topic, tagged by course and level.
 *
 * Run with: npx tsx src/lib/seed-content.ts
 */
import Database from "better-sqlite3";
import path from "path";
import { randomUUID } from "crypto";

const dbPath = path.join(process.cwd(), "examglow.db");
const db = new Database(dbPath);
db.pragma("journal_mode = WAL");

// ── helpers ──────────────────────────────────────────────────────────────────
function upsertDeck(subject: string, name: string, desc: string, img: string | null, course = "Cambridge IGCSE", level = "IGCSE"): string {
  const row = db.prepare("SELECT id FROM flashcard_decks WHERE subject=? AND name=?").get(subject, name) as any;
  if (row) return row.id;
  const id = randomUUID();
  db.prepare("INSERT INTO flashcard_decks (id,subject,name,description,image_url,course,level) VALUES (?,?,?,?,?,?,?)").run(id, subject, name, desc, img, course, level);
  return id;
}

function card(deckId: string, front: string, back: string, topic: string, imageUrl: string | null = null) {
  if (db.prepare("SELECT id FROM flashcards WHERE deck_id=? AND front=?").get(deckId, front)) return;
  db.prepare("INSERT INTO flashcards (id,deck_id,front,back,topic,image_url) VALUES (?,?,?,?,?,?)").run(randomUUID(), deckId, front, back, topic, imageUrl);
}

function updateCount(deckId: string) {
  db.prepare("UPDATE flashcard_decks SET card_count=(SELECT COUNT(*) FROM flashcards WHERE deck_id=?) WHERE id=?").run(deckId, deckId);
}

function upsertQuiz(subject: string, title: string, desc: string, seconds: number, img: string | null, course = "Cambridge IGCSE", level = "IGCSE"): string {
  const row = db.prepare("SELECT id FROM quiz_sets WHERE subject=? AND title=?").get(subject, title) as any;
  if (row) return row.id;
  const id = randomUUID();
  db.prepare("INSERT INTO quiz_sets (id,subject,title,description,time_limit_seconds,image_url,course,level) VALUES (?,?,?,?,?,?,?,?)").run(id, subject, title, desc, seconds, img, course, level);
  return id;
}

function q(qsId: string, question: string, a: string, b: string, c: string, d: string, ans: string, exp: string, topic: string, ord: number, imgUrl: string | null = null) {
  if (db.prepare("SELECT id FROM quiz_questions WHERE quiz_set_id=? AND question=?").get(qsId, question)) return;
  db.prepare("INSERT INTO quiz_questions (id,quiz_set_id,question,option_a,option_b,option_c,option_d,correct_answer,explanation,topic,sort_order,image_url) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)").run(randomUUID(), qsId, question, a, b, c, d, ans, exp, topic, ord, imgUrl);
}

// ── Migrate: add new columns if missing ──────────────────────────────────────
for (const sql of [
  "ALTER TABLE flashcard_decks ADD COLUMN course TEXT DEFAULT 'Cambridge IGCSE'",
  "ALTER TABLE flashcard_decks ADD COLUMN level TEXT DEFAULT 'IGCSE'",
  "ALTER TABLE flashcards ADD COLUMN image_url TEXT",
  "ALTER TABLE quiz_sets ADD COLUMN course TEXT DEFAULT 'Cambridge IGCSE'",
  "ALTER TABLE quiz_sets ADD COLUMN level TEXT DEFAULT 'IGCSE'",
  "ALTER TABLE user_profiles ADD COLUMN subjects TEXT",
]) {
  try { db.prepare(sql).run(); } catch {}
}

// ════════════════════════════════════════════════════════════════════════════
// BIOLOGY — CELLS & ORGANISATION (with diagram images)
// ════════════════════════════════════════════════════════════════════════════
console.log("🧬 Biology: Cells & Organisation deck…");
const bioCellDeck = upsertDeck("Biology","Cells & Organisation","Cell structure, organelles, and organisation of living things — with diagrams.","https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=800&q=80");

// Diagram-based cards with real educational images
card(bioCellDeck,"Label the parts of an animal cell shown in the diagram. What is structure A (the large oval structure controlling cell activities)?","Structure A is the NUCLEUS — contains DNA (chromosomes) and controls all cell activities including protein synthesis via mRNA.","Cell Structure","https://upload.wikimedia.org/wikipedia/commons/thumb/3/37/Animal_cell_structure_en.svg/640px-Animal_cell_structure_en.svg.png");
card(bioCellDeck,"In the plant cell diagram, what is the large central structure filled with cell sap?","The VACUOLE — a large, permanent, membrane-bound sac filled with cell sap. Maintains turgor pressure and keeps the cell rigid.","Cell Structure","https://upload.wikimedia.org/wikipedia/commons/thumb/d/d8/Plant_cell_structure_svg_labels.svg/640px-Plant_cell_structure_svg_labels.svg.png");
card(bioCellDeck,"What are the green disc-shaped organelles in plant cells that contain chlorophyll?","CHLOROPLASTS — contain chlorophyll which absorbs light energy for photosynthesis. Found only in plant cells and algae. Have a double membrane and internal thylakoid membranes.","Cell Structure","https://upload.wikimedia.org/wikipedia/commons/thumb/d/d8/Plant_cell_structure_svg_labels.svg/640px-Plant_cell_structure_svg_labels.svg.png");
card(bioCellDeck,"What is the function of the mitochondria?","Site of AEROBIC RESPIRATION — produces ATP energy. Has a folded inner membrane (cristae) to maximise surface area for respiration enzymes. More mitochondria = more active cell (e.g. muscle cells).","Cell Biology",null);
card(bioCellDeck,"What is the difference between a cell, tissue, organ, and organ system?","CELL: smallest unit of life. TISSUE: group of similar cells (e.g. muscle tissue). ORGAN: different tissues working together (e.g. heart). ORGAN SYSTEM: group of organs (e.g. circulatory system). ORGANISM: complete living thing.","Organisation",null);
card(bioCellDeck,"What structures are present in plant cells but NOT animal cells?","1. Cell wall (cellulose — rigid support)\n2. Chloroplasts (photosynthesis)\n3. Large permanent vacuole (cell sap, turgor)\nRemember: animal cells have none of these three.","Cell Structure",null);
card(bioCellDeck,"What is the function of the cell membrane?","Controls which substances enter and leave the cell. It is a SELECTIVELY PERMEABLE phospholipid bilayer. Allows small/non-polar molecules through freely; uses proteins for larger/polar molecules.","Cell Biology",null);
card(bioCellDeck,"What is the function of ribosomes?","Site of PROTEIN SYNTHESIS — translate mRNA into polypeptide chains (proteins). Found free in cytoplasm and on rough endoplasmic reticulum. Very small — only visible with electron microscope.","Cell Biology",null);
card(bioCellDeck,"What is the role of the Golgi body?","Modifies, packages, and dispatches proteins and lipids in vesicles. Receives proteins from rough ER, processes them, and sends them to their destination (cell membrane, lysosomes, or secretion).","Cell Biology",null);
card(bioCellDeck,"What is the difference between prokaryotic and eukaryotic cells?","PROKARYOTIC (bacteria): no nucleus, no membrane-bound organelles, smaller (1–10 μm), circular DNA, has cell wall (not cellulose). EUKARYOTIC (plants, animals, fungi): has nucleus, membrane-bound organelles, larger (10–100 μm).","Cell Structure",null);
updateCount(bioCellDeck);

// ── Biology: Transport in Cells deck ─────────────────────────────────────────
console.log("🧬 Biology: Transport in Cells deck…");
const bioTransportDeck = upsertDeck("Biology","Transport in Cells","Diffusion, osmosis, and active transport with exam-focused definitions.","https://images.unsplash.com/photo-1576086213369-97a306d36557?w=800&q=80");
card(bioTransportDeck,"Define diffusion with the full mark-scheme definition.","The NET MOVEMENT of particles from a region of HIGHER concentration to a region of LOWER concentration, down the concentration gradient. It is PASSIVE (no ATP required).","Diffusion",null);
card(bioTransportDeck,"What factors increase the rate of diffusion?","1. Steeper concentration gradient\n2. Larger surface area\n3. Higher temperature (more kinetic energy)\n4. Shorter diffusion distance\n5. Smaller molecule size\nRemember: GCSD-T (Gradient, Concentration, Surface area, Distance, Temperature)","Diffusion",null);
card(bioTransportDeck,"Define osmosis with the full mark-scheme definition.","The NET MOVEMENT of WATER MOLECULES from a region of HIGHER water potential to a region of LOWER water potential, across a PARTIALLY PERMEABLE MEMBRANE. Passive — no ATP needed.","Osmosis",null);
card(bioTransportDeck,"What happens to an animal cell placed in a hypotonic solution (lower solute concentration than cell)?","Water enters the cell by osmosis (cell has lower water potential). The cell SWELLS and may BURST (LYSIS). In a hypertonic solution, water leaves and the cell CRENATES (shrinks).","Osmosis","https://upload.wikimedia.org/wikipedia/commons/thumb/d/d8/Osmotic_pressure_on_blood_cells_diagram.svg/640px-Osmotic_pressure_on_blood_cells_diagram.svg.png");
card(bioTransportDeck,"What happens to a plant cell in a hypertonic solution?","Water leaves by osmosis. The vacuole shrinks, the cell membrane pulls away from the cell wall — this is called PLASMOLYSIS. The cell becomes FLACCID. In a hypotonic solution, water enters and the cell becomes TURGID (rigid).","Osmosis",null);
card(bioTransportDeck,"Define active transport.","The movement of molecules or ions across a membrane AGAINST their concentration gradient (from low to high concentration), using ENERGY (ATP) and CARRIER PROTEINS. Used in root hair cells (mineral ions) and small intestine (glucose).","Active Transport",null);
card(bioTransportDeck,"How does active transport differ from diffusion?","Active transport: against concentration gradient, requires ATP, uses carrier proteins, can be stopped by metabolic poisons.\nDiffusion: down concentration gradient, no ATP, no carrier proteins needed, cannot be stopped by metabolic poisons.","Active Transport",null);
card(bioTransportDeck,"What is the role of carrier proteins in active transport?","Carrier proteins span the membrane and change shape to move specific molecules across. They require ATP to change shape. Each carrier protein is specific to one type of molecule (like a lock and key).","Active Transport",null);
updateCount(bioTransportDeck);

// ── Biology: Photosynthesis & Respiration deck ───────────────────────────────
console.log("🧬 Biology: Photosynthesis & Respiration deck…");
const bioEnergyDeck = upsertDeck("Biology","Photosynthesis & Respiration","Energy processes in living organisms — equations, factors, and exam tips.","https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?w=800&q=80");
card(bioEnergyDeck,"Write the word equation for photosynthesis.","Carbon dioxide + Water → Glucose + Oxygen\n(Light energy absorbed by chlorophyll)\nSymbol: 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂","Photosynthesis",null);
card(bioEnergyDeck,"What are the three limiting factors of photosynthesis?","1. LIGHT INTENSITY — more light = faster rate (up to saturation point)\n2. CO₂ CONCENTRATION — more CO₂ = faster rate (major greenhouse limiting factor)\n3. TEMPERATURE — rises with temp until enzymes denature (~40°C)\nOnly ONE factor limits at any given moment.","Photosynthesis",null);
card(bioEnergyDeck,"What does a graph of photosynthesis rate vs light intensity look like?","Starts at zero in darkness, rises linearly as light increases, then PLATEAUS (levels off) when another factor becomes limiting (CO₂ or temperature). The plateau shows the new limiting factor.","Photosynthesis","https://upload.wikimedia.org/wikipedia/commons/thumb/4/49/Photosynthesis_yield_graph.svg/640px-Photosynthesis_yield_graph.svg.png");
card(bioEnergyDeck,"Write the word equation for aerobic respiration.","Glucose + Oxygen → Carbon dioxide + Water (+ ATP energy)\nSymbol: C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O\nOccurs in MITOCHONDRIA. Releases large amounts of ATP.","Respiration",null);
card(bioEnergyDeck,"Write the word equation for anaerobic respiration in animals.","Glucose → Lactic acid (+ small amount of ATP)\nOccurs in cytoplasm. Causes muscle fatigue. Lactic acid must be oxidised during recovery (oxygen debt).","Respiration",null);
card(bioEnergyDeck,"Write the word equation for anaerobic respiration in yeast.","Glucose → Ethanol + Carbon dioxide (+ small amount of ATP)\nThis is FERMENTATION. Used in bread-making (CO₂ makes dough rise) and brewing (ethanol produced).","Respiration",null);
card(bioEnergyDeck,"What is the oxygen debt?","After anaerobic exercise, extra oxygen is needed to oxidise lactic acid back to CO₂ and water. This is the OXYGEN DEBT — why you keep breathing heavily after exercise stops.","Respiration",null);
card(bioEnergyDeck,"How is glucose used after photosynthesis?","1. Respiration (energy release)\n2. Making cellulose (cell walls)\n3. Making starch (storage in leaves/roots)\n4. Making amino acids (with nitrate ions from soil)\n5. Making lipids (fats/oils for storage in seeds)","Photosynthesis",null);
updateCount(bioEnergyDeck);

// ── Biology: Genetics deck ───────────────────────────────────────────────────
console.log("🧬 Biology: Genetics & Inheritance deck…");
const bioGeneticsDeck = upsertDeck("Biology","Genetics & Inheritance","DNA, chromosomes, Punnett squares, and inheritance patterns.","https://images.unsplash.com/photo-1530026405186-ed1f139313f8?w=800&q=80");
card(bioGeneticsDeck,"What is the structure of DNA?","DNA is a DOUBLE HELIX made of two polynucleotide strands. Each nucleotide has: phosphate group + deoxyribose sugar + one of four bases (A, T, C, G). Base pairing: A-T and C-G (complementary base pairs).","DNA & Chromosomes","https://upload.wikimedia.org/wikipedia/commons/thumb/4/4c/DNA_Structure%2BKey%2BLabelled.pn_NoBB.png/640px-DNA_Structure%2BKey%2BLabelled.pn_NoBB.png");
card(bioGeneticsDeck,"What is the difference between dominant and recessive alleles?","DOMINANT allele: always expressed when present (even one copy). Written as capital letter (e.g. B).\nRECESSIVE allele: only expressed when two copies present (homozygous recessive). Written as lowercase (e.g. b).","Inheritance",null);
card(bioGeneticsDeck,"What is the difference between homozygous and heterozygous?","HOMOZYGOUS: two identical alleles (BB or bb). Can be homozygous dominant (BB) or homozygous recessive (bb).\nHETEROZYGOUS: two different alleles (Bb). The dominant allele is expressed.","Inheritance",null);
card(bioGeneticsDeck,"How do you draw a Punnett square for a monohybrid cross?","1. Write parents' genotypes (P)\n2. Write gametes (G) — one allele each\n3. Draw 2×2 grid\n4. Fill in offspring genotypes\n5. State phenotype ratio (e.g. 3:1)\n6. State probability (e.g. 25% chance of bb)","Inheritance",null);
card(bioGeneticsDeck,"What is cystic fibrosis and how is it inherited?","Cystic fibrosis is caused by a RECESSIVE allele (f). Both parents must carry at least one 'f' allele. Affected individuals are homozygous recessive (ff). Carriers are heterozygous (Ff) — unaffected but can pass it on.","Genetic Diseases",null);
card(bioGeneticsDeck,"What is Huntington's disease and how is it inherited?","Huntington's is caused by a DOMINANT allele (H). Only ONE copy of the allele causes the disease. Affected individuals are Hh or HH. Children of an affected parent have a 50% chance of inheriting it.","Genetic Diseases",null);
card(bioGeneticsDeck,"How is sex determined in humans?","Females: XX (two X chromosomes)\nMales: XY (one X, one Y chromosome)\nAll eggs carry X. Sperm carry either X or Y. If Y sperm fertilises egg → male (XY). If X sperm → female (XX). 50:50 probability each pregnancy.","Sex Determination",null);
card(bioGeneticsDeck,"What is codominance? Give an example.","Both alleles are expressed equally in the phenotype — neither is dominant. Example: Blood type AB — both I^A and I^B alleles expressed, producing both A and B antigens. Written with superscripts, not capital/lowercase.","Inheritance",null);
updateCount(bioGeneticsDeck);

// ════════════════════════════════════════════════════════════════════════════
// CHEMISTRY — with diagram-based cards
// ════════════════════════════════════════════════════════════════════════════
console.log("⚗️ Chemistry: Atomic Structure deck…");
const chemAtomDeck = upsertDeck("Chemistry","Atomic Structure & Periodic Table","Atoms, isotopes, electronic configuration, and periodic trends.","https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=800&q=80");
card(chemAtomDeck,"Draw and label the Bohr model of a sodium atom (atomic number 11).","Sodium has 11 protons and 11 neutrons in the nucleus. Electrons: shell 1 = 2, shell 2 = 8, shell 3 = 1. Electronic configuration: 2,8,1. The single outer electron makes it very reactive.","Atomic Structure","https://upload.wikimedia.org/wikipedia/commons/thumb/9/93/Bohr_atom_model.svg/640px-Bohr_atom_model.svg.png");
card(chemAtomDeck,"What are the three subatomic particles and their properties?","PROTON: charge +1, mass 1, in nucleus\nNEUTRON: charge 0, mass 1, in nucleus\nELECTRON: charge -1, mass ~1/1840, in shells\nAtomic number = protons. Mass number = protons + neutrons.","Atomic Structure",null);
card(chemAtomDeck,"What are isotopes? Give an example.","Atoms of the SAME ELEMENT with the SAME number of protons but DIFFERENT numbers of neutrons. Same atomic number, different mass number.\nExample: Carbon-12 (6p, 6n) and Carbon-14 (6p, 8n). Same chemical properties, different physical properties.","Atomic Structure",null);
card(chemAtomDeck,"What is the trend in reactivity going DOWN Group 1 (alkali metals)?","Reactivity INCREASES down Group 1. The outer electron is in a higher energy shell, further from the nucleus, less strongly attracted. It is more easily lost. Li < Na < K < Rb < Cs.","Periodic Table",null);
card(chemAtomDeck,"What is the trend in reactivity going DOWN Group 7 (halogens)?","Reactivity DECREASES down Group 7. The incoming electron goes into a higher shell, further from the nucleus, less strongly attracted. Harder to gain an electron. F > Cl > Br > I.","Periodic Table",null);
card(chemAtomDeck,"What are the properties of transition metals?","Hard, high melting points, high density, good conductors. Form COLOURED compounds (e.g. CuSO₄ is blue, Fe₂O₃ is red). Can act as CATALYSTS (Fe in Haber process, V₂O₅ in Contact process). Can form multiple ions (Fe²⁺ and Fe³⁺).","Periodic Table",null);
card(chemAtomDeck,"What is the electronic configuration of chlorine (atomic number 17)?","2, 8, 7. Chlorine has 7 outer electrons — needs 1 more to complete its outer shell. This is why it forms Cl⁻ ions (gains 1 electron) and has a valency of 1 in covalent compounds.","Atomic Structure",null);
updateCount(chemAtomDeck);

console.log("⚗️ Chemistry: Bonding & Structure deck…");
const chemBondDeck = upsertDeck("Chemistry","Bonding & Structure","Ionic, covalent, and metallic bonding with structure diagrams.","https://images.unsplash.com/photo-1603126857599-f6e157fa2fe6?w=800&q=80");
card(chemBondDeck,"Draw a dot-and-cross diagram for NaCl (sodium chloride).","Na (2,8,1) transfers its outer electron to Cl (2,8,7). Na becomes Na⁺ (2,8) and Cl becomes Cl⁻ (2,8,8). The ionic bond is the electrostatic attraction between Na⁺ and Cl⁻ ions in a giant ionic lattice.","Ionic Bonding","https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Sodium-chloride-3D-ionic.png/640px-Sodium-chloride-3D-ionic.png");
card(chemBondDeck,"Draw a dot-and-cross diagram for water (H₂O).","Oxygen (6 outer electrons) shares one electron with each of two hydrogen atoms. Each O-H bond is a single covalent bond. Water has 2 bonding pairs and 2 lone pairs — bent shape, bond angle ~104.5°.","Covalent Bonding","https://upload.wikimedia.org/wikipedia/commons/thumb/b/b7/H2O_2D_labelled.svg/640px-H2O_2D_labelled.svg.png");
card(chemBondDeck,"Why do ionic compounds have high melting points?","Ionic compounds form GIANT IONIC LATTICES — millions of ions held together by strong electrostatic forces in all directions. A large amount of energy is needed to overcome these forces and separate the ions.","Ionic Bonding",null);
card(chemBondDeck,"Why does diamond have an extremely high melting point?","Diamond has a GIANT COVALENT LATTICE — each carbon atom is covalently bonded to 4 others in a tetrahedral arrangement. Every bond must be broken to melt it. Thousands of strong C-C bonds = very high melting point (~3550°C).","Giant Covalent",null);
card(chemBondDeck,"Why does graphite conduct electricity?","In graphite, each carbon is bonded to only 3 others, leaving one DELOCALISED electron per carbon. These electrons can move freely along the layers, carrying charge. This makes graphite a good conductor (unlike other non-metals).","Giant Covalent",null);
card(chemBondDeck,"Why are metals good conductors of electricity?","Metals have a GIANT METALLIC STRUCTURE — positive metal ions in a lattice surrounded by a 'sea' of DELOCALISED electrons. These free electrons can move through the lattice, carrying electrical charge.","Metallic Bonding",null);
card(chemBondDeck,"Why are simple molecular substances (like CO₂) gases at room temperature?","Simple molecules have WEAK INTERMOLECULAR FORCES between them (not strong covalent bonds). Very little energy is needed to overcome these forces. The covalent bonds within the molecule are strong, but they don't need to be broken to melt/boil.","Simple Molecular",null);
updateCount(chemBondDeck);

// ════════════════════════════════════════════════════════════════════════════
// PHYSICS — with diagram-based cards
// ════════════════════════════════════════════════════════════════════════════
console.log("⚡ Physics: Forces & Motion deck…");
const physForcesDeck = upsertDeck("Physics","Forces & Motion","SUVAT, Newton's laws, velocity-time graphs, and momentum.","https://images.unsplash.com/photo-1567930785238-e8ca9e29b7ed?w=800&q=80");
card(physForcesDeck,"What does a velocity-time graph look like for an object at terminal velocity?","The graph shows velocity INCREASING (curved, gradient decreasing) then becoming a HORIZONTAL STRAIGHT LINE at terminal velocity. Gradient = 0 means acceleration = 0 means resultant force = 0 (weight = drag).","Motion Graphs","https://upload.wikimedia.org/wikipedia/commons/thumb/c/cf/Velocity_vs_time_graph.svg/640px-Velocity_vs_time_graph.svg.png");
card(physForcesDeck,"What are the four SUVAT equations?","v = u + at\ns = ½(u+v)t\ns = ut + ½at²\nv² = u² + 2as\nWhere: s=displacement, u=initial velocity, v=final velocity, a=acceleration, t=time. List known variables first, then choose the equation with one unknown.","SUVAT",null);
card(physForcesDeck,"State Newton's Three Laws of Motion.","1st: Object stays at rest or constant velocity unless a resultant force acts on it (inertia).\n2nd: F = ma — resultant force = mass × acceleration.\n3rd: Every action has an equal and opposite reaction on the OTHER object.","Newton's Laws",null);
card(physForcesDeck,"What is the difference between mass and weight?","MASS: amount of matter in an object (kg). Constant everywhere.\nWEIGHT: gravitational force on an object (N). W = mg. Varies with gravitational field strength (g = 10 N/kg on Earth, 1.6 N/kg on Moon).","Forces",null);
card(physForcesDeck,"What is the principle of conservation of momentum?","In a CLOSED SYSTEM (no external forces), the TOTAL MOMENTUM before a collision = TOTAL MOMENTUM after. p = mv. Momentum is a vector — direction matters. Always check signs in calculations.","Momentum",null);
card(physForcesDeck,"What is the difference between elastic and inelastic collisions?","ELASTIC: kinetic energy is conserved (e.g. ideal gas molecules). Total KE before = total KE after.\nINELASTIC: kinetic energy is NOT conserved — some is converted to heat, sound, or deformation. Momentum is still conserved in both.","Momentum",null);
card(physForcesDeck,"A car of mass 1000 kg accelerates from 0 to 30 m/s in 10 s. Calculate the force.","a = (v-u)/t = (30-0)/10 = 3 m/s²\nF = ma = 1000 × 3 = 3000 N\nAlways show: find acceleration first, then apply F=ma.","SUVAT",null);
updateCount(physForcesDeck);

console.log("⚡ Physics: Electricity & Circuits deck…");
const physElecDeck = upsertDeck("Physics","Electricity & Circuits","Current, voltage, resistance, series/parallel circuits, and I-V graphs.","https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&q=80");
card(physElecDeck,"What does an I-V graph look like for an ohmic resistor?","A STRAIGHT LINE through the origin. Gradient = 1/R (constant resistance). Ohm's Law applies: V = IR. The resistance stays constant as voltage increases (at constant temperature).","I-V Graphs","https://upload.wikimedia.org/wikipedia/commons/thumb/b/b4/Ohm%27s_Law_Graph.svg/640px-Ohm%27s_Law_Graph.svg.png");
card(physElecDeck,"What does an I-V graph look like for a filament bulb?","An S-shaped curve — gradient DECREASES as voltage increases. Resistance INCREASES with temperature (filament heats up, more vibration impedes electron flow). Not ohmic.","I-V Graphs",null);
card(physElecDeck,"What does an I-V graph look like for a diode?","Near-zero current in REVERSE BIAS. Sudden large current in FORWARD BIAS above ~0.6V. Diodes only allow current in one direction — used in rectification.","I-V Graphs",null);
card(physElecDeck,"What are the rules for series circuits?","1. Current is the SAME throughout (I₁ = I₂ = I₃)\n2. Voltages ADD UP (V_total = V₁ + V₂ + V₃)\n3. Total resistance = R₁ + R₂ + R₃ (increases)\n4. If one component fails, the whole circuit breaks.","Circuits",null);
card(physElecDeck,"What are the rules for parallel circuits?","1. Voltage is the SAME across each branch\n2. Currents ADD UP (I_total = I₁ + I₂ + I₃)\n3. 1/R_total = 1/R₁ + 1/R₂ (total resistance LESS than smallest)\n4. If one branch fails, others still work.","Circuits",null);
card(physElecDeck,"Calculate the total resistance of 6Ω and 3Ω in parallel.","1/R = 1/6 + 1/3 = 1/6 + 2/6 = 3/6 = 1/2\nR = 2Ω\nNote: total resistance (2Ω) is LESS than the smallest individual resistance (3Ω). Always the case in parallel.","Circuits",null);
card(physElecDeck,"What is the formula for electrical power?","P = IV = I²R = V²/R\nPower (W) = Current (A) × Voltage (V)\nEnergy transferred: E = Pt = VIt\nUnits: Watts (W) or Joules per second (J/s)","Power & Energy",null);
updateCount(physElecDeck);

// ════════════════════════════════════════════════════════════════════════════
// MATHEMATICS — with diagram-based cards
// ════════════════════════════════════════════════════════════════════════════
console.log("📐 Mathematics: Geometry & Trigonometry deck…");
const mathGeomDeck = upsertDeck("Mathematics","Geometry & Trigonometry","Circle theorems, Pythagoras, SOHCAHTOA, sine/cosine rules with diagrams.","https://images.unsplash.com/photo-1509228468518-180dd4864904?w=800&q=80");
card(mathGeomDeck,"In the diagram, angle at centre = 2 × angle at circumference. What is this circle theorem?","CIRCLE THEOREM 1: The angle subtended at the CENTRE is TWICE the angle subtended at the CIRCUMFERENCE from the same arc. If centre angle = 100°, circumference angle = 50°.","Circle Theorems","https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/Circle-withsegments.svg/640px-Circle-withsegments.svg.png");
card(mathGeomDeck,"What is the circle theorem for angles in the same segment?","CIRCLE THEOREM 2: Angles in the SAME SEGMENT are EQUAL. Any two angles subtended by the same chord on the same side of the chord are equal.","Circle Theorems",null);
card(mathGeomDeck,"What is the circle theorem for a cyclic quadrilateral?","CIRCLE THEOREM 4: Opposite angles in a CYCLIC QUADRILATERAL add up to 180° (they are supplementary). A cyclic quadrilateral has all four vertices on the circle.","Circle Theorems",null);
card(mathGeomDeck,"What is the alternate segment theorem?","CIRCLE THEOREM 7: The angle between a TANGENT and a CHORD equals the angle in the ALTERNATE SEGMENT. The angle 'flips' to the other side of the chord.","Circle Theorems",null);
card(mathGeomDeck,"A right triangle has opposite = 5, hypotenuse = 13. Find the angle θ.","sin θ = opposite/hypotenuse = 5/13\nθ = sin⁻¹(5/13) = 22.6°\nAlways identify which sides you have relative to the angle, then choose SOH, CAH, or TOA.","Trigonometry",null);
card(mathGeomDeck,"When do you use the sine rule vs cosine rule?","SINE RULE (a/sinA = b/sinB): use when you know 2 angles + 1 side, OR 2 sides + non-included angle.\nCOSINE RULE (a²=b²+c²-2bc cosA): use when you know 2 sides + included angle, OR all 3 sides.","Trigonometry",null);
card(mathGeomDeck,"What is the formula for arc length and sector area?","Arc length = (θ/360) × 2πr\nSector area = (θ/360) × πr²\nWhere θ is the angle in degrees and r is the radius.","Circles",null);
card(mathGeomDeck,"What is the volume and surface area of a cylinder?","Volume = πr²h\nCurved surface area = 2πrh\nTotal surface area = 2πrh + 2πr²\n(Add two circular ends for total SA)","3D Shapes",null);
updateCount(mathGeomDeck);

console.log("📐 Mathematics: Algebra & Graphs deck…");
const mathAlgDeck = upsertDeck("Mathematics","Algebra & Graphs","Quadratics, simultaneous equations, functions, and graph transformations.","https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=800&q=80");
card(mathAlgDeck,"How do you complete the square for x² + 6x + 2?","x² + 6x + 2\n= (x + 3)² - 9 + 2\n= (x + 3)² - 7\nMethod: halve the coefficient of x (6÷2=3), square it (9), subtract it outside the bracket.","Quadratics",null);
card(mathAlgDeck,"What does the discriminant tell you about a quadratic?","b² - 4ac:\n> 0: TWO distinct real roots (graph crosses x-axis twice)\n= 0: ONE repeated root (graph touches x-axis)\n< 0: NO real roots (graph doesn't cross x-axis)\nFrom quadratic formula: x = (-b ± √(b²-4ac)) / 2a","Quadratics",null);
card(mathAlgDeck,"How do you find the nth term of a quadratic sequence?","1. Find first differences, then second differences\n2. Second difference ÷ 2 = coefficient of n²\n3. Subtract the n² sequence from original\n4. Find nth term of the remaining linear sequence\n5. Add together","Sequences",null);
card(mathAlgDeck,"What are the four graph transformations?","y = f(x+a): shift LEFT by a\ny = f(x)+a: shift UP by a\ny = f(ax): stretch horizontally by 1/a\ny = af(x): stretch vertically by a\ny = -f(x): reflect in x-axis\ny = f(-x): reflect in y-axis","Graph Transformations",null);
card(mathAlgDeck,"How do you find the inverse function f⁻¹(x)?","1. Write y = f(x)\n2. Swap x and y\n3. Rearrange to make y the subject\n4. Replace y with f⁻¹(x)\nExample: f(x) = 2x+3 → y=2x+3 → x=2y+3 → y=(x-3)/2 → f⁻¹(x)=(x-3)/2","Functions",null);
card(mathAlgDeck,"What is the difference between direct and inverse proportion?","DIRECT: y = kx. As x doubles, y doubles. Graph is straight line through origin.\nINVERSE: y = k/x. As x doubles, y halves. Graph is a hyperbola.\nk is the constant of proportionality — find it by substituting known values.","Proportion",null);
card(mathAlgDeck,"How do you solve simultaneous equations by elimination?","1. Multiply equations to make one coefficient equal\n2. Add or subtract to eliminate that variable\n3. Solve for remaining variable\n4. Substitute back to find the other\n5. Check in BOTH original equations","Simultaneous Equations",null);
updateCount(mathAlgDeck);

// ════════════════════════════════════════════════════════════════════════════
// DIAGRAM-BASED QUIZ SETS
// ════════════════════════════════════════════════════════════════════════════
console.log("🧬 Biology: Diagram-based quiz — Cells…");
const bioDiagramQuiz = upsertQuiz("Biology","Cell Structure — Diagram Questions","Identify organelles and structures from labeled cell diagrams.",600,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/37/Animal_cell_structure_en.svg/640px-Animal_cell_structure_en.svg.png");

q(bioDiagramQuiz,"The diagram shows an animal cell. Which organelle, labelled A, is responsible for producing ATP through aerobic respiration?","Ribosome","Mitochondria","Nucleus","Golgi apparatus","B","The mitochondria (A) is the site of aerobic respiration. Its folded inner membrane (cristae) maximises surface area for the enzymes involved in ATP production.","Cell Biology",1,"https://upload.wikimedia.org/wikipedia/commons/thumb/3/37/Animal_cell_structure_en.svg/640px-Animal_cell_structure_en.svg.png");
q(bioDiagramQuiz,"In the plant cell diagram, the large central structure filled with cell sap is the:","Nucleus","Chloroplast","Vacuole","Mitochondria","C","The large central vacuole is filled with cell sap and maintains turgor pressure, keeping the plant cell rigid. It is a permanent feature of mature plant cells.","Cell Biology",2,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d8/Plant_cell_structure_svg_labels.svg/640px-Plant_cell_structure_svg_labels.svg.png");
q(bioDiagramQuiz,"The diagram shows osmosis across a partially permeable membrane. Water moves from side A (dilute solution) to side B (concentrated solution). This is because:","Side A has lower water potential","Side B has higher water potential","Side A has higher water potential","The membrane pumps water using ATP","C","Water moves from HIGHER water potential (dilute solution, side A) to LOWER water potential (concentrated solution, side B). Osmosis is passive — no ATP required.","Transport",3,"https://upload.wikimedia.org/wikipedia/commons/thumb/d/d8/Osmotic_pressure_on_blood_cells_diagram.svg/640px-Osmotic_pressure_on_blood_cells_diagram.svg.png");
q(bioDiagramQuiz,"The graph shows rate of photosynthesis vs light intensity. At point X (the plateau), the limiting factor is most likely:","Light intensity","Temperature or CO₂ concentration","Water availability","Chlorophyll concentration","B","At the plateau, increasing light intensity no longer increases the rate — another factor is now limiting. This is most likely CO₂ concentration or temperature, not light.","Photosynthesis",4,"https://upload.wikimedia.org/wikipedia/commons/thumb/4/49/Photosynthesis_yield_graph.svg/640px-Photosynthesis_yield_graph.svg.png");
q(bioDiagramQuiz,"The diagram shows a reflex arc. Which component (labelled C, between the sensory and motor neurones) is located in the spinal cord?","Effector","Receptor","Relay neurone","Synapse","C","The relay neurone (C) connects the sensory neurone to the motor neurone within the spinal cord. It allows the reflex to bypass the brain for a faster response.","Nervous System",5,null);
q(bioDiagramQuiz,"In the Punnett square shown, two heterozygous parents (Bb × Bb) are crossed. What is the probability of an offspring being homozygous recessive (bb)?","75%","50%","25%","0%","C","Bb × Bb gives: BB, Bb, Bb, bb. One out of four offspring is bb = 25% probability. The phenotype ratio is 3 dominant : 1 recessive.","Genetics",6,null);
q(bioDiagramQuiz,"The diagram shows the digestive system. Which organ, labelled D, produces bile that emulsifies fats?","Pancreas","Stomach","Liver","Small intestine","C","The liver produces bile, which is stored in the gall bladder and released into the small intestine. Bile emulsifies large fat droplets into smaller ones, increasing surface area for lipase.","Nutrition",7,null);
q(bioDiagramQuiz,"A villus is shown in cross-section. Which feature gives it a large surface area for absorption?","Thick epithelial cell layer","Presence of microvilli (brush border)","Absence of blood capillaries","Thick cell wall","B","Microvilli (the brush border) on the surface of epithelial cells massively increase the surface area for absorption. Combined with the villi themselves, this creates an enormous absorptive surface.","Nutrition",8,null);

console.log("⚗️ Chemistry: Diagram-based quiz — Electrolysis…");
const chemElecQuiz = upsertQuiz("Chemistry","Electrolysis & Bonding Diagrams","Interpret electrolysis setups and dot-and-cross diagrams.",600,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Sodium-chloride-3D-ionic.png/640px-Sodium-chloride-3D-ionic.png");

q(chemElecQuiz,"In the electrolysis diagram, electrode A is connected to the negative terminal of the battery. What is electrode A called and what happens there?","Anode — oxidation occurs","Cathode — reduction occurs","Anode — reduction occurs","Cathode — oxidation occurs","B","The negative electrode is the CATHODE. Positive ions (cations) are attracted to it and GAIN electrons (reduction). Metals or hydrogen are deposited at the cathode.","Electrolysis",1,null);
q(chemElecQuiz,"The dot-and-cross diagram shows a molecule with two shared electron pairs between oxygen and two hydrogen atoms. What is this molecule?","CO₂","H₂O","NH₃","CH₄","B","Water (H₂O) has two O-H single covalent bonds. Each bond consists of one shared pair of electrons. Oxygen also has two lone pairs, giving water its bent shape.","Covalent Bonding",2,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b7/H2O_2D_labelled.svg/640px-H2O_2D_labelled.svg.png");
q(chemElecQuiz,"The energy profile diagram shows a reaction with a high activation energy. Adding a catalyst would:","Increase the activation energy","Decrease the activation energy","Change the overall energy change (ΔH)","Increase the temperature of reactants","B","A catalyst provides an alternative reaction pathway with LOWER activation energy. It does NOT change the overall energy change (ΔH) — only the minimum energy needed to start the reaction.","Rates of Reaction",3,"https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/Activation_energy.svg/640px-Activation_energy.svg.png");
q(chemElecQuiz,"The Bohr diagram shows an atom with 2 electrons in shell 1 and 7 electrons in shell 2. What element is this?","Oxygen","Fluorine","Neon","Nitrogen","B","Fluorine has atomic number 9: 2 electrons in shell 1, 7 in shell 2 (configuration 2,7). It needs 1 more electron to complete its outer shell, making it very reactive.","Atomic Structure",4,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/93/Bohr_atom_model.svg/640px-Bohr_atom_model.svg.png");
q(chemElecQuiz,"The diagram shows the giant ionic lattice of NaCl. Why does solid NaCl NOT conduct electricity?","The ions are too large to move","The ions are held in fixed positions in the lattice","There are no charged particles","The electrons are delocalised","B","In solid ionic compounds, ions are held in FIXED POSITIONS in the lattice by strong electrostatic forces. They cannot move to carry charge. When melted or dissolved, ions become free to move and conduct electricity.","Ionic Bonding",5,"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Sodium-chloride-3D-ionic.png/640px-Sodium-chloride-3D-ionic.png");
q(chemElecQuiz,"During electrolysis of dilute sulfuric acid, what is produced at the cathode?","Oxygen","Sulfur","Hydrogen","Water","C","At the cathode (negative electrode), H⁺ ions from the acid gain electrons and are reduced: 2H⁺ + 2e⁻ → H₂. Hydrogen gas is produced. At the anode, water is oxidised to produce oxygen.","Electrolysis",6,null);
q(chemElecQuiz,"The graph shows rate of reaction vs temperature. The rate doubles approximately every 10°C rise. This is because:","More particles have energy above the activation energy","The activation energy decreases","The catalyst becomes more effective","Fewer collisions occur","A","Higher temperature gives particles more kinetic energy. More particles have energy ABOVE the activation energy threshold, so a greater proportion of collisions are successful.","Rates of Reaction",7,null);
q(chemElecQuiz,"A student tests an unknown solution with universal indicator and it turns orange. The pH is approximately:","2","4","7","10","B","Orange on universal indicator corresponds to approximately pH 4 — weakly acidic. Red = pH 1-2 (strongly acidic), green = pH 7 (neutral), blue/purple = pH 10-14 (alkaline).","Acids & Bases",8,null);

// ── Physics: Diagram-based quiz ───────────────────────────────────────────────
console.log("⚡ Physics: Diagram-based quiz — Circuits & Waves…");
const physDiagramQuiz = upsertQuiz("Physics","Circuits & Waves — Diagram Questions","Interpret circuit diagrams, I-V graphs, and wave diagrams.",600,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b4/Ohm%27s_Law_Graph.svg/640px-Ohm%27s_Law_Graph.svg.png");

q(physDiagramQuiz,"The I-V graph shows a straight line through the origin. What component does this represent?","Filament bulb","Diode","Ohmic resistor","Thermistor","C","A straight line through the origin on an I-V graph indicates an OHMIC RESISTOR — resistance is constant (Ohm's Law applies: V=IR). The gradient = 1/R.","I-V Graphs",1,"https://upload.wikimedia.org/wikipedia/commons/thumb/b/b4/Ohm%27s_Law_Graph.svg/640px-Ohm%27s_Law_Graph.svg.png");
q(physDiagramQuiz,"The velocity-time graph shows a horizontal straight line. What does this tell us about the object's motion?","It is accelerating uniformly","It is decelerating","It is moving at constant velocity","It is stationary","C","A horizontal line on a v-t graph means velocity is NOT changing — the object moves at CONSTANT VELOCITY. Gradient = 0 means acceleration = 0, so resultant force = 0.","Motion Graphs",2,"https://upload.wikimedia.org/wikipedia/commons/thumb/c/cf/Velocity_vs_time_graph.svg/640px-Velocity_vs_time_graph.svg.png");
q(physDiagramQuiz,"In the circuit diagram, two resistors (4Ω and 6Ω) are connected in series with a 20V battery. What is the current through the circuit?","5 A","2 A","10 A","3.3 A","B","Total resistance = 4 + 6 = 10Ω. I = V/R = 20/10 = 2A. In series, current is the same throughout.","Circuits",3,null);
q(physDiagramQuiz,"The wave diagram shows a transverse wave. The distance from one crest to the next is 0.4m and the frequency is 5Hz. What is the wave speed?","0.08 m/s","2 m/s","12.5 m/s","20 m/s","B","v = fλ = 5 × 0.4 = 2 m/s. The wavelength is the distance between two successive identical points (crest to crest = 0.4m).","Waves",4,null);
q(physDiagramQuiz,"The diagram shows a ray of light hitting a glass block. The ray bends TOWARDS the normal as it enters the glass. This is because:","Glass is less dense than air","Light speeds up in glass","Light slows down in glass","The angle of incidence equals the angle of refraction","C","When light enters a denser medium (glass), it SLOWS DOWN and bends towards the normal. When it exits into a less dense medium, it speeds up and bends away from the normal.","Waves",5,null);
q(physDiagramQuiz,"A 60W light bulb is left on for 2 hours. How much energy does it use?","120 J","432 J","432,000 J","7200 J","C","E = Pt = 60 × (2×3600) = 60 × 7200 = 432,000 J. Always convert time to seconds (1 hour = 3600s).","Power & Energy",6,null);
q(physDiagramQuiz,"The diagram shows a free body diagram of a skydiver at terminal velocity. Which statement is correct?","Weight > Drag","Weight < Drag","Weight = Drag","There is no drag force","C","At terminal velocity, the skydiver is in EQUILIBRIUM — weight (downward) equals drag (upward). Resultant force = 0, so acceleration = 0 and velocity is constant.","Forces",7,null);
q(physDiagramQuiz,"A ball of mass 0.5 kg is dropped from rest and falls 5m. What is its speed just before hitting the ground? (g = 10 m/s²)","5 m/s","10 m/s","25 m/s","50 m/s","B","Using v² = u² + 2as: v² = 0 + 2×10×5 = 100, v = 10 m/s. Or using energy: mgh = ½mv², gh = ½v², v = √(2×10×5) = 10 m/s.","SUVAT",8,null);

// ── Mathematics: Diagram-based quiz ──────────────────────────────────────────
console.log("📐 Mathematics: Diagram-based quiz — Geometry…");
const mathDiagramQuiz = upsertQuiz("Mathematics","Geometry — Diagram Questions","Circle theorems, trigonometry, and shape problems from diagrams.",600,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/Circle-withsegments.svg/640px-Circle-withsegments.svg.png");

q(mathDiagramQuiz,"The diagram shows a circle with centre O. The angle at the centre is 140°. What is the angle at the circumference subtended by the same arc?","140°","70°","280°","35°","B","Circle Theorem 1: Angle at centre = 2 × angle at circumference. So angle at circumference = 140° ÷ 2 = 70°.","Circle Theorems",1,"https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/Circle-withsegments.svg/640px-Circle-withsegments.svg.png");
q(mathDiagramQuiz,"In the diagram, ABCD is a cyclic quadrilateral. Angle A = 75°. What is angle C?","75°","105°","150°","285°","B","Opposite angles in a cyclic quadrilateral add up to 180°. So angle C = 180° - 75° = 105°.","Circle Theorems",2,null);
q(mathDiagramQuiz,"A right-angled triangle has a hypotenuse of 10cm and one side of 6cm. What is the length of the third side?","4 cm","8 cm","√136 cm","16 cm","B","Using Pythagoras: a² + 6² = 10². a² = 100 - 36 = 64. a = 8cm. Check: 6-8-10 is a Pythagorean triple (3-4-5 scaled by 2).","Pythagoras",3,null);
q(mathDiagramQuiz,"The graph shows y = x². Which transformation gives y = (x-3)²?","Shift up 3 units","Shift right 3 units","Shift left 3 units","Stretch by factor 3","B","y = f(x-a) shifts the graph RIGHT by a. So y = (x-3)² shifts y = x² three units to the RIGHT. The vertex moves from (0,0) to (3,0).","Graph Transformations",4,null);
q(mathDiagramQuiz,"In the triangle shown, two sides are 7cm and 9cm with an included angle of 50°. What formula gives the area?","½ × 7 × 9","½ × 7 × 9 × sin50°","7 × 9 × cos50°","½ × (7+9) × sin50°","B","Area of triangle = ½ab sinC, where a and b are two sides and C is the included angle. Area = ½ × 7 × 9 × sin50° ≈ 24.1 cm².","Trigonometry",5,null);
q(mathDiagramQuiz,"The histogram shows class widths of 10, 10, 20, and 20. A bar has frequency density 3 and class width 20. What is the frequency?","3","20","60","15","C","Frequency = frequency density × class width = 3 × 20 = 60. In histograms, the AREA of each bar represents frequency, not the height.","Statistics",6,null);
q(mathDiagramQuiz,"The cumulative frequency graph shows 80 data values. At what cumulative frequency do you read off the median?","40","80","20","60","A","The median is at the n/2 th value = 80/2 = 40th value. Read across from 40 on the y-axis to the curve, then down to the x-axis.","Statistics",7,null);
q(mathDiagramQuiz,"A sector has radius 8cm and angle 90°. What is its area?","16π cm²","64π cm²","8π cm²","4π cm²","A","Area of sector = (θ/360) × πr² = (90/360) × π × 64 = ¼ × 64π = 16π cm².","Circles",8,null);

// ── Done ──────────────────────────────────────────────────────────────────────
db.close();
console.log("\n✅ Content seed complete!");
console.log("   New decks: Cells, Transport, Photosynthesis/Respiration, Genetics,");
console.log("              Atomic Structure, Bonding, Forces, Electricity,");
console.log("              Geometry, Algebra");
console.log("   New quizzes: Bio Diagrams, Chem Diagrams, Physics Diagrams, Maths Diagrams");
