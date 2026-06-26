// QR archetype library. Each archetype exposes gen(rng, diff) and returns:
//   { question, answer, distractors, fmt, explanation }
// answer is the SOLVED value; distractors are trap values from real DAT
// mistakes. The builder formats + shuffles + letters them, so the correct
// option is the solver's output by construction.
import { round, num, money, pct, withUnit, frac, gcd } from "../core/options.js";

// ---- small math helpers ----
const fact = (n) => {
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
};
const nCr = (n, r) => fact(n) / (fact(r) * fact(n - r));
const nPr = (n, r) => fact(n) / fact(n - r);
const piTerm = (c) => {
  c = round(c, 2);
  if (c === 0) return "0";
  if (c === 1) return "π";
  if (c === -1) return "−π";
  return `${num(c)}π`;
};
// "a − bπ" style
const minusPi = (a, b) => {
  const bt = round(b, 2);
  if (bt === 0) return num(a);
  return `${num(a)} − ${piTerm(bt)}`;
};

const TRIPLES = [
  [3, 4, 5],
  [6, 8, 10],
  [5, 12, 13],
  [8, 15, 17],
  [9, 12, 15],
  [7, 24, 25],
];

// ============================================================ APPLIED MATH

const workRate = {
  key: "work_rate",
  topic: "Applied Mathematics",
  subtopic: "Work & Rate",
  w: 5,
  tags: ["work-rate", "applied", "word-problem"],
  gen(rng, diff) {
    const fmt = withUnit("hours");
    if (diff === "hard") {
      // inlet vs drain: net fill time t = ab/(b-a), a<b
      let a, b, t;
      for (let i = 0; i < 400; i++) {
        a = rng.int(2, 9);
        t = rng.int(a + 1, a + 12);
        const bb = (t * a) / (t - a);
        if (Number.isInteger(bb) && bb > a && bb <= 120) {
          b = bb;
          break;
        }
      }
      if (!b) return workRate.gen(rng, "medium");
      return {
        question: `A water tank is filled by an inlet pipe in ${a} hours, but a drain pipe can empty the full tank in ${b} hours. If both pipes are open, how long does it take to fill the tank?`,
        answer: t,
        distractors: [round((a * b) / (a + b), 2), a + b, Math.abs(b - a), round(t / 2, 2)],
        fmt,
        explanation: `Inlet rate = 1/${a} tank/hr; drain rate = −1/${b} tank/hr. Net rate = 1/${a} − 1/${b} = ${b - a}/${a * b} tank/hr. Time = reciprocal = ${a * b}/${b - a} = ${t} hours. (Adding the rates instead of subtracting gives ${round((a * b) / (a + b), 2)} — the trap.)`,
      };
    }
    // combined work: t = ab/(a+b)
    let a, b, t;
    for (let i = 0; i < 400; i++) {
      t = rng.int(2, 6);
      a = rng.int(t + 1, t + 10);
      const bb = (a * t) / (a - t);
      if (Number.isInteger(bb) && bb !== a && bb > 0 && bb <= 60) {
        b = bb;
        break;
      }
    }
    if (!b) {
      a = 6;
      b = 3;
      t = 2;
    }
    return {
      question: `One worker can complete a job in ${a} hours; a second worker can complete the same job in ${b} hours. Working together, how long will the job take?`,
      answer: t,
      distractors: [a + b, round((a + b) / 2, 2), Math.abs(a - b), round(2 * t, 2)],
      fmt,
      explanation: `Combined rate = 1/${a} + 1/${b} = ${a + b}/${a * b} job/hr. Time = ${a * b}/${a + b} = ${t} hours. Note it must be less than the faster worker alone — adding the times (${a + b}) or averaging them (${round((a + b) / 2, 2)}) are the classic errors.`,
    };
  },
};

const distanceRate = {
  key: "distance_rate",
  topic: "Applied Mathematics",
  subtopic: "Distance · Rate · Time",
  w: 5,
  tags: ["distance-rate-time", "average-speed", "applied"],
  gen(rng, diff) {
    if (diff === "hard") {
      // average speed for a round trip (harmonic mean) — the signature trap
      const pairs = [
        [30, 60, 40],
        [20, 60, 30],
        [40, 60, 48],
        [20, 30, 24],
        [15, 30, 20],
        [10, 40, 16],
        [12, 36, 18],
        [12, 84, 21],
        [10, 15, 12],
      ];
      const [v1, v2, h] = rng.pick(pairs);
      return {
        question: `A driver travels from town A to town B at ${v1} mph, then returns along the same road at ${v2} mph. What is the average speed for the entire round trip?`,
        answer: h,
        distractors: [round((v1 + v2) / 2, 2), v1 + v2, Math.abs(v1 - v2), Math.min(v1, v2)],
        fmt: withUnit("mph"),
        explanation: `Average speed = total distance ÷ total time, not the average of the two speeds. For equal distances it is the harmonic mean: 2·${v1}·${v2}/(${v1}+${v2}) = ${2 * v1 * v2}/${v1 + v2} = ${h} mph. Averaging the speeds gives ${round((v1 + v2) / 2, 2)} — wrong, because more time is spent at the slower speed.`,
      };
    }
    if (diff === "medium") {
      // two objects toward each other
      const v1 = rng.int(30, 60);
      const v2 = rng.int(30, 60);
      const t = rng.int(2, 5);
      const D = (v1 + v2) * t;
      return {
        question: `Two cars start ${D} miles apart and drive directly toward each other, one at ${v1} mph and the other at ${v2} mph. How many hours until they meet?`,
        answer: t,
        distractors: [
          round(D / Math.max(1, Math.abs(v1 - v2)), 2),
          round(D / v1, 2),
          round(D / v2, 2),
          round(D / (v1 + v2) / 2, 2) || 1,
        ],
        fmt: withUnit("hours"),
        explanation: `Closing speed = ${v1} + ${v2} = ${v1 + v2} mph. Time = distance ÷ closing speed = ${D}/${v1 + v2} = ${t} hours. (Subtracting the speeds applies only if one chases the other.)`,
      };
    }
    // easy: d = r t, solve for time
    const r = rng.int(40, 70);
    const t = rng.int(2, 6);
    const d = r * t;
    return {
      question: `A car travels ${d} miles at a constant speed of ${r} mph. How long does the trip take?`,
      answer: t,
      distractors: [round(d / (r / 2), 2), round(d * r, 2), round(r / t, 2), t + 1],
      fmt: withUnit("hours"),
      explanation: `time = distance ÷ rate = ${d} ÷ ${r} = ${t} hours.`,
    };
  },
};

