const mongoose = require("mongoose");

// connect to mongodb using the url from .env
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");
  } catch (err) {
    console.log("MongoDB connection failed: " + err.message);
    process.exit(1);
  }
};

module.exports = connectDB;
