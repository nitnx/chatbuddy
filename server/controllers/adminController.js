const User = require("../models/User");
const Chat = require("../models/Chat");
const Message = require("../models/Message");
const createError = require("../utils/createError");

// GET /api/admin/users
// list all users (admin only)
const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ users: users });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/admin/users/:id
// delete a user and clean up their chats (admin only)
const deleteUser = async (req, res, next) => {
  try {
    const userId = req.params.id;

    if (userId === req.user._id.toString()) {
      return next(createError(400, "Admin can not delete own account"));
    }

    const user = await User.findById(userId);
    if (!user) {
      return next(createError(404, "User not found"));
    }

    // delete one-to-one chats of this user and their messages
    const privateChats = await Chat.find({ isGroup: false, members: user._id });
    const privateChatIds = [];
    for (const chat of privateChats) {
      privateChatIds.push(chat._id);
    }
    await Message.deleteMany({ chat: { $in: privateChatIds } });
    await Chat.deleteMany({ _id: { $in: privateChatIds } });

    // remove the user from group chats
    await Chat.updateMany({ isGroup: true }, { $pull: { members: user._id } });

    await User.findByIdAndDelete(user._id);

    res.json({ message: "User " + user.name + " deleted" });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAllUsers, deleteUser };