const mixture = {
  key: "mixture",
  topic: "Applied Mathematics",
  subtopic: "Mixtures & Concentration",
  w: 4,
  tags: ["mixture", "concentration", "applied"],
  gen(rng, diff) {
    if (diff === "hard") {
      // dilute by adding water to reach target %
      const c = rng.pick([40, 50, 60, 25, 20, 80]);
      const t = rng.pick([10, 15, 20, 25, 30].filter((x) => x < c));
      const V = rng.pick([2, 3, 4, 5, 6].map((k) => k * (t / gcd(c - t, t))));
      const x = round((V * (c - t)) / t, 2);
      if (!Number.isInteger(x) || x <= 0) return mixture.gen(rng, "medium");
      return {
        question: `A chemist has ${V} liters of a ${c}% acid solution. How many liters of pure water must be added to dilute it to a ${t}% solution?`,
        answer: x,
        distractors: [round((V * (c - t)) / c, 2), round((V * (c - t)) / 100, 2), c - t, round((V * t) / c, 2)],
        fmt: withUnit("L"),
        explanation: `The amount of acid is fixed: ${V}·${c}% = ${round((V * c) / 100, 2)} L. After adding x L of water: acid/(${V}+x) = ${t}%. Solve: x = V(c−t)/t = ${V}(${c}−${t})/${t} = ${x} L.`,
      };
    }
    if (diff === "medium") {
      // mix two solutions
      const c1 = rng.pick([10, 20, 30, 40]);
      const c2 = rng.pick([50, 60, 70, 80]);
      const V1 = rng.int(1, 6);
      const V2 = rng.int(1, 6);
      const c = round((V1 * c1 + V2 * c2) / (V1 + V2), 2);
      return {
        question: `${V1} liters of a ${c1}% saline solution is mixed with ${V2} liters of a ${c2}% saline solution. What is the concentration of the resulting mixture?`,
        answer: c,
        distractors: [round((c1 + c2) / 2, 2), c1 + c2, round((V1 * c1 + V2 * c2) / 100, 2), Math.abs(c2 - c1)],
        fmt: pct,
        explanation: `Total solute = ${V1}·${c1}% + ${V2}·${c2}% = ${round(V1 * c1 + V2 * c2, 2)} "percent-liters"; total volume = ${V1 + V2} L. Concentration = ${round(V1 * c1 + V2 * c2, 2)}/${V1 + V2} = ${c}%. Averaging the two percentages (${round((c1 + c2) / 2, 2)}%) ignores the different volumes.`,
      };
    }
    // easy: amount of solute
    const c = rng.pick([5, 10, 15, 20, 25]);
    const V = rng.int(2, 8);
    const amt = round((V * c) / 100, 2);
    return {
      question: `How many liters of salt are in ${V} liters of a ${c}% salt solution?`,
      answer: amt,
      distractors: [c, round((V * c) / 10, 2), round(V / c, 2), round(V + c, 2)],
      fmt: withUnit("L"),
      explanation: `${c}% of ${V} = ${c}/100 · ${V} = ${amt} L.`,
    };
  },
};

const ratioProp = {
  key: "ratio_proportion",
  topic: "Applied Mathematics",
  subtopic: "Ratio, Proportion & Variation",
  w: 5,
  tags: ["ratio", "proportion", "variation"],
  gen(rng, diff) {
    if (diff === "hard") {
      // inverse variation
      const k = rng.pick([24, 36, 48, 60, 72, 120]);
      const x1 = rng.pick([2, 3, 4, 6].filter((d) => k % d === 0));
      const x2 = rng.pick([2, 3, 4, 6, 8].filter((d) => k % d === 0 && d !== x1));
      const y1 = k / x1;
      const y2 = k / x2;
      return {
        question: `y varies inversely with x. When x = ${x1}, y = ${y1}. What is y when x = ${x2}?`,
        answer: y2,
        distractors: [round((y1 * x2) / x1, 2), round(y1 * (x2 / x1), 2), round(y1 + (x2 - x1), 2), x2 * y1],
        fmt: num,
        explanation: `Inverse variation: xy = k is constant. k = ${x1}·${y1} = ${k}. So y = k/x = ${k}/${x2} = ${y2}. (Treating it as direct variation gives ${round((y1 * x2) / x1, 2)} — the trap.)`,
      };
    }
    if (diff === "medium") {
      // three-part ratio, difference of two shares
      const r = rng.sample([1, 2, 3, 4, 5], 3);
      const sum = r.reduce((a, b) => a + b, 0);
      const unit = rng.int(4, 12);
      const total = sum * unit;
      const shares = r.map((x) => x * unit);
      const big = Math.max(...shares);
      const small = Math.min(...shares);
      const ans = big - small;
      return {
        question: `An amount of $${total} is divided among three people in the ratio ${r[0]} : ${r[1]} : ${r[2]}. How much more does the largest share receive than the smallest?`,
        answer: ans,
        distractors: [big, small, round(total / 3, 2), round(total / sum, 2)],
        fmt: money,
        explanation: `Total parts = ${r.join("+")} = ${sum}; each part = $${total}/${sum} = $${unit}. Largest = $${big}, smallest = $${small}; difference = $${ans}.`,
      };
    }
    // easy: split in 2-part ratio, find one share
    const a = rng.int(1, 5);
    let b = rng.int(1, 5);
    if (b === a) b = (b % 5) + 1; // avoid a degenerate "n : n" ratio
    const unit = rng.int(5, 15);
    const total = (a + b) * unit;
    const shareA = a * unit;
    return {
      question: `$${total} is split between two people in the ratio ${a} : ${b}. How much does the first person receive?`,
      answer: shareA,
      distractors: [b * unit, round(total / 2, 2), round(total / (a + b), 2), total - shareA + 1],
      fmt: money,
      explanation: `Parts = ${a}+${b} = ${a + b}; each part = $${total}/${a + b} = $${unit}. First person = ${a}·$${unit} = $${shareA}.`,
    };
  },
};

