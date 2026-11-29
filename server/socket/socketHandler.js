const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Chat = require("../models/Chat");
const chatEvents = require("../events/chatEvents");

// how many open tabs each user has, example: { "userId1": 2 }
// a user is online when the count is more than 0
const onlineUsers = {};

// mark a user online/offline in the database
const saveOnlineStatus = async (userId, isOnline) => {
  try {
    await User.findByIdAndUpdate(userId, { isOnline: isOnline, lastSeen: new Date() });
  } catch (err) {
    console.log("Could not save online status: " + err.message);
  }
};

// put this socket in the room of every chat the user is in
const joinMyChatRooms = async (socket) => {
  try {
    const chats = await Chat.find({ members: socket.userId }).select("_id");
    for (const chat of chats) {
      socket.join(chat._id.toString());
    }
  } catch (err) {
    console.log("Could not join chat rooms: " + err.message);
  }
};

const setupSocket = (io) => {
  // check the access token before a socket can connect
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error("Not logged in"));
      }

      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      const user = await User.findById(decoded.id);
      if (!user) {
        return next(new Error("User not found"));
      }

      // save user info on the socket
      socket.userId = user._id.toString();
      socket.userName = user.name;
      next();
    } catch (err) {
      next(new Error("Invalid token"));
    }
  });

  // events from the controllers (EventEmitter, like events.js from class)
  // each one is sent to a socket.io room

  // a message was saved: send it to everyone in the chat room
  chatEvents.on("newMessage", function (message) {
    io.to(message.chat.toString()).emit("newMessage", message);
  });

  // someone opened a chat: the senders get blue ticks
  chatEvents.on("messagesSeen", function (data) {
    io.to(data.chatId).emit("messagesSeen", data);
  });

  // a chat or group was created: tell every member in their personal room
  chatEvents.on("newChat", function (chat) {
    for (const member of chat.members) {
      io.to(member._id.toString()).emit("newChat", chat);
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.userId;
    console.log(socket.userName + " connected");

    // personal room (used to tell this user about new chats)
    socket.join(userId);
    joinMyChatRooms(socket);

    // online status
    if (onlineUsers[userId]) {
      onlineUsers[userId] = onlineUsers[userId] + 1;
    } else {
      onlineUsers[userId] = 1;
      saveOnlineStatus(userId, true);
      socket.broadcast.emit("userOnline", { userId: userId });
    }

    // send the list of online users to the new socket
    socket.emit("onlineUsers", Object.keys(onlineUsers));

    // join the room of a new chat (after it is created)
    socket.on("joinChat", async (chatId) => {
      try {
        const chat = await Chat.findOne({ _id: chatId, members: userId });
        if (chat) {
          socket.join(chatId);
        }
      } catch (err) {
        console.log("joinChat error: " + err.message);
      }
    });

    // typing indicator: send to others in the chat room only
    socket.on("typing", (data) => {
      if (data && socket.rooms.has(data.chatId)) {
        socket.to(data.chatId).emit("typing", {
          chatId: data.chatId,
          userId: userId,
          name: socket.userName,
        });
      }
    });

    socket.on("stopTyping", (data) => {
      if (data && socket.rooms.has(data.chatId)) {
        socket.to(data.chatId).emit("stopTyping", {
          chatId: data.chatId,
          userId: userId,
        });
      }
    });

    // user closed the tab or lost internet
    socket.on("disconnect", () => {
      console.log(socket.userName + " disconnected");
      onlineUsers[userId] = onlineUsers[userId] - 1;

      // last tab closed, so the user is offline now
      if (onlineUsers[userId] <= 0) {
        delete onlineUsers[userId];
        saveOnlineStatus(userId, false);
        io.emit("userOffline", { userId: userId, lastSeen: new Date() });
      }
    });
  });
};

module.exports = setupSocket;
