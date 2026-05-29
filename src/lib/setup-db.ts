/**
 * One-shot DB setup: creates schema, adds missing columns, seeds content.
 * Run with: npx tsx src/lib/setup-db.ts
 */
import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";

const dbPath = path.join(process.cwd(), "examglow.db");
const schemaPath = path.join(process.cwd(), "src/db/schema.sql");

console.log("📂 DB path:", dbPath);

const db = new Database(dbPath);
db.pragma("journal_mode = WAL");

// ── 1. Apply schema ──────────────────────────────────────────────────────────
console.log("📋 Applying schema…");
const schema = fs.readFileSync(schemaPath, "utf-8");
db.exec(schema);
console.log("✅ Schema applied");

// ── 2. Migrate: add image_url columns if missing ─────────────────────────────
const migrations = [
  "ALTER TABLE flashcard_decks ADD COLUMN image_url TEXT",
  "ALTER TABLE quiz_sets ADD COLUMN image_url TEXT",
  "ALTER TABLE quiz_questions ADD COLUMN image_url TEXT",
];
for (const sql of migrations) {
  try { db.prepare(sql).run(); console.log("✅", sql); }
  catch (e: any) { if (!e.message?.includes("duplicate column")) console.log("⏭ ", sql); }
}

// ── 3. Helpers ───────────────────────────────────────────────────────────────
function upsertDeck(subject: string, name: string, description: string, imageUrl: string | null): string {
  const row = db.prepare("SELECT id FROM flashcard_decks WHERE subject=? AND name=?").get(subject, name) as any;
  if (row) return row.id;
  const id = randomUUID();
  db.prepare("INSERT INTO flashcard_decks (id,subject,name,description,image_url) VALUES (?,?,?,?,?)").run(id, subject, name, description, imageUrl);
  return id;
}
function insertCard(deckId: string, front: string, back: string, topic: string) {
  if (db.prepare("SELECT id FROM flashcards WHERE deck_id=? AND front=?").get(deckId, front)) return;
  db.prepare("INSERT INTO flashcards (id,deck_id,front,back,topic) VALUES (?,?,?,?,?)").run(randomUUID(), deckId, front, back, topic);
}
function updateCount(deckId: string) {
  db.prepare("UPDATE flashcard_decks SET card_count=(SELECT COUNT(*) FROM flashcards WHERE deck_id=?) WHERE id=?").run(deckId, deckId);
}
function upsertQuiz(subject: string, title: string, description: string, seconds: number, imageUrl: string | null): string {
  const row = db.prepare("SELECT id FROM quiz_sets WHERE subject=? AND title=?").get(subject, title) as any;
  if (row) return row.id;
  const id = randomUUID();
  db.prepare("INSERT INTO quiz_sets (id,subject,title,description,time_limit_seconds,image_url) VALUES (?,?,?,?,?,?)").run(id, subject, title, description, seconds, imageUrl);
  return id;
}
function insertQ(qsId: string, q: string, a: string, b: string, c: string, d: string, ans: string, exp: string, topic: string, ord: number) {
  if (db.prepare("SELECT id FROM quiz_questions WHERE quiz_set_id=? AND question=?").get(qsId, q)) return;
  db.prepare("INSERT INTO quiz_questions (id,quiz_set_id,question,option_a,option_b,option_c,option_d,correct_answer,explanation,topic,sort_order) VALUES (?,?,?,?,?,?,?,?,?,?,?)").run(randomUUID(), qsId, q, a, b, c, d, ans, exp, topic, ord);
}

// ── 4. Seed flashcard decks ──────────────────────────────────────────────────
console.log("🌱 Seeding flashcard decks…");