const percentApp = {
  key: "percent_app",
  topic: "Applied Mathematics",
  subtopic: "Percentages",
  w: 6,
  tags: ["percent", "discount", "applied"],
  gen(rng, diff) {
    if (diff === "hard") {
      // successive percent change, net %
      const a = rng.pick([10, 20, 25, 50]);
      const b = rng.pick([10, 20, 25, 40]);
      const net = round((1 + a / 100) * (1 - b / 100) * 100 - 100, 2);
      return {
        question: `A stock rises ${a}% one year, then falls ${b}% the next year. What is the net percent change over the two years?`,
        answer: net,
        distractors: [a - b, -(a - b), round(-(a * b) / 100, 2), b - a].map((v) => round(v, 2)),
        fmt: (v) => `${v > 0 ? "+" : ""}${num(v)}%`,
        explanation: `Apply the changes multiplicatively: (1+${a}/100)(1−${b}/100) = ${round((1 + a / 100) * (1 - b / 100), 4)}, a net change of ${net}%. Subtracting the percentages (${a}−${b} = ${a - b}%) is wrong because the second change acts on a different base.`,
      };
    }
    if (diff === "medium") {
      const variant = rng.bool();
      if (variant) {
        // discount then tax
        const p = rng.pick([40, 50, 60, 80, 120, 200]);
        const d = rng.pick([10, 20, 25]);
        const t = rng.pick([5, 8, 10]);
        const final = round(p * (1 - d / 100) * (1 + t / 100), 2);
        return {
          question: `A jacket priced at $${p} is discounted ${d}%, and then ${t}% sales tax is applied to the discounted price. What is the final cost?`,
          answer: final,
          distractors: [
            round(p * (1 - (d - t) / 100), 2),
            round(p * (1 - d / 100), 2),
            round(p * (1 + t / 100) * (1 - d / 100) + p * (d / 100) * (t / 100), 2) + 1,
            round(p * (1 - d / 100 + t / 100), 2),
          ],
          fmt: money,
          explanation: `Discounted price = $${p}·(1−${d}/100) = $${round(p * (1 - d / 100), 2)}. Add tax: ·(1+${t}/100) = $${final}. Combining into a single (${d}−${t})% change is invalid.`,
        };
      }
      // reverse percent
      const orig = rng.pick([40, 50, 60, 80, 100, 150, 200]);
      const d = rng.pick([20, 25, 40, 50]);
      const sale = round(orig * (1 - d / 100), 2);
      return {
        question: `After a ${d}% discount, a textbook costs $${sale}. What was its original price?`,
        answer: orig,
        distractors: [round(sale * (1 + d / 100), 2), round(sale + (sale * d) / 100, 2), round(sale / (d / 100), 2), sale + d],
        fmt: money,
        explanation: `Sale price is (100−${d})% = ${100 - d}% of the original. Original = $${sale} ÷ ${(100 - d) / 100} = $${orig}. Adding ${d}% back to the sale price ($${round(sale * (1 + d / 100), 2)}) is the trap — it takes the percent of the wrong base.`,
      };
    }
    // easy: x% of N
    const n = rng.pick([40, 60, 80, 120, 150, 200, 250]);
    const p = rng.pick([5, 10, 15, 20, 25, 40]);
    const ans = round((n * p) / 100, 2);
    return {
      question: `What is ${p}% of ${n}?`,
      answer: ans,
      distractors: [round((n * p) / 10, 2), round(n / p, 2), round(n + p, 2), round((n * (p + 10)) / 100, 2)],
      fmt: num,
      explanation: `${p}% of ${n} = ${p}/100 · ${n} = ${ans}.`,
    };
  },
};

const interest = {
  key: "interest",
  topic: "Applied Mathematics",
  subtopic: "Simple & Compound Interest",
  w: 4,
  tags: ["interest", "compound", "applied"],
  gen(rng, diff) {
    if (diff === "easy") {
      const P = rng.pick([1000, 1500, 2000, 2500, 800]);
      const r = rng.pick([4, 5, 6, 8, 10]);
      const t = rng.int(2, 5);
      const I = round((P * r * t) / 100, 2);
      return {
        question: `$${P} is invested at ${r}% simple annual interest for ${t} years. How much interest is earned?`,
        answer: I,
        distractors: [round(P * (r / 100), 2), round((P * r * t) / 1000, 2), round(P + I, 2), round((P * r) / 100 + t, 2)],
        fmt: money,
        explanation: `Simple interest I = P·r·t = $${P}·${r}/100·${t} = $${I}.`,
      };
    }
    // compound (medium/hard): amount after t years
    const combos = [
      [1000, 10, 2],
      [2000, 10, 2],
      [1000, 20, 2],
      [1600, 25, 2],
      [1000, 10, 3],
      [800, 50, 2],
      [2000, 20, 2],
    ];
    const [P, r, t] = rng.pick(combos);
    const A = round(P * (1 + r / 100) ** t, 2);
    const simpleA = round(P + (P * r * t) / 100, 2);
    if (diff === "hard") {
      const diffAmt = round(A - simpleA, 2);
      return {
        question: `$${P} is invested for ${t} years at ${r}% per year. How much more interest is earned with annual compounding than with simple interest?`,
        answer: diffAmt,
        distractors: [round(A - P, 2), round(simpleA - P, 2), A, round(diffAmt * 2, 2)],
        fmt: money,
        explanation: `Compound amount = $${P}(1+${r}/100)^${t} = $${A}. Simple amount = $${P} + $${P}·${r}/100·${t} = $${simpleA}. Difference = $${A} − $${simpleA} = $${diffAmt}.`,
      };
    }
    return {
      question: `$${P} is invested at ${r}% annual interest compounded yearly. What is the account balance after ${t} years?`,
      answer: A,
      distractors: [simpleA, round(A - P, 2), round(P * (1 + (r * t) / 100), 2), round(P * (1 + r / 100) ** (t + 1), 2)],
      fmt: money,
      explanation: `A = P(1 + r)^t = $${P}(1+${r}/100)^${t} = $${A}. With only simple interest it would be $${simpleA}.`,
    };
  },
};

const unitConv = {
  key: "unit_conversion",
  topic: "Applied Mathematics",
  subtopic: "Unit Conversion",
  w: 4,
  tags: ["conversion", "units", "applied"],
  gen(rng, diff) {
    if (diff === "hard") {
      // multi-step volume fill
      const m3 = rng.pick([0.5, 1, 1.5, 2, 2.5]);
      const rate = rng.pick([25, 50, 100, 125]);
      const minutes = round((m3 * 1000) / rate, 2);
      return {
        question: `A tank with a capacity of ${m3} cubic meters is filled at a rate of ${rate} liters per minute. (1 m³ = 1000 L.) How many minutes does it take to fill?`,
        answer: minutes,
        distractors: [round((m3 * 100) / rate, 2), round(m3 * rate, 2), round((m3 * 1000) / (rate * 60), 2), round(rate / m3, 2)],
        fmt: withUnit("min"),
        explanation: `Capacity = ${m3}·1000 = ${m3 * 1000} L. Time = volume ÷ rate = ${m3 * 1000}/${rate} = ${minutes} min.`,
      };
    }
    if (diff === "medium") {
      // m/s -> km/h
      const v = rng.pick([5, 10, 15, 20, 25, 30]);
      const ans = round(v * 3.6, 2);
      return {
        question: `A runner moves at ${v} meters per second. What is this speed in kilometers per hour?`,
        answer: ans,
        distractors: [round(v / 3.6, 2), v * 6, round(v * 60, 2), round((v * 1000) / 60, 2)],
        fmt: withUnit("km/h"),
        explanation: `1 m/s = 3600 s/hr ÷ 1000 m/km = 3.6 km/h. So ${v} m/s · 3.6 = ${ans} km/h.`,
      };
    }
    // easy: simple length/weight
    const km = rng.int(2, 12);
    const ans = km * 1000;
    return {
      question: `How many meters are in ${km} kilometers?`,
      answer: ans,
      distractors: [km * 100, km * 10, round(km / 1000, 3), km * 10000],
      fmt: withUnit("m"),
      explanation: `1 km = 1000 m, so ${km} km = ${ans} m.`,
    };
  },
};

