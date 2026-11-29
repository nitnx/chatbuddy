const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    // which chat this message belongs to (relationship with Chat)
    chat: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Chat",
      required: true,
    },
    // who sent the message (relationship with User)
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      required: [true, "Message cannot be empty"],
      trim: true,
      maxlength: [1000, "Message can be at most 1000 characters"],
    },
    // users (other than the sender) who have seen this message
    seenBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    // users who starred this message
    starredBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  { timestamps: true }
);

// text index so we can search words inside messages
messageSchema.index({ content: "text" });

// index to load messages of a chat in time order quickly
messageSchema.index({ chat: 1, createdAt: 1 });

const Message = mongoose.model("Message", messageSchema);

module.exports = Message;
