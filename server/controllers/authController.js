const jwt = require("jsonwebtoken");
const User = require("../models/User");
const createError = require("../utils/createError");
const { createAccessToken, createRefreshToken } = require("../utils/tokens");

// makes both tokens, saves the refresh token and sends the response
const sendTokens = async (user, statusCode, res) => {
  const accessToken = createAccessToken(user);
  const refreshToken = createRefreshToken(user);

  // save refresh token in db so we can cancel it on logout
  user.refreshToken = refreshToken;
  await user.save();

  // toJSON in the model removes password and refreshToken
  res.status(statusCode).json({
    user: user,
    accessToken: accessToken,
    refreshToken: refreshToken,
  });
};

// POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { name, username, email, password } = req.body;

    if (!name || !username || !email || !password) {
      return next(createError(400, "Name, user ID, email and password are required"));
    }

    // check if email already used
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return next(createError(400, "Email is already registered"));
    }

    // check if user ID already used
    const usernameTaken = await User.findOne({ username: username.toLowerCase().trim() });
    if (usernameTaken) {
      return next(createError(400, "User ID @" + username.toLowerCase().trim() + " is already taken"));
    }

    // role is always "user" here, admin is made by seed.js
    const user = await User.create({
      name: name,
      username: username,
      email: email,
      password: password,
    });

    await sendTokens(user, 201, res);
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return next(createError(400, "Email and password are required"));
    }

    // password has select:false so we ask for it here
    const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
    if (!user) {
      return next(createError(401, "Wrong email or password"));
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return next(createError(401, "Wrong email or password"));
    }

    await sendTokens(user, 200, res);
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/refresh
const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return next(createError(400, "Refresh token is required"));
    }

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch (err) {
      return next(createError(401, "Invalid or expired refresh token"));
    }

    // token must be the same one we saved at login
    const user = await User.findById(decoded.id).select("+refreshToken");
    if (!user || user.refreshToken !== refreshToken) {
      return next(createError(401, "Refresh token is not valid anymore"));
    }

    const accessToken = createAccessToken(user);
    res.json({ accessToken: accessToken });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/logout
const logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return next(createError(400, "Refresh token is required"));
    }

    // remove the refresh token so it can not be used again
    const user = await User.findOne({ refreshToken: refreshToken });
    if (user) {
      user.refreshToken = undefined;
      await user.save();
    }

    res.json({ message: "Logged out" });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me
const getMe = async (req, res, next) => {
  try {
    res.json({ user: req.user });
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, refresh, logout, getMe };