// ============================================================ ALGEBRA

const linearWord = {
  key: "linear_word",
  topic: "Algebra",
  subtopic: "Word Problems & Systems",
  w: 7,
  tags: ["algebra", "systems", "word-problem"],
  gen(rng, diff) {
    if (diff === "hard") {
      // age problem: A = k·B now; in y yrs A+y = m(B+y)
      let B, A, k, m, y;
      for (let i = 0; i < 400; i++) {
        k = rng.int(3, 6);
        m = rng.int(2, k - 1);
        y = rng.int(2, 12);
        const Bv = (y * (m - 1)) / (k - m);
        if (Number.isInteger(Bv) && Bv >= 2 && Bv <= 40) {
          B = Bv;
          A = k * Bv;
          break;
        }
      }
      if (!B) return linearWord.gen(rng, "medium");
      return {
        question: `A father is currently ${k} times as old as his son. In ${y} years, he will be ${m} times as old as his son. How old is the son now?`,
        answer: B,
        distractors: [A, B + y, round(A / m, 2), A - B],
        fmt: withUnit("years"),
        explanation: `Let the son be B. Father = ${k}B. In ${y} years: ${k}B+${y} = ${m}(B+${y}) → ${k}B+${y} = ${m}B+${m * y} → ${k - m}B = ${y * (m - 1)} → B = ${B}. (Father is now ${A}.)`,
      };
    }
    if (diff === "medium") {
      // 2x2 system from two purchases
      const p = rng.int(2, 9); // price item 1
      const b = rng.int(2, 9); // price item 2
      const a1 = rng.int(1, 4);
      const c1 = rng.int(1, 4);
      const a2 = rng.int(1, 4);
      const c2 = rng.int(1, 4);
      if (a1 * c2 - a2 * c1 === 0) return linearWord.gen(rng, "medium");
      const t1 = a1 * p + c1 * b;
      const t2 = a2 * p + c2 * b;
      const askItem2 = rng.bool();
      const ans = askItem2 ? b : p;
      const nb = (q) => `${q} notebook${q === 1 ? "" : "s"}`;
      const pn = (q) => `${q} pen${q === 1 ? "" : "s"}`;
      return {
        question: `${nb(a1)} and ${pn(c1)} cost $${t1}. ${nb(a2)} and ${pn(c2)} cost $${t2}. What is the price of one ${askItem2 ? "pen" : "notebook"}?`,
        answer: ans,
        distractors: [askItem2 ? p : b, ans + 1, Math.max(1, ans - 1), round((t1 + t2) / (a1 + c1 + a2 + c2), 2)],
        fmt: money,
        explanation: `Let notebook = n, pen = p. ${a1}n+${c1}p=${t1} and ${a2}n+${c2}p=${t2}. Solving the system: notebook = $${p}, pen = $${b}. Answer = $${ans}.`,
      };
    }
    // easy: sum & difference
    const x = rng.int(8, 30);
    const y = rng.int(2, x - 2);
    const S = x + y;
    const D = x - y;
    return {
      question: `Two numbers have a sum of ${S} and a difference of ${D}. What is the larger number?`,
      answer: x,
      distractors: [y, round(S / 2, 2), round(D / 2, 2), S - 1],
      fmt: num,
      explanation: `larger = (sum + difference)/2 = (${S}+${D})/2 = ${x}; smaller = ${y}.`,
    };
  },
};

const exponents = {
  key: "exponents_radicals",
  topic: "Algebra",
  subtopic: "Exponents & Radicals",
  w: 6,
  tags: ["exponents", "radicals", "scientific-notation"],
  gen(rng, diff) {
    if (diff === "hard") {
      // fractional / negative exponents
      const cases = [
        ["27^{2/3}", 9, [18, 3, 729, 6]],
        ["16^{3/4}", 8, [12, 64, 2, 4]],
        ["8^{-2/3}", "1/4", ["4", "-4", "1/16", "-1/4"]],
        ["32^{2/5}", 4, [2, 64, 8, 16]],
        ["81^{3/4}", 27, [9, 243, 12, 3]],
        ["125^{2/3}", 25, [50, 5, 15625, 250]],
      ];
      const [expr, ans, dis] = rng.pick(cases);
      return {
        question: `Evaluate: ${expr.replace("^{", "^(").replace("}", ")")}`,
        answer: ans,
        distractors: dis,
        fmt: (v) => String(v),
        explanation: `Fractional exponent a^(m/n) = (ⁿ√a)^m. ${expr.replace("^{", "^(").replace("}", ")")} = ${ans}.`,
      };
    }
    if (diff === "medium") {
      // scientific notation multiply
      const a = rng.pick([2, 3, 4, 5, 1.5, 2.5]);
      const b = rng.pick([2, 3, 4, 1.2, 2]);
      const m = rng.int(3, 8);
      const n = rng.int(-3, 6);
      let mant = round(a * b, 4);
      let exp = m + n;
      while (mant >= 10) {
        mant = round(mant / 10, 4);
        exp += 1;
      }
      const fmtSci = (o) => `${num(o.mant)} × 10^${o.exp}`;
      return {
        question: `Compute and express in scientific notation: (${num(a)} × 10^${m})(${num(b)} × 10^${n})`,
        answer: { mant, exp },
        distractors: [
          { mant, exp: m * n },
          { mant, exp: m - n },
          { mant: round(a + b, 4), exp },
          { mant, exp: exp + 1 },
        ],
        fmt: fmtSci,
        explanation: `Multiply mantissas: ${num(a)}·${num(b)} = ${num(round(a * b, 4))}; add exponents: ${m}+(${n}) = ${m + n}. Normalize to ${num(mant)} × 10^${exp}.`,
      };
    }
    // easy: simplify powers of a small base
    const base = rng.pick([2, 3, 5]);
    const e1 = rng.int(2, 4);
    const e2 = rng.int(1, 3);
    const e3 = rng.int(1, 2);
    const k = e1 + e2 - e3;
    const ans = base ** k;
    return {
      question: `Simplify to a single value: (${base}^${e1} · ${base}^${e2}) / ${base}^${e3}`,
      answer: ans,
      distractors: [base ** (e1 + e2 + e3), base ** (e1 * e2 - e3), base ** (e1 + e2), base ** k * base],
      fmt: num,
      explanation: `Add exponents when multiplying, subtract when dividing: ${e1}+${e2}−${e3} = ${k}. So ${base}^${k} = ${ans}.`,
    };
  },
};

