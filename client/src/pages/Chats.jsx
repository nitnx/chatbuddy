import { useEffect, useState } from "react";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { getChatName, getId } from "../utils";
import ChatList from "../components/ChatList";
import ChatWindow from "../components/ChatWindow";
import NewChat from "../components/NewChat";
import Icon from "../components/Icon";

function Chats() {
  const { user } = useAuth();
  const { socket } = useSocket();

  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [showNewChat, setShowNewChat] = useState(false);
  const [filterText, setFilterText] = useState("");
  const [copied, setCopied] = useState(false);

  // copy "@nitin" so it can be pasted in another app
  const copyMyId = async () => {
    try {
      await navigator.clipboard.writeText("@" + user.username);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (err) {
      console.log("Could not copy: " + err.message);
    }
  };
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // load my chats (with unread counts) when the page opens
  useEffect(() => {
    const loadChats = async () => {
      try {
        const data = await apiRequest("/api/chats");
        setChats(data.chats);
      } catch (err) {
        setError(err.message);
      }
      setLoading(false);
    };
    loadChats();
  }, []);

  // live updates for the chat list
  useEffect(() => {
    if (!socket) {
      return;
    }

    // new message: update last message, unread count and move chat to top
    const handleNewMessage = (message) => {
      setChats((oldChats) => {
        const chatId = getId(message.chat);
        let changedChat = null;
        const otherChats = [];

        for (const chat of oldChats) {
          if (chat._id === chatId) {
            changedChat = { ...chat, lastMessage: message };
            const isOpen = selectedChat && selectedChat._id === chatId;
            const isMine = message.sender._id === user._id;
            if (!isOpen && !isMine) {
              changedChat.unreadCount = chat.unreadCount + 1;
            }
          } else {
            otherChats.push(chat);
          }
        }

        if (!changedChat) {
          return oldChats;
        }
        return [changedChat, ...otherChats];
      });
    };

    // someone started a chat with me or added me to a group
    const handleNewChat = (chat) => {
      socket.emit("joinChat", chat._id);
      setChats((oldChats) => addChatIfMissing(oldChats, chat));
    };

    socket.on("newMessage", handleNewMessage);
    socket.on("newChat", handleNewChat);

    // remove listeners when this effect runs again
    return () => {
      socket.off("newMessage", handleNewMessage);
      socket.off("newChat", handleNewChat);
    };
  }, [socket, selectedChat, user]);

  // open a chat and clear its unread badge
  const openChat = (chat) => {
    setSelectedChat(chat);
    setShowNewChat(false);
    setChats((oldChats) =>
      oldChats.map((c) => {
        if (c._id === chat._id) {
          return { ...c, unreadCount: 0 };
        }
        return c;
      })
    );
  };

  // called by NewChat after a chat or group is created
  const handleChatCreated = (chat) => {
    if (socket) {
      socket.emit("joinChat", chat._id);
    }

    // use the copy from the list if we already have this chat
    let chatToOpen = chat;
    for (const c of chats) {
      if (c._id === chat._id) {
        chatToOpen = c;
      }
    }

    setChats((oldChats) => addChatIfMissing(oldChats, chat));
    openChat(chatToOpen);
  };

  // filter the chat list by the search box at the top
  const shownChats = chats.filter((chat) =>
    getChatName(chat, user._id).toLowerCase().includes(filterText.toLowerCase())
  );

  // class "chat-open" is used on mobile to show only the conversation
  let pageClass = "chats-page";
  if (selectedChat) {
    pageClass = "chats-page chat-open";
  }

  return (
    <div className={pageClass}>
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>Chats</h2>
          <button
            className={showNewChat ? "icon-btn new-chat-btn active" : "icon-btn new-chat-btn"}
            onClick={() => setShowNewChat(!showNewChat)}
            title={showNewChat ? "Close" : "New chat or group"}
          >
            <Icon name={showNewChat ? "close" : "add"} />
          </button>
        </div>

        {/* my own user ID, so I can share it with friends */}
        <div className="my-id">
          <span>
            Your ID: <b>@{user.username}</b>
          </span>
          <button className="copy-btn" onClick={copyMyId}>
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>

        {showNewChat && <NewChat onChatCreated={handleChatCreated} />}

        <div className="sidebar-search">
          <Icon name="search" size={18} />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Search chats"
          />
        </div>

        {loading && <p className="info">Loading chats...</p>}
        {error && <p className="error">{error}</p>}
        {!loading && !error && chats.length === 0 && <p className="info">No chats yet. Click + to start one.</p>}
        {chats.length > 0 && shownChats.length === 0 && <p className="info">No chat matches "{filterText}"</p>}

        <ChatList chats={shownChats} selectedChat={selectedChat} onSelect={openChat} />
      </aside>

      <main className="chat-area">
        {selectedChat ? (
          // key makes React create a fresh ChatWindow for each chat
          <ChatWindow key={selectedChat._id} chat={selectedChat} onBack={() => setSelectedChat(null)} />
        ) : (
          <div className="no-chat">
            <div className="no-chat-icon">
              <Icon name="chat" size={44} />
            </div>
            <h2>Welcome, {user.name}!</h2>
            <p>Pick a chat on the left, or click + to start a new one.</p>
            <p className="no-chat-tip">
              <Icon name="star" size={14} /> Tip: hover a message and click the star to save it.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

// add a chat to the top of the list if it is not there already
const addChatIfMissing = (chats, newChat) => {
  for (const chat of chats) {
    if (chat._id === newChat._id) {
      return chats;
    }
  }
  return [{ ...newChat, unreadCount: 0 }, ...chats];
};

export default Chats;
