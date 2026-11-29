const mongoose = require("mongoose");

const chatSchema = new mongoose.Schema(
  {
    isGroup: {
      type: Boolean,
      default: false,
    },
    // only group chats have a name
    name: {
      type: String,
      trim: true,
      maxlength: [40, "Group name can be at most 40 characters"],
    },
    // users in this chat (relationship with User)
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    // the user who created the group
    groupAdmin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    // last message, shown in the chat list
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
    },
  },
  { timestamps: true }
);

// a chat needs at least 2 members
chatSchema.path("members").validate(function (members) {
  return members.length >= 2;
}, "A chat needs at least 2 members");

// a group chat needs a name
chatSchema.path("name").validate(function (name) {
  if (this.isGroup && !name) {
    return false;
  }
  return true;
}, "Group name is required");

// index to quickly find the chats of a user
chatSchema.index({ members: 1 });

const Chat = mongoose.model("Chat", chatSchema);

module.exports = Chat;
