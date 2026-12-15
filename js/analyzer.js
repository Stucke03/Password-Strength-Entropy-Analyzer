import {
  TOP_BREACHED_PASSWORDS,
  DICTIONARY_RANKS,
  L33T_MAP,
  QWERTY_COORDS
} from "./wordlists.js";

const BRUTEFORCE_CARDINALITY = 10;
const MIN_GUESSES_BEFORE_GROWING_SEQUENCE = 10000;
const MIN_SUBMATCH_GUESSES_SINGLE_CHAR = 10;
const MIN_SUBMATCH_GUESSES_MULTI_CHAR = 50;

// Helper: nCk
function nCk(n, k) {
  if (k > n || k < 0) return 0;
  if (k === 0 || k === n) return 1;
  let res = 1;
  for (let i = 1; i <= Math.min(k, n - k); i++) {
    res = (res * (n - i + 1)) / i;
  }
  return Math.round(res);
}

// Estimate capitalization variations multiplier (zxcvbn-style)
function uppercaseVariations(word) {
  if (/^[a-z]+$/.test(word) || /^[^a-zA-Z]+$/.test(word)) return 1;
  // All caps or first letter capitalized
  if (/^[A-Z][a-z]+$/.test(word) || /^[A-Z]+$/.test(word) || /^[a-z]+[A-Z]$/.test(word)) {
    return 2;
  }
  let upper = 0;
  let lower = 0;
  for (const ch of word) {
    if (ch >= "A" && ch <= "Z") upper++;
    else if (ch >= "a" && ch <= "z") lower++;
  }
  let variations = 0;
  for (let i = 1; i <= Math.min(upper, lower); i++) {
    variations += nCk(upper + lower, i);
  }
  return Math.max(2, variations);
}

// Generate l33t substitution candidates for a substring
function relevantL33tSubtable(str) {
  const present = new Set(str.toLowerCase());
  const subtable = {};
  for (const [sub, originals] of Object.entries(L33T_MAP)) {
    if (present.has(sub)) {
      subtable[sub] = originals;
    }
  }
  return subtable;
}

function enumerateL33tSubs(subtable) {
  const keys = Object.keys(subtable);
  if (keys.length === 0) return [];
  let subs = [{}];
  for (const k of keys) {
    const nextSubs = [];
    for (const orig of subtable[k]) {
      for (const existing of subs) {
        nextSubs.push({ ...existing, [k]: orig });
      }
    }
    subs = nextSubs;
    if (subs.length > 64) break;
  }
  return subs;
}

function translateL33t(str, sub) {
  let out = "";
  for (const ch of str) {
    const low = ch.toLowerCase();
    out += sub[low] ? sub[low] : low;
  }
  return out;
}

function l33tVariations(token, sub) {
  if (!sub || Object.keys(sub).length === 0) return 1;
  let variations = 1;
  const lower = token.toLowerCase();
  for (const [subbed, orig] of Object.entries(sub)) {
    let subCount = 0;
    let unsubCount = 0;
    for (const ch of lower) {
      if (ch === subbed) subCount++;
      else if (ch === orig) unsubCount++;
    }
    if (subCount > 0 && unsubCount > 0) {
      let poss = 0;
      for (let i = 1; i <= Math.min(subCount, unsubCount); i++) {
        poss += nCk(subCount + unsubCount, i);
      }
      variations *= poss;
    } else if (subCount > 0) {
      variations *= 2;
    }
  }
  return Math.max(2, variations);
}

