const e = require("express");
const StringAnalyzerServiceRepository = require("../data/repository");

class StringService {
  static async save(Stringdata) {
    try {
      const exist = await this.get(Stringdata._id);

      if (exist.found) {
        return {
          status: "failure",
          error: "String already exists in the system",
        };
      }

      const result = await StringAnalyzerServiceRepository.StoreOne(Stringdata);

      if (result.status !== "success") {
        return { status: "failure", error: "Failed to save string data" };
      }

      return result;
    } catch (error) {
      console.error("Error saving string data:", error);
      throw error;
    }
  }

  static async get(id) {
    try {
      const data = await StringAnalyzerServiceRepository.findStringData(id);
      if (!data) {
        return { status: false, error: "String does not exist in the system" };
      }

      return { status: true, message: "String data found", data };
    } catch (error) {
      console.error("Error retrieving string data:", error);
      throw error;
    }
  }

  static async getAll(filter) {
    console.log("Filter in Service:", filter);
    try {
      const data = await StringAnalyzerServiceRepository.getAllStringData(
        filter
      );
      console.log(data);
      if (!data) {
        return { found: false, message: "No string data found" };
      }

      return { found: true, message: "String data found", data };
    } catch (error) {
      console.log("Error retrieving all string data", error);
      throw error;
    }
  }

  static async remove(id) {
    try {
      const exist = await this.get(id);

      if (!exist.status) {
        return exist;
      }

      const data = await StringAnalyzerServiceRepository.remoteStringData(
        exist.data._id
      );

      return data;
    } catch (error) {
      console.error("Error deleting string data", error);
      throw error;
    }
  }
}

module.exports = StringService;
