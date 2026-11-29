const express = require("express");
const protect = require("../middleware/auth");
const { findUser } = require("../controllers/userController");

const router = express.Router();

// routes
router.get("/find/:username", protect, findUser);

module.exports = router;
