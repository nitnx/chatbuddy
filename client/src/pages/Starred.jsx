import { useEffect, useState } from "react";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext";
import { formatDateTime, getChatName } from "../utils";
import Avatar from "../components/Avatar";
import Icon from "../components/Icon";

function Starred() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadStarred = async () => {
      try {
        const data = await apiRequest("/api/messages/starred");
        setMessages(data.messages);
      } catch (err) {
        setError(err.message);
      }
      setLoading(false);
    };
    loadStarred();
  }, []);

  // unstar and remove from this page
  const unstar = async (messageId) => {
    try {
      await apiRequest("/api/messages/" + messageId + "/star", "PUT");
      setMessages(messages.filter((m) => m._id !== messageId));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h2>Starred messages</h2>
        <p>Messages you saved with the star. Only you can see this list.</p>
      </div>

      {loading && <p className="info">Loading...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && messages.length === 0 && (
        <p className="info empty-box">No starred messages yet. Hover a message in a chat and click the star.</p>
      )}

      <ul className="starred-list">
        {messages.map((message) => (
          <li key={message._id} className="starred-item">
            <div className="starred-top">
              <span className="starred-badge">
                <Icon name="star" size={16} />
              </span>
              <Avatar name={message.sender.name} small={true} />
              <div className="starred-from">
                <b>{message.sender.name}</b>
                <span className="chat-time">
                  in {message.chat ? getChatName(message.chat, user._id) : "deleted chat"} ·{" "}
                  {formatDateTime(message.createdAt)}
                </span>
              </div>
            </div>
            <p className="starred-text">{message.content}</p>
            <button className="btn btn-light" onClick={() => unstar(message._id)}>
              <Icon name="starOutline" size={16} /> Unstar
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default Starred;
