const routes = require("express").Router();
const stringControllers = require("../controllers/stringControllers");

routes.post("/", stringControllers.createStringController);
routes.get("/", stringControllers.getAllStringWithFilterController);
routes.get(
  "/filter-by-natural-language",
  stringControllers.getStringWithNaturalLanguageFilteringController
);
routes.get("/:string_value", stringControllers.getStringDataController);
routes.delete("/:string_value", stringControllers.deleteStringController)

module.exports = routes;