const bioDeck = upsertDeck("Biology","IGCSE Biology — Core Definitions","Essential definitions for Cambridge IGCSE Biology (0610).","https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=800&q=80");
const bioCards: [string,string,string][] = [
  ["What is diffusion?","Net movement of particles from higher to lower concentration, down the concentration gradient. Passive — no ATP needed.","Transport"],
  ["What is osmosis?","Net movement of water molecules from higher to lower water potential across a partially permeable membrane.","Transport"],
  ["What is active transport?","Movement of molecules against their concentration gradient using ATP and carrier proteins.","Transport"],
  ["Function of mitochondria?","Site of aerobic respiration — produces ATP. Folded inner membrane (cristae) maximises surface area.","Cell Biology"],
  ["Function of ribosomes?","Site of protein synthesis (translation of mRNA into polypeptide chains).","Cell Biology"],
  ["Word equation for aerobic respiration?","Glucose + Oxygen → Carbon dioxide + Water (+ ATP energy)","Respiration"],
  ["Word equation for anaerobic respiration in animals?","Glucose → Lactic acid (+ small amount of ATP)","Respiration"],
  ["Word equation for photosynthesis?","Carbon dioxide + Water → Glucose + Oxygen (light energy + chlorophyll)","Photosynthesis"],
  ["Three limiting factors of photosynthesis?","1. Light intensity  2. CO₂ concentration  3. Temperature","Photosynthesis"],
  ["What is a gene?","A section of DNA that codes for a specific protein (sequence of amino acids).","Genetics"],
  ["Genotype vs phenotype?","Genotype = alleles present (e.g. Aa). Phenotype = observable characteristic expressed (e.g. brown eyes).","Genetics"],
  ["What is eutrophication?","Excess fertilisers → algal bloom → blocks light → plants die → decomposers use O₂ → fish die.","Ecology"],
  ["Role of bile in digestion?","Produced in liver, stored in gall bladder. Emulsifies fats into smaller droplets to increase surface area for lipase.","Nutrition"],
  ["How are villi adapted for absorption?","Large surface area, single epithelial cell layer (short diffusion distance), rich blood supply, lacteals for fat.","Nutrition"],
  ["What is a reflex arc?","Receptor → Sensory neurone → Relay neurone (spinal cord) → Motor neurone → Effector. Rapid, automatic, bypasses brain.","Nervous System"],
  ["Role of insulin?","Released by pancreas when blood glucose is HIGH. Converts excess glucose to glycogen stored in liver/muscles.","Hormones"],
  ["Aerobic vs anaerobic respiration?","Aerobic: uses O₂, produces CO₂+H₂O, lots of ATP. Anaerobic: no O₂, produces lactic acid (animals) or ethanol+CO₂ (yeast), little ATP.","Respiration"],
  ["Products of protein digestion?","Amino acids (by protease enzymes — pepsin in stomach, trypsin in small intestine).","Nutrition"],
  ["What is natural selection?","Organisms with advantageous variations survive and reproduce more, passing alleles to offspring. Population changes over generations.","Evolution"],
  ["What is the cell theory?","All living things are made of cells; cells are the basic unit of life; all cells come from pre-existing cells.","Cell Biology"],
];
for (const [f,b,t] of bioCards) insertCard(bioDeck,f,b,t);
updateCount(bioDeck);

const chemDeck = upsertDeck("Chemistry","IGCSE Chemistry — Core Definitions","Essential definitions for Cambridge IGCSE Chemistry (0620).","https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=800&q=80");
const chemCards: [string,string,string][] = [
  ["What is an isotope?","Atoms of the same element with the same proton number but different numbers of neutrons (e.g. C-12 and C-14).","Atomic Structure"],
  ["What is ionic bonding?","Electrostatic attraction between oppositely charged ions. Metal loses electrons (cation); non-metal gains electrons (anion).","Bonding"],
  ["What is covalent bonding?","Sharing of electron pairs between non-metal atoms to achieve a full outer shell.","Bonding"],
  ["Test for an alkene?","Shake with bromine water — decolourises from orange/brown to colourless (C=C double bond present).","Organic Chemistry"],
  ["What is a catalyst?","Increases reaction rate by providing a lower activation energy pathway. Not used up in the reaction.","Rates of Reaction"],
  ["Strong vs weak acids?","Strong acids fully ionise in water (HCl, H₂SO₄, HNO₃). Weak acids partially ionise (ethanoic acid, carbonic acid).","Acids & Bases"],
  ["Cathode in electrolysis?","Positive ions (cations) gain electrons and are reduced. Metals or hydrogen deposited. (Reduction = gain of electrons)","Electrolysis"],
  ["Anode in electrolysis?","Negative ions (anions) lose electrons and are oxidised. Non-metals released (Cl₂, O₂). (Oxidation = loss of electrons)","Electrolysis"],
  ["General formula for alkanes?","CₙH₂ₙ₊₂ — saturated hydrocarbons with single C-C bonds only.","Organic Chemistry"],
  ["General formula for alkenes?","CₙH₂ₙ — unsaturated hydrocarbons with at least one C=C double bond.","Organic Chemistry"],
  ["What is neutralisation?","Acid + Base → Salt + Water. The H⁺ ions from the acid react with OH⁻ ions from the base.","Acids & Bases"],
  ["What is the Haber process?","N₂ + 3H₂ ⇌ 2NH₃. Conditions: 450°C, 200 atm, iron catalyst. Compromise between yield and rate.","Industrial Chemistry"],
  ["What is relative atomic mass?","Weighted average mass of an atom relative to 1/12 the mass of carbon-12, accounting for isotope abundance.","Atomic Structure"],
  ["What is fermentation?","Glucose → Ethanol + CO₂. Carried out by yeast at ~37°C in anaerobic conditions.","Organic Chemistry"],
  ["What is OILRIG?","Oxidation Is Loss (of electrons), Reduction Is Gain (of electrons). Mnemonic for redox reactions.","Electrolysis"],
];
for (const [f,b,t] of chemCards) insertCard(chemDeck,f,b,t);
updateCount(chemDeck);

