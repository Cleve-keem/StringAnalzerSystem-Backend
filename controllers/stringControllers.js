const computeProperties = require("../utils/computeProperties");
const StringService = require("../services/stringService");
const { sha256Hash } = require("../utils/helper");
const formatQuery = require("../utils/queryFormatter");
const naturalLanguageFormatter = require("../utils/naturalLanguageFormatter");

class stringControllers {
  static async createStringController(req, res) {
    const { value } = req.body;

    if (!value) {
      return res
        .status(400)
        .json({ error: 'invalid request body or missing "value" field' });
    }

    if (typeof value !== "string") {
      return res
        .status(422)
        .json({ error: 'invalid data type for "value" (must be string) ' });
    }

    const properties = computeProperties(value);

    const data = {
      _id: properties.sha256_hash,
      value,
      properties,
      created_at: new Date().toISOString(),
    };

    try {
      const response = await StringService.save(data);

      if (response.status !== "success") {
        return res.status(500).json({ error: response.error });
      }

      console.log(response);

      return res.status(201).json(response.data);
    } catch (error) {
      console.error("Error in createStringController:", error);
    }
  }

  static async getStringDataController(req, res) {
    const { string_value } = req.params;
    const stringId = sha256Hash(string_value);

    try {
      const result = await StringService.get(stringId);

      if (!result.status) {
        return res.status(404).json({ error: result.error });
      }

      return res.status(200).json(result.data);
    } catch (error) {
      console.error("Error in getStringDataController:", error);
      throw error;
    }
  }

  static async getAllStringWithFilterController(req, res) {
    const ALLOWED_FILTERS = [
      "is_palindrome",
      "min_length",
      "max_length",
      "word_count",
      "contains_character",
    ];

    const filterKeys = Object.keys(req.query);
    const invalidKeys = filterKeys.filter(
      (key) => !ALLOWED_FILTERS.includes(key)
    );

    if (invalidKeys.length > 0) {
      return res.status(400).json({
        error: "Invalid query parameter values or types",
      });
    }

    const filter = formatQuery(req.query);
    try {
      const result = await StringService.getAll(filter);

      if (!result.found) {
        return null;
      }

      res.status(200).json({
        data: result.data,
        count: result.data.length,
        filters_applied: req.query,
      });
    } catch (error) {
      console.error("❌ Error in getAllStringWithFilterController:", error);
      throw error;
    }
  }

  static async getStringWithNaturalLanguageFilteringController(req, res) {
    const { query } = req.query;

    if (!query) return res.status(400).json({ error: "query param required" });
    const { filters, parsed_filters } = naturalLanguageFormatter(query);
    console.log(filters);

    if (Object.keys(filters).length === 0)
      return res
        .status(400)
        .json({ error: "Unable to parse natural language query" });

    const response = await StringService.getAll(filters);
    if (!response.found) return null;

    return res.status(200).json({
      data: response.data,
      count: response.data.length,
      interpreted_query: {
        original: query,
        parsed_filters,
      },
    });
  }

  static async deleteStringController(req, res) {
    const { string_value } = req.params;
    const id = sha256Hash(string_value);

    try {
      const response = await StringService.remove(id);
      if (!response.status) {
        return res.status(404).json({ error: response.error });
      }
      return res.status(204).json({});
    } catch (error) {
      console.error("Error in deleteStringController", error);
      throw error;
    }
  }
}

module.exports = stringControllers;
