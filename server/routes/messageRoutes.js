const express = require("express");
const protect = require("../middleware/auth");
const {
  getMessages,
  sendMessage,
  markAsSeen,
  searchMessages,
  toggleStar,
  getStarredMessages,
} = require("../controllers/messageController");

const router = express.Router();

// all message routes need login
router.use(protect);

// routes
router.get("/starred", getStarredMessages);
router.put("/:messageId/star", toggleStar);
router.get("/chat/:chatId", getMessages);
router.post("/chat/:chatId", sendMessage);
router.put("/chat/:chatId/seen", markAsSeen);
router.get("/chat/:chatId/search", searchMessages);

module.exports = router;