const quadApp = {
  key: "quadratic_app",
  topic: "Algebra",
  subtopic: "Quadratic Applications",
  w: 5,
  tags: ["quadratic", "factoring", "word-problem"],
  gen(rng, diff) {
    if (diff !== "easy") {
      // rectangle: length = width + k, area A
      const w = rng.int(3, 14);
      const k = rng.int(1, 8);
      const A = w * (w + k);
      return {
        question: `The length of a rectangle is ${k} more than its width. If the area is ${A}, what is the width?`,
        answer: w,
        distractors: [w + k, -(w + k), round(A / k, 2), round(Math.sqrt(A), 2)],
        fmt: num,
        explanation: `Let width = x. Then x(x+${k}) = ${A} → x² + ${k}x − ${A} = 0 → (x − ${w})(x + ${w + k}) = 0. Width must be positive: x = ${w}. (x = −${w + k} is rejected — the classic trap root.)`,
      };
    }
    // easy: two numbers with given sum and product
    const r1 = rng.int(2, 9);
    const r2 = rng.int(2, 9);
    const S = r1 + r2;
    const P = r1 * r2;
    const big = Math.max(r1, r2);
    return {
      question: `Two positive numbers have a sum of ${S} and a product of ${P}. What is the larger number?`,
      answer: big,
      distractors: [Math.min(r1, r2), round(S / 2, 2), S - big + 1, round(P / S, 2)],
      fmt: num,
      explanation: `They are roots of x² − ${S}x + ${P} = 0 = (x − ${r1})(x − ${r2}). The numbers are ${r1} and ${r2}; the larger is ${big}.`,
    };
  },
};

// ============================================================ PROB & STATS

const probability = {
  key: "probability",
  topic: "Probability & Statistics",
  subtopic: "Probability",
  w: 5,
  tags: ["probability", "without-replacement"],
  gen(rng, diff) {
    const r = rng.int(2, 6); // red
    const g = rng.int(2, 6); // green
    const n = r + g;
    if (diff === "hard") {
      // at least one red in two draws (no replacement)
      const pNone = (g * (g - 1)) / (n * (n - 1));
      const ansN = n * (n - 1) - g * (g - 1);
      const ansD = n * (n - 1);
      return {
        question: `A bag has ${r} red and ${g} green marbles. Two are drawn without replacement. What is the probability that at least one is red?`,
        answer: frac(ansN, ansD),
        distractors: [
          frac(g * (g - 1), n * (n - 1)),
          frac(r * (r - 1), n * (n - 1)),
          frac(r, n),
          frac(2 * r, n),
          frac(ansN + 1, ansD),
        ],
        fmt: (v) => String(v),
        explanation: `P(at least one red) = 1 − P(no red) = 1 − [${g}/${n} · ${g - 1}/${n - 1}] = 1 − ${frac(g * (g - 1), n * (n - 1))} = ${frac(ansN, ansD)}.`,
      };
    }
    if (diff === "medium") {
      // both red, without replacement
      return {
        question: `A bag has ${r} red and ${g} green marbles. If two marbles are drawn without replacement, what is the probability that both are red?`,
        answer: frac(r * (r - 1), n * (n - 1)),
        distractors: [
          frac(r * r, n * n),
          frac(r, n),
          frac(2 * r - 1, 2 * n - 1),
          frac(r * (r - 1), n * n),
          frac(r + r - 1, n + n - 1),
        ],
        fmt: (v) => String(v),
        explanation: `Without replacement: P = ${r}/${n} · ${r - 1}/${n - 1} = ${frac(r * (r - 1), n * (n - 1))}. Using ${r}/${n} twice (with replacement) gives ${frac(r * r, n * n)} — the trap.`,
      };
    }
    // easy: single draw
    return {
      question: `A bag has ${r} red and ${g} green marbles. If one marble is drawn at random, what is the probability it is red?`,
      answer: frac(r, n),
      distractors: [frac(g, n), frac(r, n + 1), frac(r, n - 1), frac(r - 1, n)],
      fmt: (v) => String(v),
      explanation: `P(red) = red/total = ${r}/${n} = ${frac(r, n)}.`,
    };
  },
};

const combinatorics = {
  key: "combinatorics",
  topic: "Probability & Statistics",
  subtopic: "Counting & Combinatorics",
  w: 5,
  tags: ["combinatorics", "permutations", "combinations"],
  gen(rng, diff) {
    const n = rng.int(5, 9);
    const k = rng.int(2, Math.min(4, n - 1));
    if (diff === "hard") {
      // committee with a required member: choose k from n, one specific must be on it
      const ans = nCr(n - 1, k - 1);
      return {
        question: `A committee of ${k} people is chosen from ${n} candidates. If one particular candidate must be included, how many different committees are possible?`,
        answer: ans,
        distractors: [nCr(n, k), nCr(n - 1, k), nPr(n - 1, k - 1), nCr(n, k - 1)],
        fmt: num,
        explanation: `Fix the required member, then choose the remaining ${k - 1} from the other ${n - 1}: C(${n - 1},${k - 1}) = ${ans}. (Ignoring the restriction gives C(${n},${k}) = ${nCr(n, k)}.)`,
      };
    }
    if (diff === "medium") {
      const arrange = rng.bool();
      if (arrange) {
        const ans = nPr(n, k);
        return {
          question: `In how many ways can ${k} people be arranged in a row chosen from a group of ${n} people (order matters)?`,
          answer: ans,
          distractors: [nCr(n, k), n ** k, fact(k), nPr(n, k) / k],
          fmt: num,
          explanation: `Order matters → permutations: P(${n},${k}) = ${n}!/(${n}−${k})! = ${ans}. Combinations C(${n},${k}) = ${nCr(n, k)} would undercount because it ignores order.`,
        };
      }
      const ans = nCr(n, k);
      return {
        question: `How many different committees of ${k} people can be formed from ${n} people (order does not matter)?`,
        answer: ans,
        distractors: [nPr(n, k), n ** k, nCr(n, k - 1), nCr(n + 1, k)],
        fmt: num,
        explanation: `Order doesn't matter → combinations: C(${n},${k}) = ${n}!/(${k}!·${n - k}!) = ${ans}. Permutations P(${n},${k}) = ${nPr(n, k)} overcounts by ${k}! orderings — the classic trap.`,
      };
    }
    // easy: simple combination
    const ans = nCr(n, 2);
    return {
      question: `How many distinct handshakes occur if ${n} people each shake hands with every other person exactly once?`,
      answer: ans,
      distractors: [n * (n - 1), n ** 2, n * 2, nCr(n, 3)],
      fmt: num,
      explanation: `Each handshake is a pair: C(${n},2) = ${n}·${n - 1}/2 = ${ans}. Counting ordered pairs (${n}·${n - 1}) double-counts each handshake.`,
    };
  },
};

