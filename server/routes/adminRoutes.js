const express = require("express");
const protect = require("../middleware/auth");
const adminOnly = require("../middleware/role");
const { getAllUsers, deleteUser } = require("../controllers/adminController");

const router = express.Router();

// first check login, then check admin role
router.use(protect, adminOnly);

// routes
router.get("/users", getAllUsers);
router.delete("/users/:id", deleteUser);

module.exports = router;
