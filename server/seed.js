// run with: npm run seed
// WARNING: this deletes all users, chats and messages first
require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const User = require("./models/User");
const Chat = require("./models/Chat");
const Message = require("./models/Message");

// save one message and make it the last message of the chat
const addMessage = async (chat, sender, content, seenBy) => {
  const message = await Message.create({
    chat: chat._id,
    sender: sender._id,
    content: content,
    seenBy: seenBy,
  });
  chat.lastMessage = message._id;
  await chat.save();
  return message;
};

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");

    // make sure indexes (unique email, text index) exist
    await User.init();
    await Chat.init();
    await Message.init();

    // clear old data
    await Message.deleteMany({});
    await Chat.deleteMany({});
    await User.deleteMany({});

    // users (User.create runs the pre save hook, so passwords get hashed)
    const admin = await User.create({
      name: "Admin",
      username: "admin",
      email: "admin@chatbuddy.com",
      password: "admin123",
      role: "admin",
    });
    const nitin = await User.create({ name: "Nitin", username: "nitin", email: "nitin@chatbuddy.com", password: "password123" });
    const riya = await User.create({ name: "Riya", username: "riya", email: "riya@chatbuddy.com", password: "password123" });
    const aman = await User.create({ name: "Aman", username: "aman", email: "aman@chatbuddy.com", password: "password123" });

    // one-to-one chat: Nitin and Riya
    const chat1 = await Chat.create({ isGroup: false, members: [nitin._id, riya._id] });
    await addMessage(chat1, nitin, "Hi Riya, did you finish the assignment?", [riya._id]);
    await addMessage(chat1, riya, "Almost done, only the report is left", [nitin._id]);
    const starredMessage = await addMessage(chat1, nitin, "The project submission is on Friday", [riya._id]);
    await addMessage(chat1, riya, "Okay, thanks for telling me!", []);

    // Nitin starred one message
    starredMessage.starredBy.push(nitin._id);
    await starredMessage.save();

    // one-to-one chat: Nitin and Aman
    const chat2 = await Chat.create({ isGroup: false, members: [nitin._id, aman._id] });
    await addMessage(chat2, aman, "Bro are you coming to college tomorrow?", []);
    await addMessage(chat2, aman, "We have the MERN lab", []);

    // group chat with all three users
    const group = await Chat.create({
      isGroup: true,
      name: "BSc Project Team",
      members: [nitin._id, riya._id, aman._id],
      groupAdmin: nitin._id,
    });
    await addMessage(group, nitin, "Welcome to the project group!", [riya._id, aman._id]);
    await addMessage(group, riya, "I will make the login page", [nitin._id, aman._id]);
    await addMessage(group, aman, "I will work on the socket part", [riya._id]);

    console.log("");
    console.log("Seed data added. Login details:");
    console.log("Admin : admin@chatbuddy.com / admin123     (user ID @admin)");
    console.log("User  : nitin@chatbuddy.com / password123  (user ID @nitin)");
    console.log("User  : riya@chatbuddy.com  / password123  (user ID @riya)");
    console.log("User  : aman@chatbuddy.com  / password123  (user ID @aman)");
    console.log("(admin user id: " + admin._id + ")");
  } catch (err) {
    console.log("Seed failed: " + err.message);
  } finally {
    await mongoose.disconnect();
  }
};

seed();
