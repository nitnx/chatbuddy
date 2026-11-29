const express = require("express");
const protect = require("../middleware/auth");
const { getMyChats, createPrivateChat, createGroupChat } = require("../controllers/chatController");

const router = express.Router();

// all chat routes need login
router.use(protect);

// routes
router.get("/", getMyChats);
router.post("/", createPrivateChat);
router.post("/group", createGroupChat);

module.exports = router;