const statistics = {
  key: "statistics",
  topic: "Probability & Statistics",
  subtopic: "Statistics",
  w: 5,
  tags: ["statistics", "mean", "median"],
  gen(rng, diff) {
    if (diff === "hard") {
      // find the missing value given the mean
      const count = rng.int(4, 6);
      const mean = rng.int(10, 30);
      const total = mean * count;
      const known = [];
      let sum = 0;
      for (let i = 0; i < count - 1; i++) {
        const v = rng.int(5, mean + 10);
        known.push(v);
        sum += v;
      }
      const missing = total - sum;
      if (missing < 1 || missing > 60) return statistics.gen(rng, "medium");
      return {
        question: `The average of ${count} numbers is ${mean}. ${count - 1} of them are ${known.join(", ")}. What is the remaining number?`,
        answer: missing,
        distractors: [round(total / (count - 1), 2), round(sum / (count - 1), 2), mean, round(missing / 2, 2)],
        fmt: num,
        explanation: `Total of all ${count} numbers = ${mean}·${count} = ${total}. Known sum = ${sum}. Missing = ${total} − ${sum} = ${missing}.`,
      };
    }
    if (diff === "medium") {
      // weighted mean
      const w1 = rng.pick([60, 70, 40, 30]);
      const w2 = 100 - w1;
      const s1 = rng.int(60, 95);
      const s2 = rng.int(60, 95);
      const ans = round((s1 * w1 + s2 * w2) / 100, 2);
      return {
        question: `In a course, the midterm counts for ${w1}% of the grade and the final for ${w2}%. A student scores ${s1} on the midterm and ${s2} on the final. What is the course grade?`,
        answer: ans,
        distractors: [round((s1 + s2) / 2, 2), round((s1 * w2 + s2 * w1) / 100, 2), Math.max(s1, s2), round(s1 * 0.5 + s2 * 0.5, 2) + 1],
        fmt: num,
        explanation: `Weighted mean = ${s1}·${w1}% + ${s2}·${w2}% = ${ans}. The plain average (${round((s1 + s2) / 2, 2)}) ignores the weights.`,
      };
    }
    // easy: median of an odd set
    const set = rng.sample([3, 5, 7, 8, 11, 12, 15, 17, 20, 22], 5).sort((a, b) => a - b);
    const median = set[2];
    const mean = round(set.reduce((a, b) => a + b, 0) / 5, 2);
    return {
      question: `Find the median of the data set: ${rng.shuffle(set).join(", ")}.`,
      answer: median,
      distractors: [mean, set[0], set[4], round((set[1] + set[3]) / 2, 2)],
      fmt: num,
      explanation: `Order the values: ${set.join(", ")}. The median is the middle (3rd) value = ${median}. (The mean is ${mean} — a common mix-up.)`,
    };
  },
};

// ============================================================ GEOMETRY

const areaComposite = {
  key: "area_composite",
  topic: "Geometry",
  subtopic: "Area & Perimeter",
  w: 6,
  tags: ["geometry", "area", "composite"],
  gen(rng, diff) {
    if (diff === "easy") {
      const v = rng.pick(["tri", "trap", "rect"]);
      if (v === "trap") {
        const b1 = rng.int(4, 12);
        const b2 = rng.int(b1 + 2, b1 + 14);
        const h = rng.int(3, 12);
        const ans = round(((b1 + b2) / 2) * h, 2);
        return {
          question: `A trapezoid has parallel sides of length ${b1} and ${b2} and a height of ${h}. What is its area?`,
          answer: ans,
          distractors: [round((b1 + b2) * h, 2), round(b1 * b2, 2), round((b1 + b2) / 2, 2), round(b1 * h, 2)],
          fmt: num,
          explanation: `Area = ½(b₁+b₂)·h = ½(${b1}+${b2})·${h} = ${ans}. Forgetting the ½ gives ${round((b1 + b2) * h, 2)}.`,
        };
      }
      if (v === "rect") {
        const l = rng.int(5, 20);
        const w = rng.int(3, 16);
        const ask = rng.bool();
        return {
          question: `A rectangle measures ${l} by ${w}. What is its ${ask ? "perimeter" : "area"}?`,
          answer: ask ? 2 * (l + w) : l * w,
          distractors: ask ? [l * w, l + w, 4 * (l + w), 2 * l + w] : [2 * (l + w), l + w, round(l * w * 2, 2), Math.abs(l - w)],
          fmt: num,
          explanation: ask
            ? `Perimeter = 2(l+w) = 2(${l}+${w}) = ${2 * (l + w)}. (Area would be ${l * w}.)`
            : `Area = l·w = ${l}·${w} = ${l * w}. (Perimeter would be ${2 * (l + w)}.)`,
        };
      }
      const b = rng.int(4, 20);
      const h = rng.int(3, 18);
      const ans = round((b * h) / 2, 2);
      return {
        question: `A triangle has a base of ${b} and a height of ${h}. What is its area?`,
        answer: ans,
        distractors: [b * h, round(b + h, 2), round((b + h) / 2, 2), round(b * h * 2, 2)],
        fmt: num,
        explanation: `Area = ½·base·height = ½·${b}·${h} = ${ans}. Forgetting the ½ gives ${b * h}.`,
      };
    }
    // medium / hard: composite & circle regions
    const v = rng.pick(["incircle", "annulus", "lshape", "quarter"]);
    if (v === "annulus") {
      const r = rng.int(2, 7);
      const R = rng.int(r + 1, r + 8);
      return {
        question: `A circular ring (annulus) has an outer radius of ${R} and an inner radius of ${r}. What is its area? (Leave your answer in terms of π.)`,
        answer: piTerm(R * R - r * r),
        distractors: [piTerm((R - r) ** 2), piTerm(R * R), piTerm(R * R + r * r), piTerm(2 * (R - r))],
        fmt: (v2) => String(v2),
        explanation: `Area = πR² − πr² = π(${R}² − ${r}²) = ${piTerm(R * R - r * r)}. Subtracting the radii first, π(R−r)² = ${piTerm((R - r) ** 2)}, is the trap.`,
      };
    }
    if (v === "lshape") {
      const L = rng.int(8, 18);
      const W = rng.int(6, 14);
      const a = rng.int(2, L - 4);
      const b = rng.int(2, W - 3);
      const ans = L * W - a * b;
      return {
        question: `An L-shaped figure is formed by removing a ${a}-by-${b} rectangular corner from a ${L}-by-${W} rectangle. What is the area of the L-shape?`,
        answer: ans,
        distractors: [L * W, L * W - 2 * a * b, (L - a) * (W - b), L * W + a * b],
        fmt: num,
        explanation: `Area = (full rectangle) − (removed corner) = ${L}·${W} − ${a}·${b} = ${L * W} − ${a * b} = ${ans}.`,
      };
    }
    if (v === "quarter") {
      const r = rng.pick([2, 4, 6, 8, 10]);
      return {
        question: `What is the area of a quarter circle (a 90° sector) with radius ${r}? (Leave your answer in terms of π.)`,
        answer: piTerm((r * r) / 4),
        distractors: [piTerm(r * r), piTerm((r * r) / 2), piTerm(r / 4), piTerm((r * r) / 8)],
        fmt: (v2) => String(v2),
        explanation: `A quarter circle is ¼ of πr²: ¼·π·${r}² = ${piTerm((r * r) / 4)}.`,
      };
    }
    // incircle (square minus inscribed circle)
    const s = rng.pick([4, 6, 8, 10, 12, 14]);
    const sq = s * s;
    const circ = (s * s) / 4;
    return {
      question: `A circle is inscribed in a square with side length ${s}. What is the area inside the square but outside the circle? (Leave your answer in terms of π.)`,
      answer: minusPi(sq, circ),
      distractors: [minusPi(sq, s * s), piTerm(circ), minusPi(sq, circ / 4), num(sq)],
      fmt: (v2) => String(v2),
      explanation: `Square = ${s}² = ${sq}. Inscribed circle has radius ${s}/2, area = ${piTerm(circ)}. Shaded = ${minusPi(sq, circ)}. Using radius = ${s} (the diameter) gives ${piTerm(s * s)} — the trap.`,
    };
  },
};

