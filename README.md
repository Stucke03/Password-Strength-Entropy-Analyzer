# Password Strength & Entropy Analyzer

Real-time crack-time estimator, breached-pattern checker, and zxcvbn-style feedback running 100% locally in the browser.

**Live Demo:** https://stucke03.github.io/Password-Strength-Entropy-Analyzer/

## Features

- **Pattern-Aware Token Anatomy**: Segments passwords into optimal lowest-cost tokens using dynamic programming—detecting breached passwords, dictionary words (including reversed & l33t-speak substitutions), QWERTY keyboard spatial walks, ascending/descending sequences, repeated chunks, and calendar dates.
- **Realistic vs. Naive Entropy**: Contrasts naive charset-pool entropy ($L \cdot \log_2 N$) against pattern-aware effective entropy ($\log_2 \text{guesses}$) so users see why predictable substitutions like `P@ssw0rd1!` collapse under real-world cracking.
- **5-Scenario Crack-Time Estimator**: Estimates time-to-crack across Online (Throttled), Online (Unthrottled), Offline (bcrypt/Argon2), Offline (Fast GPU Rig), and Massive GPU Cluster threat models.
- **zxcvbn-Style Feedback & Generators**: Actionable warnings and suggestions plus Web Crypto-backed passphrase and random password generators.
- **Opt-In HIBP k-Anonymity Check**: Privacy-preserving Have I Been Pwned check using Web Crypto SHA-1 (only the first 5 hash characters are sent when requested).

## Local Development & Tests

Run unit tests (Node.js 22+):

```bash
node --test tests/analyzer.test.mjs
```

Serve locally:

```bash
python3 -m http.server 4173
```
