const { connectDatabase } = require("../config/db.config");

class StringAnalyzerServiceRepository {
  static collection;

  static async initializeRepository() {
    const database = await connectDatabase();
    this.collection = database.collection("StringAnalyzerServiceDB");
    console.log("📦 Repository initialized with MongoDB collection: data");
  }

  static async StoreOne(Stringdata) {
    try {
      await this.collection.insertOne(Stringdata);
      return {
        status: "success",
        message: "String data inserted successfully",
        data: Stringdata,
      };
    } catch (error) {
      console.error("Error inserting string data:", error);
      throw error;
    }
  }

  static async findStringData(id) {
    try {
      return await this.collection.findOne({ _id: id });
    } catch (error) {
      console.log("Error find string data", error);
      throw error;
    }
  }

  static async getAllStringData(filter) {
    try {
      return await this.collection.find(filter).toArray();
    } catch (error) {
      console.error("Error getting all the string data");
      throw error;
    }
  }

  static async remoteStringData(id) {
    try {
      const data = await this.collection.deleteOne({ _id: id });
      return { status: "success", message: "String data deleted" };
    } catch (error) {
      console.error("Error deleting string data");
      throw error;
    }
  }
}

module.exports = StringAnalyzerServiceRepository;
