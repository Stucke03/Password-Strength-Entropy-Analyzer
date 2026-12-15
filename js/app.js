import { analyzePassword } from "./analyzer.js";
import { checkHibpKAnonymity, generatePassphrase, generateRandomPassword } from "./hibp.js";

const passwordInput = document.getElementById("password-input");
const toggleVisBtn = document.getElementById("toggle-visibility-btn");
const copyBtn = document.getElementById("copy-password-btn");
const clearBtn = document.getElementById("clear-password-btn");
const genPassphraseBtn = document.getElementById("gen-passphrase-btn");
const genRandomBtn = document.getElementById("gen-random-btn");
const themeToggleBtn = document.getElementById("theme-toggle");

const meterSegs = Array.from(document.querySelectorAll(".meter-seg"));
const scoreBadge = document.getElementById("score-badge");
const scoreNumeric = document.getElementById("score-numeric");
const guessesDisplay = document.getElementById("guesses-display");
const lengthDisplay = document.getElementById("length-display");

const breachedIndicator = document.getElementById("breached-indicator");
const tokenStrip = document.getElementById("token-strip");
const tokenTableWrap = document.getElementById("token-table-wrap");

const charsetPoolBadge = document.getElementById("charset-pool-badge");
const effectiveEntropyVal = document.getElementById("effective-entropy-val");
const effectiveEntropyBar = document.getElementById("effective-entropy-bar");
const naiveEntropyVal = document.getElementById("naive-entropy-val");
const naiveEntropyBar = document.getElementById("naive-entropy-bar");

const clsLower = document.querySelector("#cls-lower strong");
const clsUpper = document.querySelector("#cls-upper strong");
const clsDigits = document.querySelector("#cls-digits strong");
const clsSymbols = document.querySelector("#cls-symbols strong");
const clsUnique = document.querySelector("#cls-unique strong");

const crackTimesList = document.getElementById("crack-times-list");
const feedbackWarning = document.getElementById("feedback-warning");
const feedbackSuggestions = document.getElementById("feedback-suggestions");

const hibpBtn = document.getElementById("hibp-check-btn");
const hibpResult = document.getElementById("hibp-result");

const SCORE_COLORS = [
  "var(--score-0)",
  "var(--score-1)",
  "var(--score-2)",
  "var(--score-3)",
  "var(--score-4)"
];

// Theme initialization
function initTheme() {
  const saved = localStorage.getItem("entropylab-theme");
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = saved || (prefersDark ? "dark" : "light");
  applyTheme(theme);
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeToggleBtn.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
  localStorage.setItem("entropylab-theme", theme);
}

themeToggleBtn.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
});

function formatGuesses(guesses) {
  if (guesses === 0) return "0 guesses";
  if (guesses < 1e3) return `${guesses.toLocaleString()} guesses`;
  if (guesses < 1e6) return `${(guesses / 1e3).toFixed(1)}K guesses`;
  if (guesses < 1e9) return `${(guesses / 1e6).toFixed(1)}M guesses`;
  if (guesses < 1e12) return `${(guesses / 1e9).toFixed(1)}B guesses`;
  const exp = Math.floor(Math.log10(guesses));
  const mant = (guesses / Math.pow(10, exp)).toFixed(1);
  return `~${mant} × 10^${exp} guesses`;
}

function getCrackTimeClass(seconds) {
  if (seconds < 60) return "crack-instant";
  if (seconds < 86400) return "crack-weak";
  if (seconds < 86400 * 365) return "crack-fair";
  if (seconds < 86400 * 365 * 100) return "crack-strong";
  return "crack-safe";
}