// 1. Dictionary & Breached Pattern Matcher
function matchDictionary(password) {
  const matches = [];
  const len = password.length;
  const lower = password.toLowerCase();

  // Exact breached check on full password
  if (TOP_BREACHED_PASSWORDS.has(lower)) {
    matches.push({
      pattern: "breached",
      i: 0,
      j: len - 1,
      token: password,
      matchedWord: lower,
      rank: 1,
      reversed: false,
      l33t: false,
      guesses: Math.max(10, 2 * uppercaseVariations(password)),
      detail: `Exact match in top breached password corpus`
    });
  }

  for (let i = 0; i < len; i++) {
    for (let j = i + 2; j < len; j++) {
      const slice = password.slice(i, j + 1);
      const sliceLower = slice.toLowerCase();

      // Direct dictionary match
      if (DICTIONARY_RANKS.has(sliceLower)) {
        const rank = DICTIONARY_RANKS.get(sliceLower);
        const upperVar = uppercaseVariations(slice);
        matches.push({
          pattern: "dictionary",
          i,
          j,
          token: slice,
          matchedWord: sliceLower,
          rank,
          reversed: false,
          l33t: false,
          guesses: Math.max(rank * upperVar, 10),
          detail: `Common word "${sliceLower}" (rank #${rank})`
        });
      }

      // Reversed dictionary match
      const rev = sliceLower.split("").reverse().join("");
      if (rev !== sliceLower && DICTIONARY_RANKS.has(rev)) {
        const rank = DICTIONARY_RANKS.get(rev);
        const upperVar = uppercaseVariations(slice);
        matches.push({
          pattern: "dictionary",
          i,
          j,
          token: slice,
          matchedWord: rev,
          rank,
          reversed: true,
          l33t: false,
          guesses: Math.max(rank * upperVar * 2, 20),
          detail: `Reversed common word "${rev}" (rank #${rank})`
        });
      }

      // L33t dictionary match
      const subtable = relevantL33tSubtable(slice);
      if (Object.keys(subtable).length > 0) {
        const subs = enumerateL33tSubs(subtable);
        for (const sub of subs) {
          const decoded = translateL33t(slice, sub);
          if (decoded !== sliceLower && DICTIONARY_RANKS.has(decoded)) {
            const rank = DICTIONARY_RANKS.get(decoded);
            const upperVar = uppercaseVariations(slice);
            const l33tVar = l33tVariations(slice, sub);
            matches.push({
              pattern: "l33t",
              i,
              j,
              token: slice,
              matchedWord: decoded,
              rank,
              reversed: false,
              l33t: true,
              sub,
              guesses: Math.max(rank * upperVar * l33tVar, 20),
              detail: `L33t substitution of "${decoded}"`
            });
          }
        }
      }
    }
  }

  return matches;
}

// 2. Keyboard Spatial Walk Matcher
function isAdjacent(a, b) {
  const ca = QWERTY_COORDS.get(a);
  const cb = QWERTY_COORDS.get(b);
  if (!ca || !cb) return false;
  const dr = Math.abs(ca.r - cb.r);
  const dc = Math.abs(ca.c - cb.c);
  // Same key isn't a spatial walk (handled by repeat), adjacent keys on QWERTY
  if (dr === 0 && dc === 0) return false;
  return dr <= 1 && dc <= 1;
}

function matchSpatial(password) {
  const matches = [];
  const len = password.length;
  let i = 0;

  while (i < len - 1) {
    let j = i + 1;
    let turns = 0;
    let shiftedCount = QWERTY_COORDS.get(password[i])?.shifted ? 1 : 0;
    let lastDir = null;

    while (j < len && isAdjacent(password[j - 1], password[j])) {
      const prev = QWERTY_COORDS.get(password[j - 1]);
      const curr = QWERTY_COORDS.get(password[j]);
      const dir = `${curr.r - prev.r},${curr.c - prev.c}`;
      if (lastDir !== null && dir !== lastDir) {
        turns++;
      }
      lastDir = dir;
      if (curr.shifted) shiftedCount++;
      j++;
    }

    const walkLen = j - i;
    if (walkLen >= 3) {
      // Estimate spatial guesses based on starting keys (~94), average degree (~4.6), and turns
      const startingPositions = 94;
      const avgDegree = 4.6;
      let guesses = 0;
      for (let l = 2; l <= walkLen; l++) {
        const possibleTurns = Math.min(turns, l - 1);
        for (let t = 1; t <= Math.max(1, possibleTurns); t++) {
          guesses += nCk(l - 1, t - 1) * startingPositions * Math.pow(avgDegree, t);
        }
      }
      if (shiftedCount > 0 && shiftedCount < walkLen) {
        guesses *= Math.pow(2, Math.min(shiftedCount, walkLen - shiftedCount));
      }
      matches.push({
        pattern: "spatial",
        i,
        j: j - 1,
        token: password.slice(i, j),
        turns,
        shiftedCount,
        guesses: Math.max(Math.round(guesses), 100),
        detail: `QWERTY keyboard walk (${walkLen} keys, ${turns} turn${turns === 1 ? "" : "s"})`
      });
      i = j;
    } else {
      i++;
    }
  }

  return matches;
}

