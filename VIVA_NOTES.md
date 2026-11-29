# ChatBuddy – Viva Notes

Simple explanations of the main parts, with the file where each part lives.

## 1. How JWT login works

1. **Register** (`authController.register`): the user sends name, email, password. Before saving, the `pre("save")` hook in `models/User.js` hashes the password with `bcrypt.hash(password, 10)`. The plain password is never stored.
2. **Login** (`authController.login`): we find the user by email and check the password with `bcrypt.compare`. If it matches, we create two tokens (`utils/tokens.js`):
   - **Access token**: lives 15 minutes, contains `{ id, role }`. Sent with every request as `Authorization: Bearer <token>`.
   - **Refresh token**: lives 7 days. Only used to get a new access token. We also save it in the user document.
3. **Protected routes** (`middleware/auth.js` → `protect`): reads the header, checks the token with `jwt.verify`, loads the user and puts it on `req.user`. No token or bad token → `401`.
4. **Admin routes** (`middleware/role.js` → `adminOnly`): runs after `protect` and checks `req.user.role === "admin"`. Otherwise → `403`.
5. **Refresh** (`/api/auth/refresh`): when the access token expires, the frontend (`client/src/api.js`) sends the refresh token. The server checks it is valid **and** the same as the saved one, then gives a new access token. The user does not notice anything.
6. **Logout**: removes the saved refresh token, so it cannot be used again.

The password is never sent back: it has `select: false` in the schema and `toJSON` deletes it (and the refresh token) from every response.

## 2. How Socket.IO works in my project

- In class we made `sockets/server.js` with `http.createServer(app)` and `new Server(httpserver)`. ChatBuddy's `server/server.js` uses the same setup, so Express and Socket.IO share one port.
- **Login check for sockets:** the React app connects with `io({ transports: ["websocket"], auth: { token } })` (same as class `client.html`). `io.use()` in `socket/socketHandler.js` verifies the token before the connection is accepted.
- **Rooms:** when a user connects, the server puts the socket in one room per chat (room name = chat id) and in a personal room (room name = user id).
- **EventEmitter (from class `events.js`):** after a controller saves a message to MongoDB it calls `chatEvents.emit("newMessage", message)`. The socket handler listens with `chatEvents.on("newMessage", ...)` and does `io.to(chatId).emit("newMessage", message)`. So only members of that chat receive it. This keeps the controllers free of Socket.IO code.
- **Online status:** on `connection` the user is marked online and `userOnline` is broadcast; on `disconnect` (last tab closed) the user is marked offline and `userOffline` is sent. We count tabs in the `onlineUsers` object so closing one of two tabs does not make you offline.
- **Typing:** when you type, the client emits `typing` once; after 1.5 seconds without typing it emits `stopTyping`. The server forwards it with `socket.to(chatId)` (everyone in the room except you).

## 3. How the aggregation works (unread count)

In `chatController.getMyChats`:

```js
Message.aggregate([
  { $match: { chat: { $in: chatIds }, sender: { $ne: userId }, seenBy: { $ne: userId } } },
  { $group: { _id: "$chat", count: { $sum: 1 } } },
]);
```

- `$match` keeps only messages in my chats that someone else sent and I have not seen.
- `$group` groups them by chat and counts them.
- Result looks like `[{ _id: chatId, count: 2 }]`. We add it to each chat as `unreadCount`, and React shows it as the green badge.

## 4. How the indexes work

