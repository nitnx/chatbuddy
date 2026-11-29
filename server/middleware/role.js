const createError = require("../utils/createError");

// adminOnly: use after protect, lets only admins go ahead
const adminOnly = (req, res, next) => {
  if (req.user.role !== "admin") {
    return next(createError(403, "Only admin can do this"));
  }
  next();
};

module.exports = adminOnly;