// 3. Sequential Character Matcher (e.g., abcd, 12345, zyxw, 9876)
function matchSequence(password) {
  const matches = [];
  const len = password.length;
  if (len < 3) return matches;

  let i = 0;
  while (i < len - 2) {
    const d1 = password.charCodeAt(i + 1) - password.charCodeAt(i);
    const d2 = password.charCodeAt(i + 2) - password.charCodeAt(i + 1);
    if (d1 === d2 && Math.abs(d1) >= 1 && Math.abs(d1) <= 2) {
      let j = i + 2;
      while (j + 1 < len && password.charCodeAt(j + 1) - password.charCodeAt(j) === d1) {
        j++;
      }
      const seq = password.slice(i, j + 1);
      // Verify all chars are same class (digits or letters)
      const allDigits = /^\d+$/.test(seq);
      const allLower = /^[a-z]+$/.test(seq);
      const allUpper = /^[A-Z]+$/.test(seq);
      if (allDigits || allLower || allUpper) {
        const seqLen = seq.length;
        const firstChar = seq[0];
        let baseGuesses = 26;
        if (firstChar === "a" || firstChar === "A" || firstChar === "0" || firstChar === "1" || firstChar === "9") {
          baseGuesses = 4;
        } else if (allDigits) {
          baseGuesses = 10;
        }
        const ascending = d1 > 0;
        if (!ascending) baseGuesses *= 2;
        matches.push({
          pattern: "sequence",
          i,
          j,
          token: seq,
          ascending,
          delta: d1,
          guesses: Math.max(baseGuesses * seqLen, 12),
          detail: `${ascending ? "Ascending" : "Descending"} sequence (${seqLen} chars)`
        });
        i = j + 1;
        continue;
      }
    }
    i++;
  }

  return matches;
}

// 4. Repeat Matcher (e.g., aaaa, abcabc, 121212)
function matchRepeat(password) {
  const matches = [];
  const len = password.length;
  let lastIndex = 0;

  while (lastIndex < len) {
    const greedy = /(.+?)\1+/g;
    greedy.lastIndex = lastIndex;
    const match = greedy.exec(password);
    if (!match) break;

    const full = match[0];
    const base = match[1];
    const i = match.index;
    const j = i + full.length - 1;
    const repeatCount = full.length / base.length;

    if (full.length >= 3 && (base.length === 1 || repeatCount >= 2)) {
      const baseGuesses = base.length === 1
        ? 10
        : Math.min(
            Math.pow(Math.max(4, estimateCardinality(base)), base.length),
            Math.pow(6, base.length)
          );
      matches.push({
        pattern: "repeat",
        i,
        j,
        token: full,
        baseToken: base,
        repeatCount,
        guesses: Math.max(Math.round(baseGuesses * repeatCount), 10),
        detail: `"${base}" repeated ${repeatCount} times`
      });
    }
    lastIndex = j + 1;
  }

  return matches;
}

// 5. Date & Year Matcher
function matchDate(password) {
  const matches = [];
  // 4-digit years 1920-2035
  const yearRegex = /(19[2-9]\d|20[0-3]\d)/g;
  let m;
  while ((m = yearRegex.exec(password)) !== null) {
    matches.push({
      pattern: "date",
      i: m.index,
      j: m.index + 3,
      token: m[0],
      guesses: 115,
      detail: `Calendar year (${m[0]})`
    });
  }

  // Separated dates: YYYY-MM-DD, MM/DD/YYYY, DD.MM.YY, etc.
  const sepDateRegex = /(\d{1,4})([\/\-.])(\d{1,2})\2(\d{2,4})/g;
  while ((m = sepDateRegex.exec(password)) !== null) {
    matches.push({
      pattern: "date",
      i: m.index,
      j: m.index + m[0].length - 1,
      token: m[0],
      guesses: 365 * 100 * 4,
      detail: `Date pattern (${m[0]})`
    });
  }

  // Compact 8-digit dates: YYYYMMDD or MMDDYYYY
  const compactDateRegex = /(19\d{2}|20[0-3]\d)(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])|(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(19\d{2}|20[0-3]\d)/g;
  while ((m = compactDateRegex.exec(password)) !== null) {
    matches.push({
      pattern: "date",
      i: m.index,
      j: m.index + m[0].length - 1,
      token: m[0],
      guesses: 365 * 100,
      detail: `Compact date (${m[0]})`
    });
  }

  return matches;
}

