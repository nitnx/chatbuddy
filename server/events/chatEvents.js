// same EventEmitter we used in class (events.js and task.js)
// controllers call chatEvents.emit("...") after saving to the database
// socket/socketHandler.js listens with chatEvents.on("...") and sends it live with socket.io
const EventEmitter = require("events");

const chatEvents = new EventEmitter();

module.exports = chatEvents;