const volumeSolid = {
  key: "volume_solid",
  topic: "Geometry",
  subtopic: "Volume & Solids",
  w: 6,
  tags: ["geometry", "volume", "scaling"],
  gen(rng, diff) {
    if (diff === "easy") {
      // rectangular prism volume (numeric)
      const l = rng.int(3, 12);
      const w = rng.int(2, 10);
      const h = rng.int(2, 9);
      return {
        question: `A rectangular box measures ${l} by ${w} by ${h}. What is its volume?`,
        answer: l * w * h,
        distractors: [2 * (l * w + l * h + w * h), l + w + h, l * w, round(l * w * h * 2, 2)],
        fmt: num,
        explanation: `Volume = l·w·h = ${l}·${w}·${h} = ${l * w * h}. (2(lw+lh+wh) = ${2 * (l * w + l * h + w * h)} is the surface area — a trap.)`,
      };
    }
    if (diff === "hard") {
      const useScale = rng.bool(0.6);
      if (useScale) {
        const k = rng.int(2, 4);
        const shape = rng.pick(["sphere", "cube", "cylinder"]);
        return {
          question: `If every linear dimension of a ${shape} is multiplied by ${k}, by what factor does its volume increase?`,
          answer: k ** 3,
          distractors: [k, k ** 2, 3 * k, k ** 3 + k],
          fmt: (v) => `${num(v)}×`,
          explanation: `Volume scales with the cube of the linear scale factor: ${k}³ = ${k ** 3}. (Surface area scales by ${k}² = ${k ** 2}; length by ${k} — both traps.)`,
        };
      }
      // sphere volume in terms of π (r chosen so 4r³/3 is an integer)
      const r = rng.pick([3, 6]);
      const coef = (4 * r ** 3) / 3;
      return {
        question: `A sphere has radius ${r}. What is its volume? (Leave your answer in terms of π.)`,
        answer: piTerm(coef),
        distractors: [piTerm(4 * r ** 3), piTerm(r ** 3), piTerm(4 * r * r), piTerm((4 * r * r) / 3)],
        fmt: (v) => String(v),
        explanation: `V = (4/3)πr³ = (4/3)π·${r}³ = ${piTerm(coef)}. Forgetting the 1/3 gives ${piTerm(4 * r ** 3)}; using r² instead of r³ is another trap.`,
      };
    }
    // medium: cylinder or cone in terms of π
    if (rng.bool()) {
      const r = rng.int(2, 6);
      const h = rng.pick([3, 6, 9]); // keeps r²h/3 an integer for the cone
      const coef = (r * r * h) / 3;
      return {
        question: `A cone has radius ${r} and height ${h}. What is its volume? (Leave your answer in terms of π.)`,
        answer: piTerm(coef),
        distractors: [piTerm(r * r * h), piTerm(4 * coef), piTerm(2 * r * h), piTerm((r * r * h) / 2)],
        fmt: (v) => String(v),
        explanation: `V = (1/3)πr²h = (1/3)π·${r}²·${h} = ${piTerm(coef)}. Forgetting the 1/3 gives the cylinder volume ${piTerm(r * r * h)} — the classic trap.`,
      };
    }
    const r = rng.int(2, 6);
    const h = rng.int(3, 10);
    const coef = r * r * h;
    return {
      question: `A cylinder has radius ${r} and height ${h}. What is its volume? (Leave your answer in terms of π.)`,
      answer: piTerm(coef),
      distractors: [piTerm(4 * coef), piTerm(2 * r * h), piTerm(r * r * h * 2), piTerm((r * r * h) / 3)],
      fmt: (v) => String(v),
      explanation: `V = πr²h = π·${r}²·${h} = ${piTerm(coef)}. Using the diameter ${2 * r} as the radius gives ${piTerm(4 * coef)}; 2πrh = ${piTerm(2 * r * h)} is the lateral surface area, not the volume.`,
    };
  },
};

