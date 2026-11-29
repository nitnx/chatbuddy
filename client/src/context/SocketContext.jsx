import { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext";
import { refreshAccessToken } from "../api";

const SocketContext = createContext();

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  // list of user ids who are online right now
  const [onlineUsers, setOnlineUsers] = useState([]);

  useEffect(() => {
    // no user = no socket
    if (!user) {
      return;
    }

    // connect to the same server the page came from
    // transports: websocket only, same as sockets/client.html from class
    // auth is a function so a fresh token is sent on every reconnect
    const newSocket = io({
      transports: ["websocket"],
      auth: (callback) => {
        callback({ token: localStorage.getItem("accessToken") });
      },
    });

    // token expired: get a new one and connect again
    newSocket.on("connect_error", async (err) => {
      if (err.message === "Invalid token") {
        const newToken = await refreshAccessToken();
        if (newToken) {
          newSocket.connect();
        }
      }
    });

    // full list of online users, sent by the server when we connect
    newSocket.on("onlineUsers", (userIds) => {
      setOnlineUsers(userIds);
    });

    newSocket.on("userOnline", (data) => {
      setOnlineUsers((oldList) => {
        if (oldList.includes(data.userId)) {
          return oldList;
        }
        return [...oldList, data.userId];
      });
    });

    newSocket.on("userOffline", (data) => {
      setOnlineUsers((oldList) => oldList.filter((id) => id !== data.userId));
    });

    setSocket(newSocket);

    // runs on logout: close the connection
    return () => {
      newSocket.disconnect();
      setSocket(null);
      setOnlineUsers([]);
    };
  }, [user]);

  return (
    <SocketContext.Provider value={{ socket, onlineUsers }}>
      {children}
    </SocketContext.Provider>
  );
}

// use this in components: const { socket, onlineUsers } = useSocket();
export function useSocket() {
  return useContext(SocketContext);
}
