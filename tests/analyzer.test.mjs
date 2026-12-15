import test from "node:test";
import assert from "node:assert/strict";
import { analyzePassword, formatCrackTime } from "../js/analyzer.js";

test("empty password returns score 0 and zero guesses", () => {
  const res = analyzePassword("");
  assert.equal(res.score, 0);
  assert.equal(res.guesses, 0);
  assert.equal(res.sequence.length, 0);
});

test("top breached passwords are flagged with low score", () => {
  const res = analyzePassword("password");
  assert.equal(res.breachedMatch, true);
  assert.equal(res.score, 0);
  assert.ok(res.feedback.warning.length > 0);
});

test("l33t substitutions collapse naive entropy to realistic entropy", () => {
  const res = analyzePassword("P@ssw0rd1!");
  assert.ok(res.effectiveEntropyBits < res.naiveEntropyBits);
  assert.ok(res.score <= 2, `Expected score <= 2, got ${res.score}`);
  assert.ok(
    res.sequence.some((t) => t.pattern === "l33t" || t.pattern === "breached"),
    "Expected l33t or breached token"
  );
});

test("keyboard spatial walks are detected", () => {
  const res = analyzePassword("qwerty12345");
  assert.ok(res.sequence.some((t) => t.pattern === "spatial" || t.pattern === "breached"));
  assert.ok(res.sequence.some((t) => t.pattern === "sequence"));
  assert.ok(res.score <= 1);
});

test("repeated chunks and sequences are detected", () => {
  const rep = analyzePassword("abcabcabc");
  assert.ok(rep.sequence.some((t) => t.pattern === "repeat"));
  assert.ok(rep.score <= 1);

  const seq = analyzePassword("98765432");
  assert.ok(seq.sequence.some((t) => t.pattern === "sequence"));
  assert.ok(seq.score <= 1);
});

test("date and year patterns are detected", () => {
  const res = analyzePassword("dragon1998");
  assert.ok(res.sequence.some((t) => t.pattern === "dictionary"));
  assert.ok(res.sequence.some((t) => t.pattern === "date"));
});

test("strong passphrase and random password achieve high scores", () => {
  const pass = analyzePassword("correct-horse-battery-staple");
  assert.ok(pass.score >= 3, `Expected score >= 3, got ${pass.score}`);
  assert.equal(pass.crackTimes.length, 5);

  const rand = analyzePassword("7k!mP9#vQ2$xL8@n");
  assert.equal(rand.score, 4);
  assert.ok(rand.effectiveEntropyBits > 45);
});

test("formatCrackTime formats durations across scales", () => {
  assert.equal(formatCrackTime(0.0001), "Instant (<1 ms)");
  assert.equal(formatCrackTime(5), "5 seconds");
  assert.equal(formatCrackTime(120), "2 minutes");
  assert.equal(formatCrackTime(7200), "2 hours");
  assert.ok(formatCrackTime(1e16).includes("Centuries"));
});
