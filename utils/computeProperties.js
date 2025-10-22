const {
  charFrequencyCounter,
  countWords,
  isPalindrome,
  countUniqueCharacters,
  getCharacterLength,
  sha256Hash,
} = require("./helper");

function computeProperties(value) {
  return {
    length: getCharacterLength(value),
    is_palindrome: isPalindrome(value),
    unquie_characters: countUniqueCharacters(value),
    word_count: countWords(value),
    sha256_hash: sha256Hash(value),
    character_frequency_map: charFrequencyCounter(value),
  };
}

module.exports = computeProperties;
