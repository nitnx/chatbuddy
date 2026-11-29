import { useEffect, useRef, useState } from "react";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { formatDay, formatTime, getChatName, getId, getOtherMember } from "../utils";
import Avatar from "./Avatar";
import Icon from "./Icon";

function ChatWindow({ chat, onBack }) {
  const { user } = useAuth();
  const { socket, onlineUsers } = useSocket();

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [typingName, setTypingName] = useState("");

  // search inside this chat
  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults] = useState(null); // null = not searching
  const [searchError, setSearchError] = useState("");
  const [showSearch, setShowSearch] = useState(false);

  const bottomRef = useRef(null);
  const typingTimer = useRef(null);
  const isTyping = useRef(false);

  // tell the server I have seen the messages of this chat
  const markAsSeen = async () => {
    try {
      await apiRequest("/api/messages/chat/" + chat._id + "/seen", "PUT");
    } catch (err) {
      console.log("Could not mark as seen: " + err.message);
    }
  };

  // load old messages when the chat opens
  useEffect(() => {
    const loadMessages = async () => {
      try {
        const data = await apiRequest("/api/messages/chat/" + chat._id);
        setMessages(data.messages);
        markAsSeen();
      } catch (err) {
        setError(err.message);
      }
      setLoading(false);
    };
    loadMessages();
  }, [chat._id]);

  // live events for this chat
  useEffect(() => {
    if (!socket) {
      return;
    }

    const handleNewMessage = (message) => {
      if (getId(message.chat) !== chat._id) {
        return;
      }
      setMessages((oldMessages) => addMessageIfMissing(oldMessages, message));

      // chat is open, so a message from someone else is seen right away
      if (message.sender._id !== user._id) {
        markAsSeen();
        setTypingName("");
      }
    };

    // someone opened the chat: add them to seenBy of the messages they did not send
    const handleSeen = (data) => {
      if (data.chatId !== chat._id) {
        return;
      }
      setMessages((oldMessages) =>
        oldMessages.map((message) => {
          if (message.sender._id === data.userId || message.seenBy.includes(data.userId)) {
            return message;
          }
          return { ...message, seenBy: [...message.seenBy, data.userId] };
        })
      );
    };

    const handleTyping = (data) => {
      if (data.chatId === chat._id) {
        setTypingName(data.name);
      }
    };

    const handleStopTyping = (data) => {
      if (data.chatId === chat._id) {
        setTypingName("");
      }
    };

    socket.on("newMessage", handleNewMessage);
    socket.on("messagesSeen", handleSeen);
    socket.on("typing", handleTyping);
    socket.on("stopTyping", handleStopTyping);

    return () => {
      socket.off("newMessage", handleNewMessage);
      socket.off("messagesSeen", handleSeen);
      socket.off("typing", handleTyping);
      socket.off("stopTyping", handleStopTyping);
    };
  }, [socket, chat._id]);

  // scroll down when a new message comes
  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView();
    }
  }, [messages]);

  // stop the typing timer when the chat closes
  useEffect(() => {
    return () => clearTimeout(typingTimer.current);
  }, []);

  const stopTyping = () => {
    if (isTyping.current && socket) {
      socket.emit("stopTyping", { chatId: chat._id });
    }
    isTyping.current = false;
  };

  // send "typing" once, and "stopTyping" after 1.5 seconds of no typing
  const handleTextChange = (e) => {
    setText(e.target.value);
    if (!socket) {
      return;
    }
    if (!isTyping.current) {
      isTyping.current = true;
      socket.emit("typing", { chatId: chat._id });
    }
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(stopTyping, 1500);
  };

  // pressing Enter in the input submits this form
  const handleSend = async (e) => {
    e.preventDefault();
    const content = text.trim();
    if (!content) {
      return;
    }

    setText("");
    clearTimeout(typingTimer.current);
    stopTyping();

    try {
      const data = await apiRequest("/api/messages/chat/" + chat._id, "POST", { content: content });
      setMessages((oldMessages) => addMessageIfMissing(oldMessages, data.message));
      setError("");
    } catch (err) {
      setError(err.message);
      setText(content); // give the text back so it is not lost
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    setSearchError("");
    if (!searchText.trim()) {
      setSearchError("Type a word to search");
      return;
    }
    try {
      const data = await apiRequest("/api/messages/chat/" + chat._id + "/search?q=" + encodeURIComponent(searchText));
      setSearchResults(data.messages);
    } catch (err) {
      setSearchError(err.message);
    }
  };

  const clearSearch = () => {
    setSearchText("");
    setSearchResults(null);
    setSearchError("");
  };

  // star or unstar, then update the message in both lists
  const toggleStar = async (messageId) => {
    try {
      const data = await apiRequest("/api/messages/" + messageId + "/star", "PUT");
      const newStarredBy = data.message.starredBy;
      const update = (list) =>
        list.map((m) => {
          if (m._id === messageId) {
            return { ...m, starredBy: newStarredBy };
          }
          return m;
        });
      setMessages(update);
      if (searchResults) {
        setSearchResults(update(searchResults));
      }
    } catch (err) {
      setError(err.message);
    }
  };


  // ✓ = sent, ✓✓ (blue) = seen by every other member
  const getTick = (message) => {
    const othersCount = chat.members.length - 1;
    if (message.seenBy.length >= othersCount) {
      return (
        <span className="tick seen" title="Seen">
          <Icon name="doneAll" size={16} />
        </span>
      );
    }
    return (
      <span className="tick" title="Sent">
        <Icon name="check" size={16} />
      </span>
    );
  };

  // text under the chat name in the header
  let status = "";
  if (typingName) {
    status = typingName + " is typing...";
  } else if (chat.isGroup) {
    status = chat.members.map((m) => m.name).join(", ");
  } else {
    const other = getOtherMember(chat, user._id);
    if (other && onlineUsers.includes(other._id)) {
      status = "online";
    } else {
      status = "offline";
    }
    // also show their user ID, example: "online · @riya"
    if (other && other.username) {
      status = status + " · @" + other.username;
    }
  }

  const name = getChatName(chat, user._id);

  // show search results instead of all messages while searching
  let shownMessages = messages;
  if (searchResults) {
    shownMessages = searchResults;
  }

  // open or close the search bar
  const toggleSearch = () => {
    if (showSearch) {
      clearSearch();
    }
    setShowSearch(!showSearch);
  };

  // remember the day of the previous message, to show a date line when the day changes
  let lastDay = "";

  return (
    <div className="chat-window">
      <div className="chat-header">
        <button className="icon-btn back-btn" onClick={onBack} title="Back">
          <Icon name="back" />
        </button>
        <Avatar name={name} isGroup={chat.isGroup} />
        <div className="chat-header-text">
          <div className="chat-name">{name}</div>
          <div className={typingName ? "chat-status typing" : "chat-status"}>{status}</div>
        </div>
        <button className="icon-btn search-toggle" onClick={toggleSearch} title="Search in this chat">
          <Icon name={showSearch ? "close" : "search"} />
        </button>
      </div>

      {showSearch && (
        <form className="search-bar" onSubmit={handleSearch}>
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search words in this chat"
            autoFocus
          />
          <button type="submit" className="small-btn">
            Search
          </button>
          {searchResults && (
            <button type="button" className="small-btn grey" onClick={clearSearch}>
              Clear
            </button>
          )}
        </form>
      )}
      {searchError && <p className="error">{searchError}</p>}

      <div className="messages">
        {loading && <p className="info">Loading messages...</p>}
        {searchResults && (
          <p className="search-info">
            {searchResults.length} result(s) for "{searchText}"
          </p>
        )}
        {!loading && !searchResults && messages.length === 0 && <p className="info">No messages yet. Say hi!</p>}

        {shownMessages.map((message) => {
          const isMine = message.sender._id === user._id;
          const isStarred = message.starredBy.includes(user._id);

          // date line like "Today" when a new day starts
          const day = formatDay(message.createdAt);
          let showDay = false;
          if (day !== lastDay) {
            showDay = true;
            lastDay = day;
          }

          return (
            <div key={message._id} className={isMine ? "message-row mine" : "message-row"}>
              {showDay && <div className="day-line">{day}</div>}
              <div className={isMine ? "bubble mine" : "bubble"}>
                {/* show sender name in groups */}
                {chat.isGroup && !isMine && <div className="bubble-sender">{message.sender.name}</div>}
                <div className="bubble-text">{message.content}</div>
                <div className="bubble-info">
                  <button
                    className={isStarred ? "star-btn starred" : "star-btn"}
                    onClick={() => toggleStar(message._id)}
                    title={isStarred ? "Unstar" : "Star"}
                  >
                    <Icon name={isStarred ? "star" : "starOutline"} size={14} />
                  </button>
                  <span>{formatTime(message.createdAt)}</span>
                  {isMine && getTick(message)}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef}></div>
      </div>

      {error && <p className="error">{error}</p>}

      <form className="message-form" onSubmit={handleSend}>
        <input type="text" value={text} onChange={handleTextChange} placeholder="Type a message" maxLength={1000} />
        <button type="submit" className="send-btn" disabled={!text.trim()} title="Send">
          <Icon name="send" size={20} />
        </button>
      </form>
    </div>
  );
}

// add a message only once (it can come from the api and from the socket)
const addMessageIfMissing = (messages, newMessage) => {
  for (const message of messages) {
    if (message._id === newMessage._id) {
      return messages;
    }
  }
  return [...messages, newMessage];
};

export default ChatWindow;
