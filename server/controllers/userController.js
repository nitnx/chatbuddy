const User = require("../models/User");
const createError = require("../utils/createError");

// GET /api/users/find/:username
// find one user by their user ID (like WhatsApp, you need someone's ID to chat with them)
const findUser = async (req, res, next) => {
  try {
    const username = req.params.username.toLowerCase().trim();

    const user = await User.findOne({ username: username }).select("name username isOnline lastSeen");
    if (!user) {
      return next(createError(404, "No user with ID @" + username));
    }

    if (user._id.equals(req.user._id)) {
      return next(createError(400, "That is your own user ID"));
    }

    res.json({ user: user });
  } catch (err) {
    next(err);
  }
};

module.exports = { findUser };