const physDeck = upsertDeck("Physics","IGCSE Physics — Formulae & Definitions","Key formulae and definitions for Cambridge IGCSE Physics (0625).","https://images.unsplash.com/photo-1567930785238-e8ca9e29b7ed?w=800&q=80");
const physCards: [string,string,string][] = [
  ["Newton's Second Law?","F = ma. Resultant force (N) = mass (kg) × acceleration (m/s²).","Forces & Motion"],
  ["Formula for momentum?","p = mv. Momentum (kg m/s) = mass (kg) × velocity (m/s). Vector quantity.","Momentum"],
  ["Conservation of momentum?","In a closed system, total momentum before = total momentum after a collision.","Momentum"],
  ["Formula for kinetic energy?","KE = ½mv². Units: Joules (J). Remember to square velocity first.","Energy"],
  ["Formula for GPE?","GPE = mgh. Mass × gravitational field strength (10 N/kg on Earth) × height.","Energy"],
  ["Ohm's Law?","V = IR. Voltage (V) = Current (A) × Resistance (Ω). Valid at constant temperature.","Electricity"],
  ["Electrical power formula?","P = IV = I²R = V²/R. Units: Watts (W).","Electricity"],
  ["Transverse vs longitudinal waves?","Transverse: oscillations perpendicular to travel (light, water). Longitudinal: oscillations parallel to travel (sound).","Waves"],
  ["Wave equation?","v = fλ. Wave speed (m/s) = frequency (Hz) × wavelength (m).","Waves"],
  ["What is specific heat capacity?","Energy needed to raise 1 kg of a substance by 1°C. Formula: Q = mcΔT.","Thermal Physics"],
  ["What is terminal velocity?","When drag = weight, resultant force = 0, acceleration = 0, object falls at constant velocity.","Forces & Motion"],
  ["Formula for pressure?","P = F/A. Pressure (Pa) = Force (N) ÷ Area (m²).","Pressure"],
  ["Electromagnetic spectrum order?","Radio → Microwave → Infrared → Visible → Ultraviolet → X-rays → Gamma rays. All travel at 3×10⁸ m/s in vacuum.","Waves"],
  ["What is nuclear fission?","Heavy nucleus (U-235) splits into two smaller nuclei + neutrons + large energy. Neutrons trigger chain reaction.","Nuclear Physics"],
  ["What is half-life?","Time for half the radioactive nuclei in a sample to decay. Constant — unaffected by temperature or pressure.","Nuclear Physics"],
];
for (const [f,b,t] of physCards) insertCard(physDeck,f,b,t);
updateCount(physDeck);

