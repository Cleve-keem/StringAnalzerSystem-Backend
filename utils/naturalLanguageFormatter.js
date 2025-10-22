function naturalLanguageFormatter(query) {
  console.log(query);
  const naturalLanguage = query.toLowerCase();

  const parsed_filters = {};

  const filters = {};

  if (/single word/.test(naturalLanguage)) {
    filters["properties.word_count"] = 1;
    parsed_filters["word_count"] = 1;
  }
  if (/palindromic/.test(naturalLanguage)) {
    filters["properties.is_palindrome"] = true;
    parsed_filters["is_palindrome"] = true;
  }

  const longer = naturalLanguage.match(/longer than (\d+)/);
  if (longer) {
    filters["properties.length"] = {
      $gte: Number(longer[1]) + 1,
    };
    parsed_filters["min_length"] = Number(longer[1]) + 1;
  }

  const letter = naturalLanguage.match(/containing (?:the letter)?([a-z])/);
  if (letter) {
    filters.value = { $regex: letter[1], $options: "i" };
    parsed_filters["contains_character"] = { $regex: letter[1], $options: "i" };
  }

  if (/first vowel/.test(naturalLanguage)) {
    filters.value = { $regex: "a", $options: "i" };
    parsed_filters["contains_character"] = "a";
  }

  return { filters, parsed_filters };
}

module.exports = naturalLanguageFormatter;