- **Unique index on email and on username** (`unique: true` in `User.js`): MongoDB itself refuses a second user with the same email or the same user ID (error code `11000`, which our error middleware turns into `400`).
- **Text index on message content** (`messageSchema.index({ content: "text" })`): MongoDB splits every message into words. Search uses `{ $text: { $search: "project" } }` together with `chat: chatId`, so it only searches inside one chat. A text index finds whole words (and word forms like "projects"), not half words.
- Extra normal indexes: `members` on Chat (find my chats fast) and `{ chat, createdAt }` on Message (load a chat's messages in order fast).

## 5. How seen ticks work

- Every message has a `seenBy` array (user ids who have seen it).
- When a user opens a chat, the frontend calls `PUT /api/messages/chat/:chatId/seen`. The server adds the user id to `seenBy` of all messages from others (`updateMany` + `$addToSet`).
- Then the server emits `messagesSeen { chatId, userId }` to the chat room. The sender's screen updates `seenBy` right away.
- If the chat is already open when a new message comes in, the receiver calls the same seen route immediately.
- Tick rule in `ChatWindow.jsx`: if `seenBy.length` equals the number of other members → **✓✓ blue** (seen), else **✓** (sent). In a group, everyone must have seen it.

## 6. Error handling

All errors go to `next(err)` and end in `middleware/error.js`. It converts:
- Mongoose `ValidationError` → 400 (e.g. password shorter than 6)
- `CastError` (bad id like `/api/chats/123`) → 400
- duplicate email (`11000`) → 400
- our own errors made by `createError(404, "Chat not found")` keep their code
- anything else → 500
Unknown URLs go to `notFound` → 404.

## 7. Relationships between models

- `Chat.members` → array of `User` ids, `Chat.groupAdmin` → `User`, `Chat.lastMessage` → `Message`
- `Message.chat` → `Chat`, `Message.sender` → `User`, `seenBy` and `starredBy` → `User`
- We use `.populate("sender", "name")` to replace an id with the user's name.

## 8. Questions my teacher may ask

1. **Why hash passwords with bcrypt instead of storing them?**
   If the database leaks, nobody can read the real passwords. bcrypt is slow on purpose and adds a salt, so the same password gives a different hash each time.

2. **Why two tokens (access and refresh)?**
   The access token is short (15 min), so a stolen one is useful only for a short time. The refresh token lives longer, is saved in the DB and can be cancelled on logout.

3. **What is inside a JWT?**
   Header, payload (`{ id, role, exp }`) and a signature made with our secret. Anyone can read the payload, but nobody can change it without the secret, because the signature would not match.

4. **Difference between 401 and 403?**
   401 = we don't know who you are (no/invalid token). 403 = we know you, but you are not allowed (normal user opening an admin route).

5. **Why Socket.IO and not normal HTTP for messages?**
   With HTTP the browser must keep asking "any new message?". Socket.IO keeps one connection open so the server can push messages instantly. In class we also used plain `ws`; Socket.IO adds rooms and auto reconnect on top of WebSocket.

6. **What is a room in Socket.IO?**
   A named group of sockets. We use the chat id as the room name, so `io.to(chatId).emit()` reaches only the members of that chat.

7. **Why use EventEmitter between controllers and sockets?**
   The controller only says "a message was saved" (`emit`). The socket file decides who gets it (`on`). Each file has one job, like the `on`/`emit` example from `events.js` in class.

8. **What does the aggregation pipeline do?**
   It is a list of steps that MongoDB runs on the data. `$match` filters (unread messages), `$group` counts per chat. It is faster than loading all messages into Node and counting them in a loop.

9. **What is the Context API used for?**
   `AuthContext` keeps the logged-in user and the `login`/`logout` functions; `SocketContext` keeps the one socket connection and the online users list. Any component can use them without passing props through every level.

10. **How does a protected page work in React?**
    `ProtectedRoute.jsx` checks `user` from `AuthContext`. No user → `<Navigate to="/login" />`. For the admin page it also checks `user.role === "admin"`. The backend checks again, so hiding the page is not the only protection.

11. **Why is `.env` not uploaded to GitHub?**
    It has the database password and JWT secrets. It is in `.gitignore`; `.env.example` shows which variables are needed without real values.

12. **Why can't every user see every other user, like in a contact list?**
    Like WhatsApp, you need someone's user ID (like a phone number) to start a chat. `GET /api/users/find/:username` returns only that one user, so nobody can browse the full user list. Only the admin can see all users.

13. **What happens when the admin deletes a user?**
    Their one-to-one chats and those messages are deleted, they are removed from groups, and then the user document is deleted.
