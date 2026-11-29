import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { formatListTime, getChatName, getId, getOtherMember } from "../utils";
import Avatar from "./Avatar";

// name of a chat member from their id (used for "Riya: hello" in groups)
const getMemberName = (chat, userId) => {
  for (const member of chat.members) {
    if (member._id === userId) {
      return member.name;
    }
  }
  return "Someone";
};

function ChatList({ chats, selectedChat, onSelect }) {
  const { user } = useAuth();
  const { onlineUsers } = useSocket();

  return (
    <ul className="chat-list">
      {chats.map((chat) => {
        const name = getChatName(chat, user._id);

        // green dot only for one-to-one chats
        let isOnline = false;
        if (!chat.isGroup) {
          const other = getOtherMember(chat, user._id);
          if (other && onlineUsers.includes(other._id)) {
            isOnline = true;
          }
        }

        // preview of the last message
        let preview = "No messages yet";
        let time = "";
        if (chat.lastMessage) {
          const senderId = getId(chat.lastMessage.sender);
          preview = chat.lastMessage.content;
          if (senderId === user._id) {
            preview = "You: " + preview;
          } else if (chat.isGroup) {
            preview = getMemberName(chat, senderId) + ": " + preview;
          }
          time = formatListTime(chat.lastMessage.createdAt);
        }

        let itemClass = "chat-item";
        if (selectedChat && selectedChat._id === chat._id) {
          itemClass = itemClass + " active";
        }
        if (chat.unreadCount > 0) {
          itemClass = itemClass + " unread";
        }

        return (
          <li key={chat._id} className={itemClass} onClick={() => onSelect(chat)}>
            <Avatar name={name} isGroup={chat.isGroup} online={isOnline} />
            <div className="chat-item-text">
              <div className="chat-item-top">
                <span className="chat-name">{name}</span>
                <span className="chat-time">{time}</span>
              </div>
              <div className="chat-item-bottom">
                <span className="chat-preview">{preview}</span>
                {chat.unreadCount > 0 && <span className="badge">{chat.unreadCount}</span>}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default ChatList;
