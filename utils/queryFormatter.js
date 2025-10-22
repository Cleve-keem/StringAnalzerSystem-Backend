function formatQuery(query) {
  const {
    is_palindrome,
    min_length,
    max_length,
    word_count,
    contains_character,
  } = query;

  const filter = {};

  if (is_palindrome !== undefined)
    filter["properties.is_palindrome"] = is_palindrome === "true";

  if (min_length || max_length) {
    filter["properties.length"] = {};
    if (min_length) filter["properties.length"].$gte = Number(min_length);
    if (max_length) filter["properties.length"].$lte = Number(max_length);
  }

  if (word_count) filter["properties.word_count"] = Number(word_count);

  if (contains_character)
    filter["value"] = { $regex: contains_character, $options: "i" };

  return filter;
}

module.exports = formatQuery;