function renderAnalysis(password) {
  const res = analyzePassword(password);
  const hasValue = password.length > 0;

  copyBtn.disabled = !hasValue;
  clearBtn.disabled = !hasValue;
  hibpBtn.disabled = !hasValue;

  // Reset HIBP result when password changes
  hibpResult.hidden = true;
  hibpResult.textContent = "";
  hibpResult.className = "hibp-result";

  // Meter segments
  meterSegs.forEach((seg, idx) => {
    if (!hasValue) {
      seg.style.backgroundColor = "";
      seg.style.borderColor = "";
    } else if (idx <= res.score) {
      seg.style.backgroundColor = SCORE_COLORS[res.score];
      seg.style.borderColor = SCORE_COLORS[res.score];
    } else {
      seg.style.backgroundColor = "";
      seg.style.borderColor = "";
    }
  });

  scoreBadge.textContent = res.scoreLabel;
  scoreBadge.className = `score-badge ${hasValue ? `score-${res.score}` : "score-empty"}`;
  scoreNumeric.textContent = `${res.score} / 4`;
  guessesDisplay.textContent = formatGuesses(res.guesses);
  lengthDisplay.textContent = `${res.charStats.length} char${res.charStats.length === 1 ? "" : "s"}`;

  breachedIndicator.hidden = !res.breachedMatch;

  // Render Token Anatomy
  tokenStrip.innerHTML = "";
  tokenTableWrap.innerHTML = "";
  if (!hasValue) {
    const hint = document.createElement("span");
    hint.className = "empty-hint";
    hint.textContent = "Enter a password to inspect its structural tokens.";
    tokenStrip.appendChild(hint);
  } else {
    for (const tok of res.sequence) {
      const chip = document.createElement("span");
      chip.className = `token-chip pat-${tok.pattern}`;
      chip.title = tok.detail;

      const textSpan = document.createElement("span");
      textSpan.textContent = tok.token;

      const typeSpan = document.createElement("span");
      typeSpan.className = "tok-type";
      typeSpan.textContent = tok.pattern;

      chip.append(textSpan, typeSpan);
      tokenStrip.appendChild(chip);

      const row = document.createElement("div");
      row.className = "token-row";

      const left = document.createElement("div");
      left.className = "token-row-left";

      const title = document.createElement("span");
      title.className = "token-row-title";
      title.textContent = `${tok.token} (${tok.pattern})`;

      const detail = document.createElement("span");
      detail.className = "token-row-detail";
      detail.textContent = tok.detail;

      left.append(title, detail);

      const cost = document.createElement("span");
      cost.className = "token-row-cost";
      cost.textContent = `${formatGuesses(tok.guesses).replace(" guesses", "")} cost`;

      row.append(left, cost);
      tokenTableWrap.appendChild(row);
    }
  }

  // Entropy Comparison
  const maxBits = 128;
  charsetPoolBadge.textContent = `Pool: ${res.charStats.charsetPool}`;
  effectiveEntropyVal.textContent = `${res.effectiveEntropyBits.toFixed(1)} bits`;
  naiveEntropyVal.textContent = `${res.naiveEntropyBits.toFixed(1)} bits`;

  const effPct = Math.min(100, (res.effectiveEntropyBits / maxBits) * 100);
  const naivePct = Math.min(100, (res.naiveEntropyBits / maxBits) * 100);
  effectiveEntropyBar.style.width = `${effPct.toFixed(1)}%`;
  effectiveEntropyBar.style.backgroundColor = hasValue ? SCORE_COLORS[res.score] : "var(--score-4)";
  naiveEntropyBar.style.width = `${naivePct.toFixed(1)}%`;

  clsLower.textContent = res.charStats.lower;
  clsUpper.textContent = res.charStats.upper;
  clsDigits.textContent = res.charStats.digits;
  clsSymbols.textContent = res.charStats.symbols;
  clsUnique.textContent = res.charStats.uniqueChars;

  // Crack Times
  crackTimesList.innerHTML = "";
  if (!hasValue) {
    const ph = document.createElement("div");
    ph.className = "crack-row placeholder";
    ph.textContent = "Enter a password to calculate crack times across online and offline attack scenarios.";
    crackTimesList.appendChild(ph);
  } else {
    for (const ct of res.crackTimes) {
      const row = document.createElement("div");
      row.className = "crack-row";

      const left = document.createElement("div");
      left.className = "crack-scenario";

      const name = document.createElement("span");
      name.className = "crack-scenario-name";
      name.textContent = ct.label;

      const rate = document.createElement("span");
      rate.className = "crack-scenario-rate";
      rate.textContent = `${ct.rateLabel} · ${ct.description}`;

      left.append(name, rate);

      const val = document.createElement("span");
      val.className = `crack-time-val ${getCrackTimeClass(ct.seconds)}`;
      val.textContent = ct.display;

      row.append(left, val);
      crackTimesList.appendChild(row);
    }
  }

  // Feedback
  if (res.feedback.warning) {
    feedbackWarning.hidden = false;
    feedbackWarning.textContent = res.feedback.warning;
  } else {
    feedbackWarning.hidden = true;
    feedbackWarning.textContent = "";
  }

  feedbackSuggestions.innerHTML = "";
  for (const s of res.feedback.suggestions) {
    const li = document.createElement("li");
    li.textContent = s;
    feedbackSuggestions.appendChild(li);
  }
}

