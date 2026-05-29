import Database from "better-sqlite3";
import path from "path";
import { randomUUID } from "crypto";

const dbPath = path.join(process.cwd(), "examglow.db");

const db = new Database(dbPath);
db.pragma("journal_mode = WAL");

// ─── helpers ────────────────────────────────────────────────────────────────
function upsertDeck(
  subject: string,
  name: string,
  description: string,
  imageUrl: string | null
): string {
  const existing = db
    .prepare("SELECT id FROM flashcard_decks WHERE subject = ? AND name = ?")
    .get(subject, name) as { id: string } | undefined;
  if (existing) return existing.id;
  const id = randomUUID();
  db.prepare(
    `INSERT INTO flashcard_decks (id, subject, name, description, image_url)
     VALUES (?, ?, ?, ?, ?)`
  ).run(id, subject, name, description, imageUrl);
  return id;
}

function insertCard(
  deckId: string,
  front: string,
  back: string,
  topic: string
) {
  const exists = db
    .prepare("SELECT id FROM flashcards WHERE deck_id = ? AND front = ?")
    .get(deckId, front);
  if (exists) return;
  db.prepare(
    `INSERT INTO flashcards (id, deck_id, front, back, topic) VALUES (?, ?, ?, ?, ?)`
  ).run(randomUUID(), deckId, front, back, topic);
}

function updateDeckCount(deckId: string) {
  db.prepare(
    `UPDATE flashcard_decks SET card_count = (SELECT COUNT(*) FROM flashcards WHERE deck_id = ?) WHERE id = ?`
  ).run(deckId, deckId);
}