const mathDeck = upsertDeck("Mathematics","IGCSE Mathematics — Key Theorems & Formulae","Essential formulae and theorems for Cambridge IGCSE Mathematics (0580).","https://images.unsplash.com/photo-1509228468518-180dd4864904?w=800&q=80");
const mathCards: [string,string,string][] = [
  ["Pythagorean theorem?","a² + b² = c² in a right-angled triangle, where c is the hypotenuse.","Geometry"],
  ["Quadratic formula?","x = (−b ± √(b²−4ac)) / 2a for ax²+bx+c=0. Discriminant b²−4ac: >0 two roots, =0 one root, <0 no real roots.","Algebra"],
  ["Area of a circle?","A = πr². Circumference = 2πr.","Geometry"],
  ["What is standard form?","A × 10ⁿ where 1 ≤ A < 10 and n is an integer. E.g. 3,400,000 = 3.4 × 10⁶.","Number"],
  ["nth term of arithmetic sequence?","nth term = a + (n−1)d, where a = first term, d = common difference.","Sequences"],
  ["Sine rule?","a/sin A = b/sin B = c/sin C. Use when two angles + one side, or two sides + non-included angle.","Trigonometry"],
  ["Cosine rule?","a² = b² + c² − 2bc cos A. Use when two sides + included angle, or three sides given.","Trigonometry"],
  ["SOHCAHTOA?","Sin=Opp/Hyp, Cos=Adj/Hyp, Tan=Opp/Adj. For right-angled triangles only.","Trigonometry"],
  ["Volume of a sphere?","V = (4/3)πr³. Surface area = 4πr².","Geometry"],
  ["Volume of a cone?","V = (1/3)πr²h. Curved surface area = πrl where l = slant height.","Geometry"],
  ["Gradient of a straight line?","m = (y₂−y₁)/(x₂−x₁). Equation of line: y = mx + c.","Algebra"],
  ["Compound interest formula?","A = P(1 + r/100)ⁿ. P = principal, r = rate %, n = number of periods.","Number"],
  ["Sum of interior angles of a polygon?","(n−2) × 180°. Each interior angle of regular n-gon = (n−2)×180°/n.","Geometry"],
  ["Mean from frequency table?","Mean = Σfx / Σf. Median = middle value at (n+1)/2 position. Mode = most frequent.","Statistics"],
  ["Probability of A and B (independent)?","P(A and B) = P(A) × P(B). P(A or B) = P(A) + P(B) for mutually exclusive events.","Probability"],
];
for (const [f,b,t] of mathCards) insertCard(mathDeck,f,b,t);
updateCount(mathDeck);

// ── 5. Seed quiz sets ────────────────────────────────────────────────────────
console.log("🌱 Seeding quiz sets…");

const bioQuiz = upsertQuiz("Biology","Cell Biology & Transport","Test your knowledge of cell structure, organelles, and transport mechanisms.",480,"https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=800&q=80");
insertQ(bioQuiz,"Which organelle is the site of aerobic respiration?","Ribosome","Mitochondria","Nucleus","Golgi body","B","Mitochondria produce ATP via aerobic respiration. Their folded inner membrane (cristae) maximises surface area for this process.","Cell Biology",1);
insertQ(bioQuiz,"What is the correct definition of osmosis?","Movement of any particles from high to low concentration","Movement of water through any membrane","Net movement of water molecules from higher to lower water potential across a partially permeable membrane","Active movement of water using ATP","C","Osmosis involves water molecules only, requires a partially permeable membrane, and is passive (no ATP).","Transport",2);
insertQ(bioQuiz,"Which structure is found in plant cells but NOT animal cells?","Mitochondria","Cell membrane","Chloroplast","Ribosome","C","Chloroplasts, cell wall, and large central vacuole are plant-only. Mitochondria, cell membrane, and ribosomes are in both.","Cell Biology",3);
insertQ(bioQuiz,"What is the word equation for photosynthesis?","Glucose + Oxygen → Carbon dioxide + Water","Carbon dioxide + Water → Glucose + Oxygen","Glucose → Lactic acid + Energy","Carbon dioxide + Glucose → Oxygen + Water","B","Photosynthesis: CO₂ + H₂O → C₆H₁₂O₆ + O₂. Requires light energy and chlorophyll.","Photosynthesis",4);
insertQ(bioQuiz,"Which process requires ATP?","Diffusion","Osmosis","Active transport","Facilitated diffusion","C","Active transport moves substances against their concentration gradient and requires ATP and carrier proteins.","Transport",5);
insertQ(bioQuiz,"A cell is placed in a solution with lower water potential than the cell. What happens?","Water enters the cell by osmosis","Water leaves the cell by osmosis","Glucose enters by diffusion","The cell undergoes active transport","B","Water moves from higher to lower water potential. External solution has lower water potential → water leaves the cell.","Transport",6);
insertQ(bioQuiz,"What is the function of the cell membrane?","Provide structural support","Control which substances enter and leave the cell","Carry out protein synthesis","Store genetic information","B","The cell membrane (phospholipid bilayer) is selectively permeable — controls movement of substances in and out.","Cell Biology",7);
insertQ(bioQuiz,"Which factor does NOT affect the rate of diffusion?","Concentration gradient","Surface area","The colour of the cell","Temperature","C","Rate of diffusion is affected by: concentration gradient, surface area, temperature, distance, and molecule size. Colour has no effect.","Transport",8);

