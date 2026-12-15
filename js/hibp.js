import { COMMON_WORDS } from "./wordlists.js";

// Privacy-preserving k-Anonymity check against Have I Been Pwned (HIBP) Pwned Passwords API.
// Only the first 5 characters of the SHA-1 hash leave the browser.
export async function checkHibpKAnonymity(password) {
  if (!password) {
    return { status: "empty", count: 0 };
  }
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-1", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();

  const prefix = hashHex.slice(0, 5);
  const suffix = hashHex.slice(5);

  const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
    headers: { "Add-Padding": "true" }
  });
  if (!response.ok) {
    throw new Error(`HIBP API returned ${response.status}`);
  }

  const text = await response.text();
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    const [lineSuffix, countStr] = line.split(":");
    if (lineSuffix === suffix) {
      const count = parseInt(countStr, 10) || 0;
      if (count > 0) {
        return { status: "breached", count, prefix };
      }
    }
  }
  return { status: "clean", count: 0, prefix };
}

// Cryptographically secure random passphrase generator
export function generatePassphrase(wordCount = 4) {
  const words = [];
  const arr = new Uint32Array(wordCount);
  crypto.getRandomValues(arr);
  for (let i = 0; i < wordCount; i++) {
    const idx = arr[i] % COMMON_WORDS.length;
    words.push(COMMON_WORDS[idx]);
  }
  return words.join("-");
}

// Cryptographically secure random high-entropy password generator
export function generateRandomPassword(length = 16) {
  const charset = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%^&*-_+=";
  const arr = new Uint32Array(length);
  crypto.getRandomValues(arr);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += charset[arr[i] % charset.length];
  }
  return out;
}