function upsertQuizSet(
  subject: string,
  title: string,
  description: string,
  timeLimitSeconds: number,
  imageUrl: string | null
): string {
  const existing = db
    .prepare("SELECT id FROM quiz_sets WHERE subject = ? AND title = ?")
    .get(subject, title) as { id: string } | undefined;
  if (existing) return existing.id;
  const id = randomUUID();
  db.prepare(
    `INSERT INTO quiz_sets (id, subject, title, description, time_limit_seconds, image_url)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(id, subject, title, description, timeLimitSeconds, imageUrl);
  return id;
}

function insertQuestion(
  quizSetId: string,
  question: string,
  optionA: string,
  optionB: string,
  optionC: string,
  optionD: string,
  correctAnswer: string,
  explanation: string,
  topic: string,
  sortOrder: number
) {
  const exists = db
    .prepare("SELECT id FROM quiz_questions WHERE quiz_set_id = ? AND question = ?")
    .get(quizSetId, question);
  if (exists) return;
  db.prepare(
    `INSERT INTO quiz_questions
     (id, quiz_set_id, question, option_a, option_b, option_c, option_d,
      correct_answer, explanation, topic, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    randomUUID(), quizSetId, question,
    optionA, optionB, optionC, optionD,
    correctAnswer, explanation, topic, sortOrder
  );
}

// ─── Biology Flashcard Deck ──────────────────────────────────────────────────
console.log("Seeding Biology flashcard deck…");
const bioDeckId = upsertDeck(
  "Biology",
  "IGCSE Biology — Core Definitions",
  "Essential definitions and key concepts for Cambridge IGCSE Biology (0610).",
  "https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=800&q=80"
);

const bioCards: [string, string, string][] = [
  ["What is diffusion?", "The net movement of particles from a region of higher concentration to a region of lower concentration, down the concentration gradient. It is passive (no ATP required).", "Transport"],
  ["What is osmosis?", "The net movement of water molecules from a region of higher water potential to a region of lower water potential, across a partially permeable membrane.", "Transport"],
  ["What is active transport?", "The movement of molecules or ions across a membrane against their concentration gradient, using energy (ATP) and carrier proteins.", "Transport"],
  ["State the function of the mitochondria.", "Site of aerobic respiration — releases ATP energy for the cell. Has a folded inner membrane (cristae) to increase surface area.", "Cell Biology"],
  ["State the function of ribosomes.", "Site of protein synthesis (translation of mRNA into polypeptide chains).", "Cell Biology"],
  ["What is the word equation for aerobic respiration?", "Glucose + Oxygen → Carbon dioxide + Water (+ energy released as ATP)", "Respiration"],
  ["What is the word equation for anaerobic respiration in animals?", "Glucose → Lactic acid (+ small amount of energy)", "Respiration"],
  ["What is the word equation for photosynthesis?", "Carbon dioxide + Water → Glucose + Oxygen (using light energy and chlorophyll)", "Photosynthesis"],
  ["Name three limiting factors of photosynthesis.", "1. Light intensity  2. Carbon dioxide concentration  3. Temperature (enzyme activity)", "Photosynthesis"],
  ["What is a gene?", "A section of DNA that codes for a specific protein (sequence of amino acids).", "Genetics"],
  ["What is the difference between genotype and phenotype?", "Genotype = the alleles present (e.g. Aa). Phenotype = the observable characteristic expressed (e.g. brown eyes).", "Genetics"],
  ["What is codominance?", "When both alleles are expressed equally in the phenotype — neither is dominant over the other (e.g. blood type AB).", "Genetics"],
  ["What is eutrophication?", "Excess fertilisers run into water → algal bloom → blocks light → aquatic plants die → decomposers multiply → use up O₂ → fish die.", "Ecology"],
  ["What is the role of bile in digestion?", "Produced in the liver, stored in the gall bladder. Emulsifies fats — breaks large fat droplets into smaller ones to increase surface area for lipase.", "Nutrition"],
  ["How are villi adapted for absorption?", "Large surface area (villi + microvilli), single layer of epithelial cells (short diffusion distance), rich blood supply (steep concentration gradient), lacteals for fat absorption.", "Nutrition"],
  ["What is a reflex arc?", "Receptor → Sensory neurone → Relay neurone (spinal cord) → Motor neurone → Effector. A rapid, automatic response that bypasses the brain.", "Nervous System"],
  ["What is the role of insulin?", "Released by the pancreas when blood glucose is HIGH. Converts excess glucose to glycogen for storage in the liver and muscles.", "Hormones"],
  ["What is the difference between aerobic and anaerobic respiration?", "Aerobic: uses oxygen, produces CO₂ + H₂O, releases lots of ATP. Anaerobic: no oxygen, produces lactic acid (animals) or ethanol + CO₂ (yeast), releases little ATP.", "Respiration"],
  ["What are the products of digestion of proteins?", "Amino acids (by protease enzymes — pepsin in stomach, trypsin in small intestine).", "Nutrition"],
  ["What is natural selection?", "Organisms with advantageous variations survive and reproduce more successfully, passing on their alleles to offspring. Over generations, the population changes.", "Evolution"],
];

for (const [front, back, topic] of bioCards) {
  insertCard(bioDeckId, front, back, topic);
}
updateDeckCount(bioDeckId);

// ─── Chemistry Flashcard Deck ────────────────────────────────────────────────
console.log("Seeding Chemistry flashcard deck…");
const chemDeckId = upsertDeck(
  "Chemistry",
  "IGCSE Chemistry — Core Definitions",
  "Essential definitions and key concepts for Cambridge IGCSE Chemistry (0620).",
  "https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=800&q=80"
);

const chemCards: [string, string, string][] = [
  ["What is an isotope?", "Atoms of the same element with the same number of protons but different numbers of neutrons (e.g. carbon-12 and carbon-14).", "Atomic Structure"],
  ["What is ionic bonding?", "The electrostatic attraction between oppositely charged ions. A metal loses electrons (cation) and a non-metal gains electrons (anion).", "Bonding"],
  ["What is covalent bonding?", "The sharing of pairs of electrons between non-metal atoms to achieve a full outer shell.", "Bonding"],
  ["What is the test for an alkene?", "Shake with bromine water — it decolourises from orange/brown to colourless, indicating a C=C double bond (unsaturation).", "Organic Chemistry"],
  ["What is a catalyst?", "A substance that increases the rate of a reaction by providing an alternative pathway with lower activation energy. It is not used up in the reaction.", "Rates of Reaction"],
  ["What is the difference between strong and weak acids?", "Strong acids fully ionise in water (e.g. HCl, H₂SO₄, HNO₃). Weak acids only partially ionise (e.g. ethanoic acid, carbonic acid).", "Acids & Bases"],
  ["What happens at the cathode during electrolysis?", "Positive ions (cations) gain electrons and are reduced. Metals or hydrogen are deposited. (Reduction = gain of electrons)", "Electrolysis"],
  ["What happens at the anode during electrolysis?", "Negative ions (anions) lose electrons and are oxidised. Non-metals (e.g. Cl₂, O₂) are released. (Oxidation = loss of electrons)", "Electrolysis"],
  ["What is the general formula for alkanes?", "CₙH₂ₙ₊₂ — saturated hydrocarbons with single C-C bonds only.", "Organic Chemistry"],
  ["What is the general formula for alkenes?", "CₙH₂ₙ — unsaturated hydrocarbons containing at least one C=C double bond.", "Organic Chemistry"],
  ["What is neutralisation?", "The reaction between an acid and a base to form a salt and water. Acid + Base → Salt + Water.", "Acids & Bases"],
  ["What is the reactivity series?", "An order of metals from most to least reactive: K, Na, Ca, Mg, Al, Zn, Fe, Sn, Pb, H, Cu, Ag, Au. Used to predict displacement reactions.", "Metals"],
  ["What is the Haber process?", "Industrial synthesis of ammonia: N₂ + 3H₂ ⇌ 2NH₃. Conditions: 450°C, 200 atm, iron catalyst. A compromise between yield and rate.", "Industrial Chemistry"],
  ["What is relative atomic mass (Ar)?", "The weighted average mass of an atom of an element relative to 1/12 the mass of carbon-12, taking into account the abundance of each isotope.", "Atomic Structure"],
  ["What is fermentation?", "Glucose → Ethanol + Carbon dioxide. Carried out by yeast enzymes at ~37°C in anaerobic conditions. Used to make alcoholic drinks and biofuels.", "Organic Chemistry"],
];

for (const [front, back, topic] of chemCards) {
  insertCard(chemDeckId, front, back, topic);
}
updateDeckCount(chemDeckId);

// ─── Physics Flashcard Deck ──────────────────────────────────────────────────
console.log("Seeding Physics flashcard deck…");
const physDeckId = upsertDeck(
  "Physics",
  "IGCSE Physics — Formulae & Definitions",
  "Key formulae, definitions, and concepts for Cambridge IGCSE Physics (0625).",
  "https://images.unsplash.com/photo-1567930785238-e8ca9e29b7ed?w=800&q=80"
);

const physCards: [string, string, string][] = [
  ["State Newton's Second Law of Motion.", "The resultant force on an object equals its mass multiplied by its acceleration: F = ma (N = kg × m/s²).", "Forces & Motion"],
  ["What is the formula for momentum?", "p = mv  (momentum = mass × velocity). Units: kg m/s. Momentum is a vector quantity.", "Momentum"],
  ["State the principle of conservation of momentum.", "In a closed system, the total momentum before a collision equals the total momentum after the collision.", "Momentum"],
  ["What is the formula for kinetic energy?", "KE = ½mv²  (kinetic energy = ½ × mass × velocity²). Units: Joules (J).", "Energy"],
  ["What is the formula for gravitational potential energy?", "GPE = mgh  (mass × gravitational field strength × height). On Earth, g ≈ 10 N/kg.", "Energy"],
  ["What is Ohm's Law?", "V = IR  (voltage = current × resistance). Applies to ohmic conductors at constant temperature.", "Electricity"],
  ["What is the formula for electrical power?", "P = IV = I²R = V²/R  (power = current × voltage). Units: Watts (W).", "Electricity"],
  ["What is the difference between transverse and longitudinal waves?", "Transverse: oscillations perpendicular to direction of travel (e.g. light, water waves). Longitudinal: oscillations parallel to direction of travel (e.g. sound).", "Waves"],
  ["What is the wave equation?", "v = fλ  (wave speed = frequency × wavelength). Units: m/s = Hz × m.", "Waves"],
  ["What is specific heat capacity?", "The energy needed to raise the temperature of 1 kg of a substance by 1°C. Formula: Q = mcΔT.", "Thermal Physics"],
  ["What is the difference between conduction, convection, and radiation?", "Conduction: heat transfer through solids via vibrating particles. Convection: heat transfer in fluids via convection currents. Radiation: heat transfer by infrared electromagnetic waves (no medium needed).", "Thermal Physics"],
  ["What is terminal velocity?", "When the drag force equals the weight of a falling object, the resultant force is zero, so acceleration is zero and the object falls at constant velocity.", "Forces & Motion"],
  ["What is the formula for pressure?", "P = F/A  (pressure = force ÷ area). Units: Pascals (Pa) = N/m².", "Pressure"],
  ["What is the electromagnetic spectrum (in order)?", "Radio → Microwave → Infrared → Visible light → Ultraviolet → X-rays → Gamma rays. All travel at 3×10⁸ m/s in a vacuum.", "Waves"],
  ["What is nuclear fission?", "The splitting of a heavy nucleus (e.g. uranium-235) into two smaller nuclei when struck by a neutron, releasing a large amount of energy and more neutrons (chain reaction).", "Nuclear Physics"],
];

for (const [front, back, topic] of physCards) {
  insertCard(physDeckId, front, back, topic);
}
updateDeckCount(physDeckId);

// ─── Mathematics Flashcard Deck ──────────────────────────────────────────────
console.log("Seeding Mathematics flashcard deck…");
const mathDeckId = upsertDeck(
  "Mathematics",
  "IGCSE Mathematics — Key Theorems & Formulae",
  "Essential formulae, theorems, and methods for Cambridge IGCSE Mathematics (0580).",
  "https://images.unsplash.com/photo-1509228468518-180dd4864904?w=800&q=80"
);

const mathCards: [string, string, string][] = [
  ["State the Pythagorean theorem.", "In a right-angled triangle: a² + b² = c², where c is the hypotenuse (the side opposite the right angle).", "Geometry"],
  ["What is the quadratic formula?", "x = (−b ± √(b² − 4ac)) / 2a  for ax² + bx + c = 0. The discriminant b² − 4ac tells you the number of real roots.", "Algebra"],
  ["What is the formula for the area of a circle?", "A = πr²  (area = π × radius²). Circumference = 2πr.", "Geometry"],
  ["What is standard form?", "A number written as A × 10ⁿ where 1 ≤ A < 10 and n is an integer. E.g. 3,400,000 = 3.4 × 10⁶.", "Number"],
  ["What is the nth term formula for an arithmetic sequence?", "nth term = a + (n − 1)d, where a = first term and d = common difference.", "Sequences"],
  ["What is the sine rule?", "a/sin A = b/sin B = c/sin C. Used when you know two angles and one side, or two sides and a non-included angle.", "Trigonometry"],
  ["What is the cosine rule?", "a² = b² + c² − 2bc cos A. Used when you know three sides or two sides and the included angle.", "Trigonometry"],
  ["What is SOHCAHTOA?", "Sin = Opposite/Hypotenuse, Cos = Adjacent/Hypotenuse, Tan = Opposite/Adjacent. Used in right-angled triangles.", "Trigonometry"],
  ["What is the formula for the volume of a sphere?", "V = (4/3)πr³. Surface area = 4πr².", "Geometry"],
  ["What is the formula for the volume of a cone?", "V = (1/3)πr²h. Curved surface area = πrl, where l is the slant height.", "Geometry"],
  ["How do you find the gradient of a straight line?", "m = (y₂ − y₁) / (x₂ − x₁). The equation of a line is y = mx + c, where m is gradient and c is y-intercept.", "Algebra"],
  ["What is a vector?", "A quantity with both magnitude and direction. Represented as a column vector or with an arrow. Vectors can be added, subtracted, and multiplied by a scalar.", "Vectors"],
  ["What is the difference between mean, median, and mode?", "Mean = sum of values ÷ number of values. Median = middle value when ordered. Mode = most frequent value.", "Statistics"],
  ["What is the formula for compound interest?", "A = P(1 + r/100)ⁿ, where P = principal, r = rate %, n = number of periods.", "Number"],
  ["What is the exterior angle theorem for polygons?", "The sum of exterior angles of any polygon = 360°. Each exterior angle of a regular n-gon = 360°/n.", "Geometry"],
];

for (const [front, back, topic] of mathCards) {
  insertCard(mathDeckId, front, back, topic);
}
updateDeckCount(mathDeckId);

// ─── Biology Quiz ────────────────────────────────────────────────────────────
console.log("Seeding Biology quiz…");
const bioQuizId = upsertQuizSet(
  "Biology",
  "Cell Biology & Transport",
  "Test your knowledge of cell structure, organelles, and transport mechanisms.",
  480,
  "https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=800&q=80"
);

const bioQuestions: [string, string, string, string, string, string, string, string, number][] = [
  ["Which organelle is the site of aerobic respiration?", "Ribosome", "Mitochondria", "Nucleus", "Golgi body", "B", "Mitochondria contain enzymes for aerobic respiration and produce ATP. Their folded inner membrane (cristae) maximises surface area for this process.", "Cell Biology", 1],
  ["What is the correct definition of osmosis?", "Movement of any particles from high to low concentration", "Movement of water through any membrane", "Net movement of water molecules from higher to lower water potential across a partially permeable membrane", "Active movement of water using ATP", "C", "Osmosis specifically involves water molecules, requires a partially permeable membrane, and moves from higher to lower water potential (passive — no ATP needed).", "Transport", 2],
  ["Which of the following is found in plant cells but NOT animal cells?", "Mitochondria", "Cell membrane", "Chloroplast", "Ribosome", "C", "Chloroplasts (for photosynthesis), cell wall, and large central vacuole are plant-only features. Mitochondria, cell membrane, and ribosomes are found in both.", "Cell Biology", 3],
  ["What is the word equation for photosynthesis?", "Glucose + Oxygen → Carbon dioxide + Water", "Carbon dioxide + Water → Glucose + Oxygen", "Glucose → Lactic acid + Energy", "Carbon dioxide + Glucose → Oxygen + Water", "B", "Photosynthesis: CO₂ + H₂O → C₆H₁₂O₆ + O₂. Light energy and chlorophyll are required. The reactants are CO₂ and H₂O; the products are glucose and oxygen.", "Photosynthesis", 4],
  ["Which process requires energy (ATP)?", "Diffusion", "Osmosis", "Active transport", "Facilitated diffusion", "C", "Active transport moves substances against their concentration gradient and requires ATP and carrier proteins. Diffusion, osmosis, and facilitated diffusion are all passive (no ATP).", "Transport", 5],
  ["A cell is placed in a solution with a lower water potential than the cell. What happens?", "Water enters the cell by osmosis", "Water leaves the cell by osmosis", "Glucose enters the cell by diffusion", "The cell undergoes active transport", "B", "Water moves from higher to lower water potential. If the external solution has lower water potential, water leaves the cell — the cell shrinks (crenation in animal cells, plasmolysis in plant cells).", "Transport", 6],
  ["What is the function of the cell membrane?", "To provide structural support to the cell", "To control which substances enter and leave the cell", "To carry out protein synthesis", "To store genetic information", "B", "The cell membrane (phospholipid bilayer) is selectively permeable — it controls the movement of substances in and out of the cell by diffusion, osmosis, and active transport.", "Cell Biology", 7],
  ["Which factor does NOT affect the rate of diffusion?", "Concentration gradient", "Surface area", "The colour of the cell", "Temperature", "C", "Rate of diffusion is affected by: concentration gradient, surface area, temperature, distance/thickness, and size of molecules. Colour has no effect on diffusion rate.", "Transport", 8],
];

for (const q of bioQuestions) {
  insertQuestion(bioQuizId, q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[7], q[8]);
}

// ─── Chemistry Quiz ──────────────────────────────────────────────────────────
console.log("Seeding Chemistry quiz…");
const chemQuizId = upsertQuizSet(
  "Chemistry",
  "Atomic Structure & Bonding",
  "Test your understanding of atoms, isotopes, and chemical bonding.",
  480,
  "https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=800&q=80"
);

const chemQuestions: [string, string, string, string, string, string, string, string, number][] = [
  ["What is the charge of a proton?", "+1", "−1", "0", "+2", "A", "Protons have a relative charge of +1 and a relative mass of 1. They are found in the nucleus. The number of protons = atomic number = number of electrons in a neutral atom.", "Atomic Structure", 1],
  ["Isotopes of the same element have the same number of:", "Neutrons", "Protons", "Mass numbers", "Electrons in the outer shell only", "B", "Isotopes have the same number of protons (same element, same atomic number) but different numbers of neutrons, giving different mass numbers.", "Atomic Structure", 2],
  ["Which type of bonding involves the transfer of electrons?", "Covalent bonding", "Metallic bonding", "Ionic bonding", "Hydrogen bonding", "C", "Ionic bonding involves the transfer of electrons from a metal to a non-metal, forming oppositely charged ions held together by electrostatic attraction.", "Bonding", 3],
  ["What is the electronic configuration of sodium (atomic number 11)?", "2, 8, 1", "2, 9", "3, 8", "2, 8, 3", "A", "Electrons fill shells in order: shell 1 = max 2, shell 2 = max 8, shell 3 = max 8. Sodium (11 electrons): 2 + 8 + 1. The single outer electron explains its reactivity.", "Atomic Structure", 4],
  ["Which property is characteristic of ionic compounds?", "Low melting point", "Conduct electricity when solid", "Soluble in non-polar solvents", "Conduct electricity when molten or dissolved", "D", "Ionic compounds have high melting points (strong electrostatic forces). They conduct electricity only when molten or dissolved (ions are free to move), NOT as solids (ions are fixed in lattice).", "Bonding", 5],
  ["What does the mass number of an atom represent?", "Number of protons only", "Number of neutrons only", "Total number of protons and neutrons", "Total number of electrons", "C", "Mass number = protons + neutrons. Number of neutrons = mass number − atomic number. Electrons have negligible mass and are not included.", "Atomic Structure", 6],
  ["In a covalent bond, atoms share:", "Protons", "Neutrons", "Pairs of electrons", "Ions", "C", "Covalent bonding involves the sharing of pairs of electrons between non-metal atoms. Each shared pair counts as one covalent bond.", "Bonding", 7],
  ["Which of the following has a giant covalent structure?", "Carbon dioxide (CO₂)", "Water (H₂O)", "Diamond", "Methane (CH₄)", "C", "Diamond has a giant covalent lattice — each carbon is bonded to 4 others in a tetrahedral arrangement. This gives it an extremely high melting point and hardness. CO₂, H₂O, and CH₄ are simple molecular.", "Bonding", 8],
];

for (const q of chemQuestions) {
  insertQuestion(chemQuizId, q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[7], q[8]);
}

// ─── Physics Quiz ────────────────────────────────────────────────────────────
console.log("Seeding Physics quiz…");
const physQuizId = upsertQuizSet(
  "Physics",
  "Forces, Motion & Energy",
  "SUVAT equations, Newton's laws, momentum, and energy transformations.",
  480,
  "https://images.unsplash.com/photo-1567930785238-e8ca9e29b7ed?w=800&q=80"
);

const physQuestions: [string, string, string, string, string, string, string, string, number][] = [
  ["A car accelerates from 0 to 20 m/s in 5 s. What is its acceleration?", "100 m/s²", "4 m/s²", "0.25 m/s²", "25 m/s²", "B", "a = (v − u) / t = (20 − 0) / 5 = 4 m/s². Always identify u (initial), v (final), and t before choosing a SUVAT equation.", "Forces & Motion", 1],
  ["What does the area under a velocity-time graph represent?", "Acceleration", "Speed", "Displacement", "Force", "C", "On a velocity-time graph: gradient = acceleration, area under the graph = displacement (distance travelled). This is a key graph interpretation skill.", "Forces & Motion", 2],
  ["A 2 kg object moving at 5 m/s has a momentum of:", "10 kg m/s", "2.5 kg m/s", "7 kg m/s", "0.4 kg m/s", "A", "p = mv = 2 × 5 = 10 kg m/s. Momentum is a vector quantity — direction matters. Always include units.", "Momentum", 3],
  ["Which of Newton's laws states that every action has an equal and opposite reaction?", "First Law", "Second Law", "Third Law", "Law of Gravitation", "C", "Newton's Third Law: when object A exerts a force on object B, object B exerts an equal and opposite force on object A. The forces act on DIFFERENT objects.", "Forces & Motion", 4],
  ["What is the kinetic energy of a 4 kg object moving at 3 m/s?", "12 J", "18 J", "36 J", "6 J", "B", "KE = ½mv² = ½ × 4 × 3² = ½ × 4 × 9 = 18 J. Remember to square the velocity before multiplying.", "Energy", 5],
  ["At terminal velocity, the resultant force on a falling object is:", "Equal to its weight", "Greater than its weight", "Zero", "Equal to the drag force only", "C", "At terminal velocity: weight (down) = drag force (up). Resultant force = 0, so acceleration = 0, and the object falls at constant velocity.", "Forces & Motion", 6],
  ["What is the unit of electrical resistance?", "Ampere (A)", "Volt (V)", "Ohm (Ω)", "Watt (W)", "C", "Resistance is measured in Ohms (Ω). From Ohm's Law: R = V/I. A component has a resistance of 1 Ω if a voltage of 1 V drives a current of 1 A through it.", "Electricity", 7],
  ["Which type of wave requires a medium to travel through?", "Light waves", "Radio waves", "Sound waves", "X-rays", "C", "Sound is a longitudinal mechanical wave — it requires a medium (solid, liquid, or gas) to travel through. Electromagnetic waves (light, radio, X-rays) can travel through a vacuum.", "Waves", 8],
];

for (const q of physQuestions) {
  insertQuestion(physQuizId, q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[7], q[8]);
}

// ─── Mathematics Quiz ────────────────────────────────────────────────────────
console.log("Seeding Mathematics quiz…");
const mathQuizId = upsertQuizSet(
  "Mathematics",
  "Algebra & Number",
  "Quadratics, simultaneous equations, sequences, and number skills.",
  480,
  "https://images.unsplash.com/photo-1509228468518-180dd4864904?w=800&q=80"
);

const mathQuestions: [string, string, string, string, string, string, string, string, number][] = [
  ["Solve: 2x + 5 = 13", "x = 4", "x = 9", "x = 3", "x = 6", "A", "2x = 13 − 5 = 8, so x = 4. Always perform the same operation to both sides of the equation.", "Algebra", 1],
  ["What is the value of 3² + 4²?", "25", "49", "14", "7", "A", "3² = 9, 4² = 16. 9 + 16 = 25. Note: √25 = 5, which is the hypotenuse of a 3-4-5 right triangle (Pythagorean triple).", "Number", 2],
  ["Factorise: x² + 5x + 6", "(x + 2)(x + 3)", "(x + 1)(x + 6)", "(x − 2)(x − 3)", "(x + 6)(x − 1)", "A", "Find two numbers that multiply to 6 and add to 5: 2 and 3. So x² + 5x + 6 = (x + 2)(x + 3). Check by expanding.", "Algebra", 3],
  ["What is 15% of 240?", "36", "24", "48", "30", "A", "15% of 240 = (15/100) × 240 = 0.15 × 240 = 36. Or: 10% = 24, 5% = 12, so 15% = 36.", "Number", 4],
  ["The nth term of a sequence is 3n + 2. What is the 5th term?", "17", "15", "13", "20", "A", "Substitute n = 5: 3(5) + 2 = 15 + 2 = 17. The sequence is 5, 8, 11, 14, 17… (arithmetic, common difference 3).", "Sequences", 5],
  ["Solve the simultaneous equations: x + y = 7 and x − y = 3", "x = 5, y = 2", "x = 4, y = 3", "x = 6, y = 1", "x = 3, y = 4", "A", "Add the equations: 2x = 10, so x = 5. Substitute: 5 + y = 7, so y = 2. Check: 5 − 2 = 3 ✓", "Algebra", 6],
  ["What is 2.4 × 10³ in ordinary form?", "240", "2400", "24000", "0.0024", "B", "2.4 × 10³ = 2.4 × 1000 = 2400. For positive powers of 10, move the decimal point right. For negative powers, move left.", "Number", 7],
  ["A triangle has sides 5 cm, 12 cm, and 13 cm. Is it right-angled?", "No, because 5 + 12 ≠ 13", "Yes, because 5² + 12² = 13²", "No, because the sides are not equal", "Yes, because all sides are different", "B", "Check: 5² + 12² = 25 + 144 = 169 = 13². Since a² + b² = c², it is a right-angled triangle (a 5-12-13 Pythagorean triple).", "Geometry", 8],
];

for (const q of mathQuestions) {
  insertQuestion(mathQuizId, q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[7], q[8]);
}

// ─── Done ────────────────────────────────────────────────────────────────────
db.close();
console.log("✅ Seed complete!");
console.log(`  Biology deck:    ${bioDeckId}`);
console.log(`  Chemistry deck:  ${chemDeckId}`);
console.log(`  Physics deck:    ${physDeckId}`);
console.log(`  Maths deck:      ${mathDeckId}`);
console.log(`  Biology quiz:    ${bioQuizId}`);
console.log(`  Chemistry quiz:  ${chemQuizId}`);
console.log(`  Physics quiz:    ${physQuizId}`);
console.log(`  Maths quiz:      ${mathQuizId}`);