const chemQuiz = upsertQuiz("Chemistry","Atomic Structure & Bonding","Test your understanding of atoms, isotopes, and chemical bonding.",480,"https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=800&q=80");
insertQ(chemQuiz,"What is the charge of a proton?","+1","−1","0","+2","A","Protons have relative charge +1 and relative mass 1. Found in the nucleus. Proton number = atomic number.","Atomic Structure",1);
insertQ(chemQuiz,"Isotopes of the same element have the same number of:","Neutrons","Protons","Mass numbers","Electrons in outer shell only","B","Isotopes have the same proton number (same element) but different neutron numbers, giving different mass numbers.","Atomic Structure",2);
insertQ(chemQuiz,"Which type of bonding involves the transfer of electrons?","Covalent bonding","Metallic bonding","Ionic bonding","Hydrogen bonding","C","Ionic bonding: metal transfers electrons to non-metal, forming oppositely charged ions held by electrostatic attraction.","Bonding",3);
insertQ(chemQuiz,"What is the electronic configuration of sodium (atomic number 11)?","2, 8, 1","2, 9","3, 8","2, 8, 3","A","Shell 1 = max 2, shell 2 = max 8, shell 3 = max 8. Sodium (11 electrons): 2+8+1. Single outer electron explains its reactivity.","Atomic Structure",4);
insertQ(chemQuiz,"Which property is characteristic of ionic compounds?","Low melting point","Conduct electricity when solid","Soluble in non-polar solvents","Conduct electricity when molten or dissolved","D","Ionic compounds have high melting points. They conduct only when molten or dissolved (ions free to move), NOT as solids.","Bonding",5);
insertQ(chemQuiz,"What does the mass number represent?","Number of protons only","Number of neutrons only","Total number of protons and neutrons","Total number of electrons","C","Mass number = protons + neutrons. Neutrons = mass number − atomic number.","Atomic Structure",6);
insertQ(chemQuiz,"In a covalent bond, atoms share:","Protons","Neutrons","Pairs of electrons","Ions","C","Covalent bonding involves sharing pairs of electrons between non-metal atoms. Each shared pair = one covalent bond.","Bonding",7);
insertQ(chemQuiz,"Which has a giant covalent structure?","Carbon dioxide (CO₂)","Water (H₂O)","Diamond","Methane (CH₄)","C","Diamond: each carbon bonded to 4 others in a tetrahedral lattice — extremely high melting point. CO₂, H₂O, CH₄ are simple molecular.","Bonding",8);

