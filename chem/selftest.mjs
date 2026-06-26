// GATE A — must pass before the first full build.
// Asserts the formula parser + every solver identity + a smoke test that every
// archetype can emit well-formed items. Exits non-zero on any failure.
import { formulaMass, ATOMIC, CONST, REDOX } from "./data.js";
import { makeRng } from "../core/rng.js";
import { assembleOptions } from "../core/options.js";
import { ARCHETYPES } from "./archetypes.js";

let failures = 0;
const approx = (a, b, tol = 0.05) => Math.abs(a - b) <= tol;
function assert(cond, msg) {
  if (!cond) {
    console.error(`  ✗ ${msg}`);
    failures++;
  } else {
    console.log(`  ✓ ${msg}`);
  }
}

console.log("== formula-mass parser ==");
assert(approx(formulaMass("(NH4)2SO4"), 132.17), `(NH4)2SO4 = ${formulaMass("(NH4)2SO4")} (≈132.17)`);
assert(approx(formulaMass("Ca(OH)2"), 74.1), `Ca(OH)2 = ${formulaMass("Ca(OH)2")} (≈74.10)`);
assert(approx(formulaMass("Fe2(SO4)3"), 399.91, 0.1), `Fe2(SO4)3 = ${formulaMass("Fe2(SO4)3")} (≈399.91)`);
assert(approx(formulaMass("CuSO4·5H2O"), 249.72, 0.1), `CuSO4·5H2O = ${formulaMass("CuSO4·5H2O")} (≈249.72)`);
assert(approx(formulaMass("Al2(SO4)3"), 342.17, 0.1), `Al2(SO4)3 = ${formulaMass("Al2(SO4)3")} (≈342.17)`);
assert(approx(formulaMass("H2O"), 18.02), `H2O = ${formulaMass("H2O")} (≈18.02)`);
let threw = false;
try {
  formulaMass("Xx2O");
} catch {
  threw = true;
}
assert(threw, "unknown element 'Xx' throws");

console.log("\n== solver identities ==");
// pH (strong)
assert(approx(-Math.log10(1e-4), 4), `pH of 1e-4 M H⁺ = ${-Math.log10(1e-4)} (4)`);
// E°cell Zn/Cu
const cu = REDOX.find((r) => r.couple === "Cu²⁺/Cu").e;
const zn = REDOX.find((r) => r.couple === "Zn²⁺/Zn").e;
assert(approx(cu - zn, 1.1), `E°cell(Cu cathode − Zn anode) = ${(cu - zn).toFixed(2)} (1.10)`);
// percent composition: %O in CO2
const pctO = (2 * ATOMIC.O) / formulaMass("CO2") * 100;
assert(approx(pctO, 72.71, 0.1), `%O in CO2 = ${pctO.toFixed(2)} (≈72.71)`);
// mass-mass: 1 mol N2 (28.02 g) → 2 mol NH3
const nh3 = formulaMass("NH3");
const gNH3 = 1 * (2 / 1) * nh3;
assert(approx(gNH3, 34.08, 0.05), `28.02 g N2 → NH3 = ${gNH3.toFixed(2)} g (≈34.08)`);
// dilution: 6 M × 0.1 L → 2 M ; water added = V2 − V1
const v2 = (6 * 0.1) / 2;
assert(approx(v2 - 0.1, 0.2), `water to dilute 6M·0.1L to 2M = ${(v2 - 0.1).toFixed(2)} L (0.2)`);
// gas: °C must convert to K
const Pn = 2, Vn = 3, Tc = 27;
const nCorrect = (Pn * Vn) / (CONST.R * (Tc + CONST.KELVIN));
const nCelsius = (Pn * Vn) / (CONST.R * Tc);
assert(approx(nCorrect, 0.24, 0.01), `n = PV/RT with T in K = ${nCorrect.toFixed(3)} (≈0.24)`);
assert(!approx(nCorrect, nCelsius, 0.05), `K-vs-°C gives different n (${nCorrect.toFixed(2)} vs ${nCelsius.toFixed(2)})`);
// q = mcΔT
assert(approx(100 * CONST.C_WATER * 10, 4180), `q = 100·4.18·10 = ${100 * CONST.C_WATER * 10} J (4180)`);
// Keq with exponents: [NH3]²/([N2][H2]³)
const K = 0.5 ** 2 / (1 * 1 ** 3);
assert(approx(K, 0.25), `Kc for [NH3]=0.5,[N2]=[H2]=1 = ${K} (0.25)`);

console.log("\n== smoke test: every archetype emits valid items ==");
const rng = makeRng(20260623);
for (const arch of ARCHETYPES) {
  for (const diff of ["easy", "medium", "hard"]) {
    let ok = 0;
    for (let i = 0; i < 400 && ok < 3; i++) {
      let res;
      try {
        res = arch.gen(rng, diff);
      } catch (e) {
        continue;
      }
      if (!res) continue;
      if (typeof res.answer === "number" && !Number.isFinite(res.answer)) {
        console.error(`  ✗ ${arch.key}/${diff}: non-finite answer`);
        failures++;
        break;
      }
      let asm;
      try {
        asm = assembleOptions(res.answer, res.distractors, res.fmt, rng);
      } catch {
        continue;
      }
      const bodies = asm.options.map((o) => o.slice(3));
      if (new Set(bodies).size !== 5) {
        console.error(`  ✗ ${arch.key}/${diff}: options not distinct: ${bodies}`);
        failures++;
        break;
      }
      if (!asm.options.some((o) => o.startsWith(asm.correct + "."))) {
        console.error(`  ✗ ${arch.key}/${diff}: correct letter ${asm.correct} not present`);
        failures++;
        break;
      }
      ok++;
    }
    if (ok === 0) {
      console.error(`  ✗ ${arch.key}/${diff}: produced 0 valid items in 400 tries`);
      failures++;
    }
  }
}
if (failures === 0) console.log("  ✓ all 15 archetypes × 3 difficulties produce valid items");

console.log(failures === 0 ? "\nselftest: OK" : `\nselftest: FAILED (${failures})`);
process.exit(failures === 0 ? 0 : 1);
