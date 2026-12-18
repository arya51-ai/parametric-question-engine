# Parametric Question Engine generates solver-verified Quantitative Reasoning and General Chemistry questions

Every item comes from a deterministic solver and ships with five multiple-choice options. Distractors are the specific mistakes a test-taker makes on that item. Questions are correct by construction, reproducible from a seed, and tuned by reasoning depth. No dependencies: pure Node (ESM) and the standard library.

The difficulty profile matches the DAT (Dental Admission Test). The same method fits other quantitative item banks. The engine has 17 Quantitative Reasoning archetypes and 15 General Chemistry archetypes.

## Design

Each archetype samples parameters, runs a solver, and builds the options from that answer. The correct choice is the solver output.

Every wrong option is a named error mode: averaging two speeds where the harmonic mean is required, permutation versus combination, using a diameter as a radius, reporting pOH where the item asks for pH, or dropping a stoichiometric coefficient.

Easy, medium, and hard scale by solution steps and concept layering. The target exam allows a calculator, so the scale tracks reasoning.

A seeded PRNG (mulberry32) makes one seed yield one bank. Regeneration is deterministic, and generated diffs stay meaningful.

## Architecture

```
core/                shared, dependency-free
  rng.js             seeded PRNG (mulberry32) and sampling helpers
  options.js         assembles and validates the 5 lettered options, with number and fraction formatting
quant/               Quantitative Reasoning engine
  archetypes.js      17 archetypes (work-rate, mixtures, probability, geometry, trig, ...)
  build.js           blueprint, generate-with-retry, dedupe, validate, write
chem/                General Chemistry engine
  data.js            atomic masses, constants, reaction, Ka, and redox tables, formula-mass parser
  archetypes.js      15 archetypes (stoichiometry, gas laws, pH, equilibrium, thermo, ...)
  build.js           same pipeline, chemistry blueprint
  selftest.mjs       asserts solver identities and parser correctness before a build
```

## Run

```bash
node chem/selftest.mjs
node quant/build.js
node chem/build.js
```

`node chem/selftest.mjs` checks the chemistry solvers and the formula parser. `node quant/build.js` writes the QR bank to `output/quant/`. `node chem/build.js` writes the chemistry bank to `output/chem/`. Each build prints a per-topic and per-difficulty report.

## Item shape

```json
{
  "id": "qr_eng_00001",
  "topic": "Geometry",
  "subtopic": "Coordinate Geometry",
  "difficulty": "hard",
  "question": "What is the distance between the points (1, -4) and (-7, -19)?",
  "options": ["A. 289", "B. 17", "C. 4.8", "D. 23", "E. 11.5"],
  "correct": "B",
  "explanation": "d = √[(Δx)² + (Δy)²] = √[(8)² + (15)²] = √289 = 17. Forgetting the square root leaves 289. Adding the legs gives 23.",
  "tags": ["geometry", "coordinate", "distance"]
}
```

`289` is the forgot-the-square-root error. `23` is the added-the-legs error. `11.5` is the averaged-the-legs error. More samples are in [`examples/`](examples/).

## Contract

Each archetype implements:

```js
gen(rng, difficulty) -> { question, answer, distractors, fmt, explanation }
```

`answer` is the solver result. `distractors` are raw trap values, each keyed to a specific error. `fmt` turns a value into option text (units, significant figures) and is applied the same way to all five options, so every choice is formatted alike.

`build.js` follows a topic blueprint (weights per subtopic) and a difficulty mix, generates with retry, deduplicates, runs a structural validator, and writes the bank. `core/options.js` places the correct answer among the distractors and records the letter it lands on. The answer key matches the solver.

### Chemistry self-test

`chem/selftest.mjs` runs before any bank is generated. It asserts known values:

```
formulaMass("(NH4)2SO4") ≈ 132.17      pH(1e-4 M H+) = 4
E°cell(Zn anode, Cu cathode) = 1.10 V  28.02 g N2 -> 34.08 g NH3 (mass-mass)
PV=nRT converts °C to K internally      unknown element symbols throw
```

It then smoke-tests all 15 archetypes across 3 difficulties and checks that each item is well formed. A wrong solver fails this gate.

## Coverage

Quantitative Reasoning, 17 archetypes: applied math (work-rate, distance-rate-time, mixtures, ratio, proportion, variation, percentages, simple and compound interest, unit conversion), algebra (systems, exponents and radicals, quadratic applications), probability and statistics (with and without replacement, counting, weighted mean, missing value), geometry (area, composite and circle regions, volume and scaling, coordinate geometry), trigonometry.

General Chemistry, 15 archetypes: stoichiometry (molar mass, mole conversions, mass-mass, limiting reagent and percent yield, percent composition, empirical and molecular formula), solutions (molarity and dilution), gases (ideal and combined laws, gas stoichiometry at STP), acids and bases (strong and weak-acid pH), equilibrium (Keq and ICE), thermochemistry (calorimetry, Hess's law), kinetics (rate law), electrochemistry (standard cell potential).

A typical run yields about 520 QR items and about 600 General Chemistry items at that difficulty mix, with zero invalid items and all items unique.

## License

MIT © 2026 Arya Mehta
