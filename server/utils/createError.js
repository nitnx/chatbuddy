// makes an error object with a status code
// example: throw createError(404, "Chat not found")
const createError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

module.exports = createError;
