const jwt = require("jsonwebtoken");
const User = require("../models/User");
const createError = require("../utils/createError");

// protect: only logged in users can go ahead
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // header must look like "Bearer <token>"
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next(createError(401, "Not logged in. Token missing"));
    }

    const token = authHeader.split(" ")[1];

    // throws an error if token is wrong or expired
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

    const user = await User.findById(decoded.id);
    if (!user) {
      return next(createError(401, "User no longer exists"));
    }

    // save user on req so controllers can use it
    req.user = user;
    next();
  } catch (err) {
    next(createError(401, "Invalid or expired token"));
  }
};

module.exports = protect;