const coordinate = {
  key: "coordinate",
  topic: "Geometry",
  subtopic: "Coordinate Geometry",
  w: 5,
  tags: ["geometry", "coordinate", "distance"],
  gen(rng, diff) {
    if (diff !== "easy") {
      // distance using a Pythagorean triple
      const [a, b, c] = rng.pick(TRIPLES);
      const x1 = rng.int(-4, 4);
      const y1 = rng.int(-4, 4);
      const sx = rng.bool() ? 1 : -1;
      const sy = rng.bool() ? 1 : -1;
      const x2 = x1 + sx * a;
      const y2 = y1 + sy * b;
      return {
        question: `What is the distance between the points (${x1}, ${y1}) and (${x2}, ${y2})?`,
        answer: c,
        distractors: [a + b, a * a + b * b, round((a + b) / 2, 2), round(Math.sqrt(a + b), 2)],
        fmt: num,
        explanation: `d = √[(Δx)² + (Δy)²] = √[(${a})² + (${b})²] = √${a * a + b * b} = ${c}. Forgetting the square root leaves ${a * a + b * b}; adding the legs gives ${a + b}.`,
      };
    }
    // easy: midpoint (ask the x or y coordinate)
    const x1 = rng.int(-8, 8);
    const x2 = rng.int(-8, 8);
    const y1 = rng.int(-8, 8);
    const y2 = rng.int(-8, 8);
    const mx = round((x1 + x2) / 2, 2);
    const my = round((y1 + y2) / 2, 2);
    return {
      question: `What is the midpoint of the segment joining (${x1}, ${y1}) and (${x2}, ${y2})?`,
      answer: `(${num(mx)}, ${num(my)})`,
      distractors: [
        `(${num(round((x2 - x1) / 2, 2))}, ${num(round((y2 - y1) / 2, 2))})`,
        `(${num(x1 + x2)}, ${num(y1 + y2)})`,
        `(${num(my)}, ${num(mx)})`,
        `(${num(round(x1 / 2, 2))}, ${num(round(y1 / 2, 2))})`,
      ],
      fmt: (v) => String(v),
      explanation: `Midpoint = ((x₁+x₂)/2, (y₁+y₂)/2) = ((${x1}+${x2})/2, (${y1}+${y2})/2) = (${num(mx)}, ${num(my)}).`,
    };
  },
};

// ============================================================ TRIGONOMETRY

const trig = {
  key: "right_triangle_trig",
  topic: "Trigonometry",
  subtopic: "Right-Triangle Trigonometry",
  w: 9,
  tags: ["trig", "SOHCAHTOA", "special-angles"],
  gen(rng, diff) {
    if (diff === "hard") {
      const v = rng.pick(["elevation", "area_sine"]);
      if (v === "area_sine") {
        // area = ½ab sinC with C = 30° (sin30 = ½) -> ¼ab ; choose ab divisible by 4
        let a, b;
        for (let i = 0; i < 50; i++) {
          a = rng.int(4, 16);
          b = rng.int(4, 16);
          if ((a * b) % 4 === 0) break;
        }
        const ans = (a * b) / 4;
        return {
          question: `A triangle has two sides of length ${a} and ${b} with a ${30}° angle between them. What is its area?`,
          answer: ans,
          distractors: [(a * b) / 2, a * b, round((a * b * Math.sqrt(3)) / 4, 2), a + b],
          fmt: num,
          explanation: `Area = ½·a·b·sin(C) = ½·${a}·${b}·sin30° = ½·${a}·${b}·½ = ${ans}. Using sin30° = 1 (forgetting it is ½) gives ${(a * b) / 2}.`,
        };
      }
      // angle of elevation with 30-60-90 → k√3 string answer
      const d = rng.pick([2, 4, 6, 8, 10, 12]);
      const ang = rng.pick([30, 60]);
      const ansStr = ang === 60 ? `${d}√3` : `${num(round(d / 3, 2))}√3`;
      const wrong = ang === 60 ? `${num(round(d / 3, 2))}√3` : `${d}√3`;
      return {
        question: `From a point ${d} meters from the base of a tower, the angle of elevation to the top is ${ang}°. What is the height of the tower?`,
        answer: ansStr,
        distractors: [wrong, `${d}√2`, num(d), `${2 * d}√3`, num(round(d * 2, 2))],
        fmt: (val) => String(val),
        explanation: `tan(${ang}°) = height/${d}. ${ang === 60 ? `tan60° = √3, so height = ${d}√3` : `tan30° = 1/√3, so height = ${d}/√3 = ${ansStr}`}. Mixing up tan30° and tan60° is the trap.`,
      };
    }
    if (diff === "medium") {
      const v = rng.pick(["short_leg", "hyp_from_legs", "ratio"]);
      if (v === "hyp_from_legs") {
        const [a, b, c] = rng.pick(TRIPLES);
        return {
          question: `A right triangle has legs of length ${a} and ${b}. What is the length of the hypotenuse?`,
          answer: c,
          distractors: [a + b, a * a + b * b, round((a + b) / 2, 2), Math.max(a, b)],
          fmt: num,
          explanation: `Hypotenuse = √(a² + b²) = √(${a * a} + ${b * b}) = √${a * a + b * b} = ${c}. Adding the legs (${a + b}) or forgetting the square root (${a * a + b * b}) are the traps.`,
        };
      }
      if (v === "ratio") {
        const [a, b, c] = rng.pick(TRIPLES); // opp, adj, hyp for the angle opposite side a
        return {
          question: `In a right triangle, the side opposite angle θ is ${a}, the adjacent side is ${b}, and the hypotenuse is ${c}. What is sin θ?`,
          answer: frac(a, c),
          distractors: [frac(b, c), frac(a, b), frac(c, a), frac(b, a)],
          fmt: (val) => String(val),
          explanation: `sin θ = opposite/hypotenuse = ${a}/${c} = ${frac(a, c)}. cos θ = ${b}/${c} (adjacent/hyp) and tan θ = ${a}/${b} are the common mix-ups.`,
        };
      }
      // 30-60-90: hypotenuse given (even) → short leg = hyp/2
      const hyp = rng.pick([4, 6, 8, 10, 12, 14]);
      const shortLeg = hyp / 2;
      return {
        question: `In a 30-60-90 right triangle, the hypotenuse is ${hyp}. What is the length of the side opposite the 30° angle?`,
        answer: shortLeg,
        distractors: [hyp, round(hyp * 0.866, 2), round((hyp * Math.sqrt(3)) / 2, 2), hyp * 2],
        fmt: num,
        explanation: `In a 30-60-90 triangle the sides are in ratio 1 : √3 : 2 (short : long : hypotenuse). The side opposite 30° is half the hypotenuse = ${hyp}/2 = ${shortLeg}.`,
      };
    }
    // easy: 45-45-90, one leg given → other leg (equal)
    const leg = rng.int(3, 14);
    return {
      question: `In a 45-45-90 right triangle, one leg has length ${leg}. What is the length of the other leg?`,
      answer: leg,
      distractors: [round(leg * Math.sqrt(2), 2), round(leg / 2, 2), leg * 2, round(leg / Math.sqrt(2), 2)],
      fmt: num,
      explanation: `A 45-45-90 triangle is isosceles, so the two legs are equal. The other leg = ${leg}. (The hypotenuse would be ${leg}√2 ≈ ${round(leg * Math.sqrt(2), 2)}.)`,
    };
  },
};

export const ARCHETYPES = [
  workRate,
  distanceRate,
  mixture,
  ratioProp,
  percentApp,
  interest,
  unitConv,
  linearWord,
  exponents,
  quadApp,
  probability,
  combinatorics,
  statistics,
  areaComposite,
  volumeSolid,
  coordinate,
  trig,
];
