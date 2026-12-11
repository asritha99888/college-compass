const express = require("express");

const router = express.Router();

const controller = require("../controllers/cutoffController");

router.get("/colleges", controller.getColleges);
router.get("/branches", controller.getBranches);
router.get("/categories", controller.getCategories);
router.get("/years", controller.getYears);
router.get("/cutoffs", controller.getCutoffs);

router.post("/predict", controller.predictColleges);

module.exports = router;