function estimateCardinality(str) {
  let hasLower = false;
  let hasUpper = false;
  let hasDigit = false;
  let hasSymbol = false;
  for (const ch of str) {
    if (ch >= "a" && ch <= "z") hasLower = true;
    else if (ch >= "A" && ch <= "Z") hasUpper = true;
    else if (ch >= "0" && ch <= "9") hasDigit = true;
    else hasSymbol = true;
  }
  let pool = 0;
  if (hasLower) pool += 26;
  if (hasUpper) pool += 26;
  if (hasDigit) pool += 10;
  if (hasSymbol) pool += 33;
  return Math.max(pool, BRUTEFORCE_CARDINALITY);
}

function makeBruteforceMatch(password, i, j) {
  const token = password.slice(i, j + 1);
  const len = token.length;
  let guesses = Math.pow(BRUTEFORCE_CARDINALITY, len);
  const minGuesses = len === 1 ? MIN_SUBMATCH_GUESSES_SINGLE_CHAR : MIN_SUBMATCH_GUESSES_MULTI_CHAR;
  guesses = Math.max(guesses, minGuesses);
  return {
    pattern: "bruteforce",
    i,
    j,
    token,
    guesses: Math.round(guesses),
    detail: `Unpatterned segment (${len} char${len === 1 ? "" : "s"})`
  };
}

