const express = require("express");
const protect = require("../middleware/auth");
const { register, login, refresh, logout, getMe } = require("../controllers/authController");

const router = express.Router();

// routes
router.post("/register", register);
router.post("/login", login);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.get("/me", protect, getMe); // protected route

module.exports = router;
