// started from my sockets/server.js (express + http + socket.io)
// and extended with mongodb, routes and error handling
require("dotenv").config({ quiet: true });
const express = require("express");
const {Server } = require("socket.io")
const http = require("http");
const path = require("path");
const fs = require("fs");
const cors = require("cors");

const connectDB = require("./config/db");
const User = require("./models/User");
const setupSocket = require("./socket/socketHandler");
const { notFound, errorHandler } = require("./middleware/error");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const chatRoutes = require("./routes/chatRoutes");
const messageRoutes = require("./routes/messageRoutes");
const adminRoutes = require("./routes/adminRoutes");

// port was 8080 before, now it comes from .env (render also sets PORT)
const PORT = process.env.PORT || 5000;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

// stop early if secrets are missing in .env
if (!process.env.MONGO_URI || !process.env.JWT_ACCESS_SECRET || !process.env.JWT_REFRESH_SECRET) {
    console.log("Missing MONGO_URI, JWT_ACCESS_SECRET or JWT_REFRESH_SECRET in .env");
    process.exit(1);
}

const app = express();
const httpserver = http.createServer(app);
// cors added so the react app (port 5173) can connect
const io = new Server(httpserver, {
    cors: { origin: CLIENT_URL },
});

// middleware
app.use(cors({ origin: CLIENT_URL }));
app.use(express.json());

// simple check that the server is running
app.get("/api/health", (req, res) => {
    res.json({ message: "ChatBuddy API is running" });
});

// routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/chats", chatRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/admin", adminRoutes);

// before: app.get("/") sent client.html
// now: the built react app is sent (used on render)
const clientBuildPath = path.join(__dirname, "../client/dist");
if (fs.existsSync(clientBuildPath)) {
    app.use(express.static(clientBuildPath));

    // any other GET page (like /chats or /admin) gets index.html
    app.use((req, res, next) => {
        if (req.method === "GET" && !req.path.startsWith("/api")) {
            return res.sendFile(path.join(clientBuildPath, "index.html"));
        }
        next();
    });
}

// error handling (must be last)
app.use(notFound);
app.use(errorHandler);

// before: io.on("connection") was here with the "click" and "fr" test events
// now: all socket events are in socket/socketHandler.js
setupSocket(io);

const startServer = async () => {
    await connectDB();

    // nobody is connected when the server starts
    await User.updateMany({}, { isOnline: false });

    httpserver.listen(PORT, () => {
        console.log("Server started on port " + PORT);
    });
};

startServer();