// Event listeners
passwordInput.addEventListener("input", () => {
  renderAnalysis(passwordInput.value);
});

toggleVisBtn.addEventListener("click", () => {
  const isPassword = passwordInput.type === "password";
  passwordInput.type = isPassword ? "text" : "password";
  toggleVisBtn.textContent = isPassword ? "Hide" : "Show";
  toggleVisBtn.setAttribute("aria-label", isPassword ? "Hide password" : "Show password");
  toggleVisBtn.setAttribute("aria-pressed", isPassword ? "true" : "false");
});

copyBtn.addEventListener("click", async () => {
  if (!passwordInput.value) return;
  try {
    await navigator.clipboard.writeText(passwordInput.value);
    copyBtn.textContent = "Copied";
    setTimeout(() => {
      copyBtn.textContent = "Copy";
    }, 1400);
  } catch {
    copyBtn.textContent = "Failed";
  }
});

clearBtn.addEventListener("click", () => {
  passwordInput.value = "";
  renderAnalysis("");
  passwordInput.focus();
});

genPassphraseBtn.addEventListener("click", () => {
  passwordInput.type = "text";
  toggleVisBtn.textContent = "Hide";
  toggleVisBtn.setAttribute("aria-pressed", "true");
  passwordInput.value = generatePassphrase(4);
  renderAnalysis(passwordInput.value);
});

genRandomBtn.addEventListener("click", () => {
  passwordInput.type = "text";
  toggleVisBtn.textContent = "Hide";
  toggleVisBtn.setAttribute("aria-pressed", "true");
  passwordInput.value = generateRandomPassword(16);
  renderAnalysis(passwordInput.value);
});

document.querySelectorAll(".preset-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const preset = btn.getAttribute("data-preset") || "";
    passwordInput.type = "text";
    toggleVisBtn.textContent = "Hide";
    toggleVisBtn.setAttribute("aria-pressed", "true");
    passwordInput.value = preset;
    renderAnalysis(preset);
  });
});

hibpBtn.addEventListener("click", async () => {
  const pwd = passwordInput.value;
  if (!pwd) return;
  hibpBtn.disabled = true;
  hibpBtn.textContent = "Checking...";
  hibpResult.hidden = false;
  hibpResult.className = "hibp-result";
  hibpResult.textContent = "Hashing locally and querying HIBP k-Anonymity range...";

  try {
    const res = await checkHibpKAnonymity(pwd);
    if (res.status === "breached") {
      hibpResult.className = "hibp-result is-breached";
      hibpResult.textContent = `Found in Have I Been Pwned corpus (${res.count.toLocaleString()} times, prefix ${res.prefix}). Do not use this password.`;
    } else {
      hibpResult.className = "hibp-result is-clean";
      hibpResult.textContent = `Not found in Have I Been Pwned corpus (SHA-1 prefix ${res.prefix}).`;
    }
  } catch (err) {
    hibpResult.className = "hibp-result";
    hibpResult.textContent = `Could not reach HIBP API (${err.message}). Local pattern analysis remains active.`;
  } finally {
    hibpBtn.disabled = !passwordInput.value;
    hibpBtn.textContent = "Check HIBP";
  }
});

initTheme();
renderAnalysis("");
