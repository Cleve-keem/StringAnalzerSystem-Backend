const crypto = require("crypto");

function sha256Hash(id) {
  return crypto.createHash("sha256").update(id).digest("hex");
}

function getCharacterLength(value) {
  return value.length;
}

function countWords(value) {
  return value.trim().split(/\s+/).length;
}

function charFrequencyCounter(value) {
  const map = {};
  for (const char of value) {
    if (char === " ") continue;
    map[char] = (map[char] || 0) + 1;
  }
  return map;
}

function countUniqueCharacters(value) {
  const uniqueSet = new Set(value.replace(/\s+/g, "").split(""));
  return uniqueSet.size;
}

function isPalindrome(value) {
  const cleaned = value.toLowerCase().replace(/\s+/g, "");
  const reversed = cleaned.split("").reverse().join("");
  return cleaned === reversed;
}

module.exports = {
  charFrequencyCounter,
  countWords,
  isPalindrome,
  countUniqueCharacters,
  getCharacterLength,
  sha256Hash,
};