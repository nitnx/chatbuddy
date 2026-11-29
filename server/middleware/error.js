// runs when no route matched the url
const notFound = (req, res, next) => {
  res.status(404).json({ message: "Route not found: " + req.originalUrl });
};

// one place that sends all errors to the client
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Server error";

  // mongoose validation error (example: empty name)
  if (err.name === "ValidationError") {
    statusCode = 400;
    const messages = [];
    for (const field in err.errors) {
      messages.push(err.errors[field].message);
    }
    message = messages.join(", ");
  }

  // wrong id format (example: /api/chats/123)
  if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid id: " + err.value;
  }

  // duplicate value in a unique field (example: same email or same user ID)
  if (err.code === 11000) {
    statusCode = 400;
    if (err.keyValue && err.keyValue.username) {
      message = "User ID is already taken";
    } else {
      message = "Email is already registered";
    }
  }

  // bad json in request body
  if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON in request body";
  }

  if (statusCode === 500) {
    console.log(err);
  }

  res.status(statusCode).json({ message: message });
};

module.exports = { notFound, errorHandler };
