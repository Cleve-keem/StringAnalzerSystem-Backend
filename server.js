const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const routes = require("./routes/stringRoutes");
const StringAnalyzerServiceRepository = require("./data/repository");

dotenv.config();
const PORT = process.env.PORT || 5000;

const server = express();
server.use(cors());
server.use(express.json());

// GET ENDPOINT
server.get("/", (req, res) => {
  res.send("String Analyzer Service is up and running!");
});

server.use("/strings", routes);

(async () => {
  try {
    await StringAnalyzerServiceRepository.initializeRepository();
    server.listen(PORT, () => {
      console.log(`🚀 Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("DB connection failed:", err);
  }
})();
