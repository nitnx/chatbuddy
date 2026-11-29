const Chat = require("../models/Chat");
const Message = require("../models/Message");
const User = require("../models/User");
const createError = require("../utils/createError");
const chatEvents = require("../events/chatEvents");

// fields of members we send to the client (never the password)
const MEMBER_FIELDS = "name username email isOnline lastSeen";

// GET /api/chats
// all chats of the logged in user, with unread count
const getMyChats = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const chats = await Chat.find({ members: userId })
      .populate("members", MEMBER_FIELDS)
      .populate("lastMessage")
      .sort({ updatedAt: -1 });

    // list of chat ids for the aggregation
    const chatIds = [];
    for (const chat of chats) {
      chatIds.push(chat._id);
    }

    // AGGREGATION: count unread messages in each chat
    // unread = sent by someone else and not seen by me yet
    const unreadCounts = await Message.aggregate([
      {
        $match: {
          chat: { $in: chatIds },
          sender: { $ne: userId },
          seenBy: { $ne: userId },
        },
      },
      {
        $group: {
          _id: "$chat",
          count: { $sum: 1 },
        },
      },
    ]);

    // turn the result into { chatId: count } for easy lookup
    const unreadMap = {};
    for (const item of unreadCounts) {
      unreadMap[item._id.toString()] = item.count;
    }

    // add unreadCount to every chat
    const result = [];
    for (const chat of chats) {
      const chatObject = chat.toObject();
      const count = unreadMap[chat._id.toString()];
      if (count) {
        chatObject.unreadCount = count;
      } else {
        chatObject.unreadCount = 0;
      }
      result.push(chatObject);
    }

    res.json({ chats: result });
  } catch (err) {
    next(err);
  }
};

// POST /api/chats
// start (or open) a one-to-one chat with another user
const createPrivateChat = async (req, res, next) => {
  try {
    const { userId } = req.body;
    const myId = req.user._id;

    if (!userId) {
      return next(createError(400, "userId is required"));
    }
    if (userId === myId.toString()) {
      return next(createError(400, "You can not chat with yourself"));
    }

    const otherUser = await User.findById(userId);
    if (!otherUser) {
      return next(createError(404, "User not found"));
    }

    // if a chat between us already exists, return it
    const oldChat = await Chat.findOne({
      isGroup: false,
      members: { $all: [myId, otherUser._id], $size: 2 },
    }).populate("members", MEMBER_FIELDS);

    if (oldChat) {
      return res.json({ chat: oldChat });
    }

    const newChat = await Chat.create({
      isGroup: false,
      members: [myId, otherUser._id],
    });

    const chat = await Chat.findById(newChat._id).populate("members", MEMBER_FIELDS);
    // socketHandler.js sends this to all members
    chatEvents.emit("newChat", chat);

    res.status(201).json({ chat: chat });
  } catch (err) {
    next(err);
  }
};

// POST /api/chats/group
// create a group with a name and members
const createGroupChat = async (req, res, next) => {
  try {
    const { name, members } = req.body;
    const myId = req.user._id.toString();

    if (!name || !name.trim()) {
      return next(createError(400, "Group name is required"));
    }
    if (!Array.isArray(members) || members.length < 1) {
      return next(createError(400, "Select at least 1 member"));
    }

    // remove duplicates and myself from the list
    const memberIds = [];
    for (const id of members) {
      if (id !== myId && !memberIds.includes(id)) {
        memberIds.push(id);
      }
    }
    if (memberIds.length < 1) {
      return next(createError(400, "Select at least 1 other member"));
    }

    // check that all members really exist
    const foundCount = await User.countDocuments({ _id: { $in: memberIds } });
    if (foundCount !== memberIds.length) {
      return next(createError(404, "One or more members not found"));
    }

    // I am also a member of my group
    memberIds.push(myId);

    const newChat = await Chat.create({
      isGroup: true,
      name: name.trim(),
      members: memberIds,
      groupAdmin: myId,
    });

    const chat = await Chat.findById(newChat._id).populate("members", MEMBER_FIELDS);
    // socketHandler.js sends this to all members
    chatEvents.emit("newChat", chat);

    res.status(201).json({ chat: chat });
  } catch (err) {
    next(err);
  }
};

module.exports = { getMyChats, createPrivateChat, createGroupChat };
