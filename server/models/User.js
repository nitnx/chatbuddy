const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [30, "Name can be at most 30 characters"],
    },
    // public user ID like "nitin" (shown as @nitin), friends type it to start a chat
    username: {
      type: String,
      required: [true, "User ID is required"],
      unique: true, // unique index: two users can not have the same ID
      lowercase: true,
      trim: true,
      minlength: [3, "User ID must be at least 3 characters"],
      maxlength: [20, "User ID can be at most 20 characters"],
      match: [/^[a-z0-9_]+$/, "User ID can only have letters, numbers and _"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true, // this creates a unique index on email
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false, // password is not returned in queries
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    isOnline: {
      type: Boolean,
      default: false,
    },
    lastSeen: {
      type: Date,
      default: Date.now,
    },
    refreshToken: {
      type: String,
      select: false,
    },
  },
  { timestamps: true }
);

// hash the password before saving the user
userSchema.pre("save", async function () {
  // only hash when password is new or changed
  if (!this.isModified("password")) {
    return;
  }
  this.password = await bcrypt.hash(this.password, 10);
});

// check a plain password against the hashed one
userSchema.methods.comparePassword = async function (plainPassword) {
  return await bcrypt.compare(plainPassword, this.password);
};

// remove secret fields whenever a user is sent as json
userSchema.methods.toJSON = function () {
  const user = this.toObject();
  delete user.password;
  delete user.refreshToken;
  return user;
};

const User = mongoose.model("User", userSchema);

module.exports = User;