function factorial(n) {
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

// Dynamic Programming: find lowest-guess-cost non-overlapping segmentation
function mostGuessableMatchSequence(password, matches) {
  const n = password.length;
  if (n === 0) {
    return { guesses: 1, sequence: [] };
  }

  const matchesByEnd = Array.from({ length: n }, () => []);
  for (const m of matches) {
    matchesByEnd[m.j].push(m);
  }

  const optimal = Array.from({ length: n }, () => ({
    guesses: Infinity,
    sequence: []
  }));

  for (let k = 0; k < n; k++) {
    // Try all pattern matches ending at k
    for (const m of matchesByEnd[k]) {
      const prevGuesses = m.i > 0 ? optimal[m.i - 1].guesses : 1;
      const prevSeq = m.i > 0 ? optimal[m.i - 1].sequence : [];
      const candidateGuesses = prevGuesses * m.guesses;
      if (candidateGuesses < optimal[k].guesses) {
        optimal[k] = {
          guesses: candidateGuesses,
          sequence: [...prevSeq, m]
        };
      }
    }

    // Try bruteforce segments ending at k
    for (let i = 0; i <= k; i++) {
      const bf = makeBruteforceMatch(password, i, k);
      const prevGuesses = i > 0 ? optimal[i - 1].guesses : 1;
      const prevSeq = i > 0 ? optimal[i - 1].sequence : [];
      const candidateGuesses = prevGuesses * bf.guesses;
      if (candidateGuesses < optimal[k].guesses) {
        optimal[k] = {
          guesses: candidateGuesses,
          sequence: [...prevSeq, bf]
        };
      }
    }
  }

  const best = optimal[n - 1];
  const numTokens = best.sequence.length;
  // Combine token permutation factor (zxcvbn-style)
  const finalGuesses = Math.max(
    best.guesses * factorial(Math.min(numTokens, 6)) + Math.pow(MIN_GUESSES_BEFORE_GROWING_SEQUENCE, 0),
    password.length
  );

  return {
    guesses: finalGuesses,
    sequence: best.sequence
  };
}

// Format seconds into human-readable duration
export function formatCrackTime(seconds) {
  if (!Number.isFinite(seconds) || seconds > 1e15) {
    return "Centuries (10M+ yrs)";
  }
  if (seconds < 0.001) return "Instant (<1 ms)";
  if (seconds < 1) return `${Math.max(1, Math.round(seconds * 1000))} ms`;
  if (seconds < 60) {
    const s = Math.round(seconds);
    return `${s} second${s === 1 ? "" : "s"}`;
  }
  const minutes = seconds / 60;
  if (minutes < 60) {
    const m = Math.round(minutes);
    return `${m} minute${m === 1 ? "" : "s"}`;
  }
  const hours = minutes / 60;
  if (hours < 24) {
    const h = Math.round(hours);
    return `${h} hour${h === 1 ? "" : "s"}`;
  }
  const days = hours / 24;
  if (days < 30) {
    const d = Math.round(days);
    return `${d} day${d === 1 ? "" : "s"}`;
  }
  const months = days / 30.4375;
  if (months < 12) {
    const mo = Math.round(months);
    return `${mo} month${mo === 1 ? "" : "s"}`;
  }
  const years = days / 365.25;
  if (years < 1000) {
    const y = Math.round(years);
    return `${y.toLocaleString()} year${y === 1 ? "" : "s"}`;
  }
  if (years < 1e6) {
    const ky = Math.round(years / 1000);
    return `${ky.toLocaleString()}k years`;
  }
  if (years < 1e9) {
    const my = Math.round(years / 1e6);
    return `${my.toLocaleString()}M years`;
  }
  return "Centuries (1B+ yrs)";
}

function getScoreFromGuesses(guesses) {
  if (guesses < 1e3) return 0;
  if (guesses < 1e6) return 1;
  if (guesses < 1e8) return 2;
  if (guesses < 1e10) return 3;
  return 4;
}

const SCORE_LABELS = ["Critical", "Weak", "Fair", "Strong", "Very Strong"];

// zxcvbn-style feedback generator
function generateFeedback(score, sequence, password) {
  if (!password) {
    return {
      warning: "",
      suggestions: [
        "Type or paste a password above—or try a preset—to inspect its real-time entropy, pattern anatomy, and crack-time estimates."
      ]
    };
  }

  if (score >= 3) {
    const suggestions = [];
    if (password.length < 14) {
      suggestions.push("Adding another unrelated word or a few characters pushes this even further out of reach.");
    } else {
      suggestions.push("Strong length and unpredictability. Store it in a password manager rather than reusing it.");
    }
    return { warning: "", suggestions };
  }

  let warning = "";
  const suggestions = [];
  const hasBreached = sequence.some((t) => t.pattern === "breached");
  const hasDict = sequence.some((t) => t.pattern === "dictionary");
  const hasL33t = sequence.some((t) => t.pattern === "l33t");
  const hasSpatial = sequence.some((t) => t.pattern === "spatial");
  const hasSequence = sequence.some((t) => t.pattern === "sequence");
  const hasRepeat = sequence.some((t) => t.pattern === "repeat");
  const hasDate = sequence.some((t) => t.pattern === "date");

  if (hasBreached) {
    warning = "This is a top breached password and is guessed almost instantly.";
  } else if (hasDict && sequence.length === 1) {
    const token = sequence[0];
    if (token.rank <= 30) {
      warning = "This is a very common password.";
    } else {
      warning = "A single common word by itself is easy to guess.";
    }
  } else if (hasSpatial && sequence.length === 1) {
    warning = "Straight rows of keys on a keyboard are easy to guess.";
  } else if (hasSequence && sequence.length === 1) {
    warning = "Sequences like 'abc' or '1234' are easy to guess.";
  } else if (hasRepeat && sequence.length === 1) {
    warning = "Repeated characters or patterns like 'aaa' or '1212' are easy to guess.";
  } else if (hasDate && sequence.length === 1) {
    warning = "Dates and years are among the first patterns attackers try.";
  } else if (hasL33t) {
    warning = "Predictable substitutions like '@' for 'a' or '0' for 'o' don't add much security.";
  } else if (password.length < 10) {
    warning = "Short passwords are vulnerable to modern GPU cracking rigs.";
  } else {
    warning = "Predictable structure reduces the effective entropy of this password.";
  }

  if (hasDict || hasL33t || hasBreached) {
    suggestions.push("Use 4 or more unrelated words (a passphrase) instead of a single common word.");
  }
  if (/^[A-Z][a-z]+/.test(password)) {
    suggestions.push("Capitalizing only the first letter doesn't meaningfully slow down cracking.");
  }
  if (hasL33t) {
    suggestions.push("Avoid simple l33t-speak substitutions; cracking tools test them automatically.");
  }
  if (hasSpatial) {
    suggestions.push("Avoid keyboard walks like 'qwerty' or '1qaz2wsx'; use shorter random jumps or unrelated words.");
  }
  if (hasSequence) {
    suggestions.push("Avoid sequential letters or numbers like '1234' or 'abcd'.");
  }
  if (hasRepeat) {
    suggestions.push("Avoid repeated characters or repeated chunks.");
  }
  if (hasDate) {
    suggestions.push("Avoid years and calendar dates, especially personal ones.");
  }
  if (suggestions.length === 0) {
    suggestions.push("Increase length to 12+ characters with unpredictable words or random characters.");
  }

  return { warning, suggestions };
}

function computeCharStats(password) {
  let lower = 0;
  let upper = 0;
  let digits = 0;
  let symbols = 0;
  const freq = new Map();

  for (const ch of password) {
    freq.set(ch, (freq.get(ch) || 0) + 1);
    if (ch >= "a" && ch <= "z") lower++;
    else if (ch >= "A" && ch <= "Z") upper++;
    else if (ch >= "0" && ch <= "9") digits++;
    else symbols++;
  }

  let pool = 0;
  if (lower > 0) pool += 26;
  if (upper > 0) pool += 26;
  if (digits > 0) pool += 10;
  if (symbols > 0) pool += 33;

  // Shannon entropy (bits per char * length)
  let shannonPerChar = 0;
  if (password.length > 0) {
    for (const count of freq.values()) {
      const p = count / password.length;
      shannonPerChar -= p * Math.log2(p);
    }
  }

  return {
    length: password.length,
    lower,
    upper,
    digits,
    symbols,
    uniqueChars: freq.size,
    charsetPool: pool,
    naiveEntropyBits: password.length > 0 && pool > 0 ? password.length * Math.log2(pool) : 0,
    shannonEntropyBits: shannonPerChar * password.length
  };
}

export function analyzePassword(password) {
  if (!password) {
    return {
      password: "",
      guesses: 0,
      guessesLog10: 0,
      effectiveEntropyBits: 0,
      naiveEntropyBits: 0,
      shannonEntropyBits: 0,
      score: 0,
      scoreLabel: "Empty",
      sequence: [],
      breachedMatch: false,
      crackTimes: [],
      feedback: generateFeedback(0, [], ""),
      charStats: computeCharStats("")
    };
  }

  const allMatches = [
    ...matchDictionary(password),
    ...matchSpatial(password),
    ...matchSequence(password),
    ...matchRepeat(password),
    ...matchDate(password)
  ];

  const { guesses, sequence } = mostGuessableMatchSequence(password, allMatches);
  const guessesLog10 = Math.log10(Math.max(1, guesses));
  const effectiveEntropyBits = Math.log2(Math.max(1, guesses));
  const score = getScoreFromGuesses(guesses);
  const charStats = computeCharStats(password);

  const scenarios = [
    {
      id: "online_throttled",
      label: "Online (Throttled)",
      rateLabel: "100 / hour",
      guessesPerSec: 100 / 3600,
      description: "Rate-limited web login"
    },
    {
      id: "online_unthrottled",
      label: "Online (Unthrottled)",
      rateLabel: "10 / sec",
      guessesPerSec: 10,
      description: "No brute-force protection"
    },
    {
      id: "offline_slow",
      label: "Offline (bcrypt / Argon2)",
      rateLabel: "10K / sec",
      guessesPerSec: 1e4,
      description: "Salted slow KDF hash leak"
    },
    {
      id: "offline_fast",
      label: "Offline (Fast GPU Rig)",
      rateLabel: "10B / sec",
      guessesPerSec: 1e10,
      description: "Unsalted SHA-256 / MD5 leak"
    },
    {
      id: "massive_cluster",
      label: "Massive GPU Cluster",
      rateLabel: "1T / sec",
      guessesPerSec: 1e12,
      description: "Nation-state / cloud cluster"
    }
  ];

  const crackTimes = scenarios.map((s) => {
    const seconds = guesses / s.guessesPerSec;
    return {
      ...s,
      seconds,
      display: formatCrackTime(seconds)
    };
  });

  const breachedMatch =
    TOP_BREACHED_PASSWORDS.has(password.toLowerCase()) ||
    sequence.some((t) => t.pattern === "breached");

  return {
    password,
    guesses,
    guessesLog10,
    effectiveEntropyBits,
    naiveEntropyBits: charStats.naiveEntropyBits,
    shannonEntropyBits: charStats.shannonEntropyBits,
    score,
    scoreLabel: SCORE_LABELS[score],
    sequence,
    breachedMatch,
    crackTimes,
    feedback: generateFeedback(score, sequence, password),
    charStats
  };
}
