const Chat = require("../models/Chat");
const Message = require("../models/Message");
const createError = require("../utils/createError");
const chatEvents = require("../events/chatEvents");

// find a chat only if the logged in user is a member of it
const findMyChat = async (chatId, userId) => {
  const chat = await Chat.findOne({ _id: chatId, members: userId });
  if (!chat) {
    throw createError(404, "Chat not found");
  }
  return chat;
};

// GET /api/messages/chat/:chatId
// load all messages of a chat (oldest first)
const getMessages = async (req, res, next) => {
  try {
    const chat = await findMyChat(req.params.chatId, req.user._id);

    const messages = await Message.find({ chat: chat._id })
      .populate("sender", "name")
      .sort({ createdAt: 1 });

    res.json({ messages: messages });
  } catch (err) {
    next(err);
  }
};

// POST /api/messages/chat/:chatId
// save a new message and send it live to the chat room
const sendMessage = async (req, res, next) => {
  try {
    const { content } = req.body;

    if (!content || !content.trim()) {
      return next(createError(400, "Message cannot be empty"));
    }

    const chat = await findMyChat(req.params.chatId, req.user._id);

    const newMessage = await Message.create({
      chat: chat._id,
      sender: req.user._id,
      content: content,
    });

    // update last message (this also updates updatedAt of the chat)
    chat.lastMessage = newMessage._id;
    await chat.save();

    const message = await Message.findById(newMessage._id).populate("sender", "name");

    // socketHandler.js sends this to everyone in the chat room
    chatEvents.emit("newMessage", message);

    res.status(201).json({ message: message });
  } catch (err) {
    next(err);
  }
};

// PUT /api/messages/chat/:chatId/seen
// mark all messages from others in this chat as seen by me
const markAsSeen = async (req, res, next) => {
  try {
    const myId = req.user._id;
    const chat = await findMyChat(req.params.chatId, myId);

    const result = await Message.updateMany(
      { chat: chat._id, sender: { $ne: myId }, seenBy: { $ne: myId } },
      { $addToSet: { seenBy: myId } }
    );

    // tell the sender(s) so their single tick becomes a double tick
    if (result.modifiedCount > 0) {
      chatEvents.emit("messagesSeen", {
        chatId: chat._id.toString(),
        userId: myId.toString(),
      });
    }

    res.json({ updated: result.modifiedCount });
  } catch (err) {
    next(err);
  }
};

// GET /api/messages/chat/:chatId/search?q=hello
// search words in one chat using the text index
const searchMessages = async (req, res, next) => {
  try {
    const searchText = req.query.q;

    if (!searchText || !searchText.trim()) {
      return next(createError(400, "Search text is required"));
    }

    const chat = await findMyChat(req.params.chatId, req.user._id);

    // $text uses the text index on "content"
    const messages = await Message.find({
      chat: chat._id,
      $text: { $search: searchText },
    })
      .populate("sender", "name")
      .sort({ createdAt: 1 });

    res.json({ messages: messages });
  } catch (err) {
    next(err);
  }
};

// PUT /api/messages/:messageId/star
// star the message, or unstar it if already starred
const toggleStar = async (req, res, next) => {
  try {
    const myId = req.user._id;

    const message = await Message.findById(req.params.messageId);
    if (!message) {
      return next(createError(404, "Message not found"));
    }

    // only members of the chat can star its messages
    await findMyChat(message.chat, myId);

    let starred = false;
    if (message.starredBy.includes(myId)) {
      message.starredBy.pull(myId);
    } else {
      message.starredBy.push(myId);
      starred = true;
    }
    await message.save();

    res.json({ starred: starred, message: message });
  } catch (err) {
    next(err);
  }
};

// GET /api/messages/starred
// all messages I have starred
const getStarredMessages = async (req, res, next) => {
  try {
    const messages = await Message.find({ starredBy: req.user._id })
      .populate("sender", "name")
      .populate({
        path: "chat",
        select: "name isGroup members",
        populate: { path: "members", select: "name" },
      })
      .sort({ createdAt: -1 });

    res.json({ messages: messages });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getMessages,
  sendMessage,
  markAsSeen,
  searchMessages,
  toggleStar,
  getStarredMessages,
};
