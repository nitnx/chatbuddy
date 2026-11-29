# ChatBuddy – WhatsApp Clone (MERN + Socket.IO)

ChatBuddy is a chat app for private and group conversations. Classmates can see who is online, who is typing, and whether a message was read.

Built with MongoDB, Express, React and Node.js. Real-time features use Socket.IO.

## Features

- Register and login (bcrypt password hashing, JWT access token + refresh token)
- Roles: `user` and `admin` (admin page to list and delete users)
- Every user picks a unique **user ID** (like `@nitin`). To chat with someone you type their ID, like sharing a number on WhatsApp
- One-to-one chats and group chats
- Messages are saved in MongoDB and loaded when a chat opens
- Real-time messages with Socket.IO (one room per chat)
- Online / offline status (green dot)
- Typing indicator ("Riya is typing...")
- Ticks: ✓ = sent, ✓✓ (blue) = seen
- Unread message badge in the chat list (MongoDB aggregation)
- **Unique twist:** star messages, a Starred page, and search inside a chat (MongoDB text index)

## Built on our class code

| Class file | Used in ChatBuddy |
| --- | --- |
| `sockets/server.js` (express + http + socket.io) | `server/server.js` uses the same `http.createServer(app)` + `new Server(httpserver)` setup |
| `sockets/client.html` (`io(..., { transports: ["websocket"] })`) | `client/src/context/SocketContext.jsx` connects the same way |
| `events.js` / `task.js` (EventEmitter `on` / `emit`) | `server/events/chatEvents.js`: controllers `emit`, `socket/socketHandler.js` listens with `on` |
| `server.js` + `client.html` (raw `ws` WebSocket) | Socket.IO uses WebSocket underneath, and adds rooms and auto reconnect |

## Tech used

- **Backend:** express, mongoose, dotenv, bcrypt, jsonwebtoken, socket.io, cors, nodemon
- **Frontend:** React (Vite), react-router-dom, Fetch API, Context API, socket.io-client, plain CSS

## How to run (on your computer)

You need Node.js and a MongoDB database (MongoDB Atlas free cluster or local MongoDB).

### 1. Backend

```bash
cd server
npm install
cp .env.example .env      # then put your MONGO_URI and two secrets in .env
npm run seed              # adds sample users, chats and messages
npm run dev               # starts on http://localhost:5000
```

### 2. Frontend (new terminal)

```bash
cd client
npm install
npm run dev               # opens on http://localhost:5173
```

Vite sends `/api` and `/socket.io` requests to the backend on port 5000 (see `client/vite.config.js`).

### Sample logins (after `npm run seed`)

| Role | Email | Password | User ID |
| --- | --- | --- | --- |
| Admin | admin@chatbuddy.com | admin123 | @admin |
| User | nitin@chatbuddy.com | password123 | @nitin |
| User | riya@chatbuddy.com | password123 | @riya |
| User | aman@chatbuddy.com | password123 | @aman |

Open two different browsers (or one normal and one incognito window) and log in as two users to see live messages, typing and ticks.

## Deploy on Render + MongoDB Atlas