const physQuiz = upsertQuiz("Physics","Forces, Motion & Energy","SUVAT equations, Newton's laws, momentum, and energy transformations.",480,"https://images.unsplash.com/photo-1567930785238-e8ca9e29b7ed?w=800&q=80");
insertQ(physQuiz,"A car accelerates from 0 to 20 m/s in 5 s. What is its acceleration?","100 m/s²","4 m/s²","0.25 m/s²","25 m/s²","B","a = (v−u)/t = (20−0)/5 = 4 m/s². Always identify u, v, and t before choosing a SUVAT equation.","Forces & Motion",1);
insertQ(physQuiz,"What does the area under a velocity-time graph represent?","Acceleration","Speed","Displacement","Force","C","On a v-t graph: gradient = acceleration, area under graph = displacement (distance travelled).","Forces & Motion",2);
insertQ(physQuiz,"A 2 kg object moving at 5 m/s has a momentum of:","10 kg m/s","2.5 kg m/s","7 kg m/s","0.4 kg m/s","A","p = mv = 2 × 5 = 10 kg m/s. Momentum is a vector — direction matters. Always include units.","Momentum",3);
insertQ(physQuiz,"Which Newton's law states every action has an equal and opposite reaction?","First Law","Second Law","Third Law","Law of Gravitation","C","Newton's Third Law: when A exerts a force on B, B exerts an equal and opposite force on A. Forces act on DIFFERENT objects.","Forces & Motion",4);
insertQ(physQuiz,"What is the kinetic energy of a 4 kg object moving at 3 m/s?","12 J","18 J","36 J","6 J","B","KE = ½mv² = ½ × 4 × 9 = 18 J. Remember to square the velocity before multiplying.","Energy",5);
insertQ(physQuiz,"At terminal velocity, the resultant force on a falling object is:","Equal to its weight","Greater than its weight","Zero","Equal to drag force only","C","At terminal velocity: weight = drag. Resultant force = 0, acceleration = 0, constant velocity.","Forces & Motion",6);
insertQ(physQuiz,"What is the unit of electrical resistance?","Ampere (A)","Volt (V)","Ohm (Ω)","Watt (W)","C","Resistance is measured in Ohms (Ω). From Ohm's Law: R = V/I.","Electricity",7);
insertQ(physQuiz,"Which type of wave requires a medium to travel through?","Light waves","Radio waves","Sound waves","X-rays","C","Sound is a longitudinal mechanical wave — requires a medium. Electromagnetic waves can travel through a vacuum.","Waves",8);

const mathQuiz = upsertQuiz("Mathematics","Algebra & Number","Quadratics, simultaneous equations, sequences, and number skills.",480,"https://images.unsplash.com/photo-1509228468518-180dd4864904?w=800&q=80");
insertQ(mathQuiz,"Solve: 2x + 5 = 13","x = 4","x = 9","x = 3","x = 6","A","2x = 13−5 = 8, so x = 4. Perform the same operation to both sides.","Algebra",1);
insertQ(mathQuiz,"What is the value of 3² + 4²?","25","49","14","7","A","3²=9, 4²=16. 9+16=25. Note: √25=5, the hypotenuse of a 3-4-5 right triangle.","Number",2);
insertQ(mathQuiz,"Factorise: x² + 5x + 6","(x+2)(x+3)","(x+1)(x+6)","(x−2)(x−3)","(x+6)(x−1)","A","Find two numbers that multiply to 6 and add to 5: 2 and 3. So (x+2)(x+3). Check by expanding.","Algebra",3);
insertQ(mathQuiz,"What is 15% of 240?","36","24","48","30","A","15% of 240 = 0.15 × 240 = 36. Or: 10%=24, 5%=12, so 15%=36.","Number",4);
insertQ(mathQuiz,"The nth term is 3n+2. What is the 5th term?","17","15","13","20","A","Substitute n=5: 3(5)+2 = 17. The sequence is 5,8,11,14,17 (common difference 3).","Sequences",5);
insertQ(mathQuiz,"Solve: x+y=7 and x−y=3","x=5, y=2","x=4, y=3","x=6, y=1","x=3, y=4","A","Add equations: 2x=10, x=5. Substitute: 5+y=7, y=2. Check: 5−2=3 ✓","Algebra",6);
insertQ(mathQuiz,"What is 2.4 × 10³ in ordinary form?","240","2400","24000","0.0024","B","2.4 × 10³ = 2.4 × 1000 = 2400. Positive power → move decimal right.","Number",7);
insertQ(mathQuiz,"A triangle has sides 5, 12, 13 cm. Is it right-angled?","No, 5+12≠13","Yes, 5²+12²=13²","No, sides not equal","Yes, all sides different","B","5²+12²=25+144=169=13². Since a²+b²=c², it is right-angled (5-12-13 Pythagorean triple).","Geometry",8);

// ── 6. Done ──────────────────────────────────────────────────────────────────
db.close();
console.log("✅ Database setup complete!");
console.log("   Path:", dbPath);