1. **MongoDB Atlas:** create a free cluster, add a database user, and in *Network Access* allow `0.0.0.0/0` (Render has no fixed IP). Copy the connection string and add the database name, e.g. `.../chatbuddy`.
2. Push the `ChatBuddy` folder to GitHub (`.env` is in `.gitignore`, so secrets are not uploaded).
3. **Render:** New → Web Service → pick the repo.
   - Root directory: the `ChatBuddy` folder (leave empty if it is the repo root)
   - Build command: `npm run build`
   - Start command: `npm start`
   - Environment variables: `MONGO_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (long random strings)
   - Or use *New → Blueprint*, which reads `render.yaml` and creates the two JWT secrets for you.
4. To add sample data to Atlas, run `npm run seed` on your computer with the Atlas `MONGO_URI` in `server/.env`.

On Render one service does everything: Express serves the built React app (`client/dist`), the API, and Socket.IO on the same address.

## Folder structure

```
ChatBuddy/
├── package.json              # build/start scripts for Render
├── render.yaml               # Render blueprint
├── ChatBuddy.postman_collection.json
├── README.md
├── VIVA_NOTES.md
├── server/
│   ├── server.js             # express + http + socket.io (from class sockets/server.js)
│   ├── seed.js               # sample data
│   ├── .env.example
│   ├── config/db.js          # mongodb connection
│   ├── models/               # User, Chat, Message (schemas, validation, indexes)
│   ├── controllers/          # auth, user, chat, message, admin logic
│   ├── routes/               # url → controller
│   ├── middleware/           # auth.js (JWT), role.js (admin), error.js
│   ├── events/chatEvents.js  # EventEmitter (from class events.js)
│   ├── socket/socketHandler.js
│   └── utils/                # createError, tokens
└── client/
    ├── vite.config.js
    └── src/
        ├── main.jsx, App.jsx, api.js, utils.js, index.css
        ├── context/          # AuthContext, SocketContext
        ├── components/       # Navbar (side bar), ProtectedRoute, ChatList, ChatWindow, NewChat, Avatar, Icon, AuthLayout
        └── pages/            # Home, Login, Register, Chats, Starred, Admin
```

## API endpoints

All routes except register, login, refresh, logout and health need the header `Authorization: Bearer <accessToken>`.

| Method | URL | Who | What it does |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | anyone | Body `{ name, username, email, password }`, returns user + tokens |
| POST | `/api/auth/login` | anyone | Login, returns user + tokens |
| POST | `/api/auth/refresh` | anyone | Body `{ refreshToken }`, returns a new access token |
| POST | `/api/auth/logout` | anyone | Body `{ refreshToken }`, cancels the refresh token |
| GET | `/api/auth/me` | logged in | My profile (protected route) |
| GET | `/api/users/find/:username` | logged in | Find one user by their user ID (404 if not found) |
| GET | `/api/chats` | logged in | My chats with `unreadCount` (aggregation) |
| POST | `/api/chats` | logged in | Body `{ userId }`, start or open a one-to-one chat |
| POST | `/api/chats/group` | logged in | Body `{ name, members: [ids] }`, create a group |
| GET | `/api/messages/chat/:chatId` | member | All messages of a chat |
| POST | `/api/messages/chat/:chatId` | member | Body `{ content }`, send a message |
| PUT | `/api/messages/chat/:chatId/seen` | member | Mark messages as seen (blue ticks) |
| GET | `/api/messages/chat/:chatId/search?q=` | member | Search the chat (text index) |
| PUT | `/api/messages/:messageId/star` | member | Star or unstar a message |
| GET | `/api/messages/starred` | logged in | My starred messages |
| GET | `/api/admin/users` | admin | List all users |
| DELETE | `/api/admin/users/:id` | admin | Delete a user |
| GET | `/api/health` | anyone | Server check |

### Socket.IO events

| Direction | Event | Data |
| --- | --- | --- |
| server → client | `onlineUsers` | list of online user ids (sent on connect) |
| server → client | `userOnline` / `userOffline` | `{ userId }` |
| server → client | `newMessage` | the saved message |
| server → client | `messagesSeen` | `{ chatId, userId }` |
| server → client | `newChat` | the new chat |
| both ways | `typing` / `stopTyping` | `{ chatId }` (server adds `userId`, `name`) |
| client → server | `joinChat` | chatId |

### Status codes

`200` OK, `201` created, `400` bad input / validation / bad id, `401` not logged in or wrong token, `403` not admin, `404` not found, `500` server error.

## Postman

Import `ChatBuddy.postman_collection.json`. Run **Login (Nitin)** first (it saves the tokens), and **Login (Admin)** before the admin requests. Fill `userId`, `chatId` and `messageId` in the collection variables from earlier responses.
