import { useState } from "react";
import { apiRequest } from "../api";
import { useSocket } from "../context/SocketContext";
import Avatar from "./Avatar";
import Icon from "./Icon";

// "@Riya " becomes "riya"
const cleanId = (text) => {
  let id = text.trim().toLowerCase();
  if (id.startsWith("@")) {
    id = id.substring(1);
  }
  return id;
};

// panel to start a one-to-one chat or create a group, using user IDs
function NewChat({ onChatCreated }) {
  const { onlineUsers } = useSocket();

  const [isGroup, setIsGroup] = useState(false);
  const [idText, setIdText] = useState("");
  const [foundUser, setFoundUser] = useState(null); // one-to-one: the user we found
  const [members, setMembers] = useState([]); // group: users added so far
  const [groupName, setGroupName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // change between "New chat" and "New group"
  const switchTab = (group) => {
    setIsGroup(group);
    setIdText("");
    setFoundUser(null);
    setError("");
  };

  // find a user by ID (Enter or the Find/Add button)
  const handleFind = async (e) => {
    e.preventDefault();
    setError("");
    setFoundUser(null);

    const id = cleanId(idText);
    if (!id) {
      setError("Type a user ID first");
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest("/api/users/find/" + encodeURIComponent(id));

      if (isGroup) {
        // add to the member list only once
        let alreadyAdded = false;
        for (const member of members) {
          if (member._id === data.user._id) {
            alreadyAdded = true;
          }
        }
        if (alreadyAdded) {
          setError("@" + id + " is already added");
        } else {
          setMembers([...members, data.user]);
        }
        setIdText("");
      } else {
        setFoundUser(data.user);
      }
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  // one-to-one: open a chat with the user we found
  const startChat = async () => {
    setError("");
    try {
      const data = await apiRequest("/api/chats", "POST", { userId: foundUser._id });
      onChatCreated(data.chat);
    } catch (err) {
      setError(err.message);
    }
  };

  const removeMember = (userId) => {
    setMembers(members.filter((m) => m._id !== userId));
  };

  const createGroup = async (e) => {
    e.preventDefault();
    setError("");

    // simple validation
    if (!groupName.trim()) {
      setError("Please enter a group name");
      return;
    }
    if (members.length < 1) {
      setError("Add at least 1 member by their user ID");
      return;
    }

    // the api needs only the ids
    const memberIds = [];
    for (const member of members) {
      memberIds.push(member._id);
    }

    try {
      const data = await apiRequest("/api/chats/group", "POST", { name: groupName.trim(), members: memberIds });
      onChatCreated(data.chat);
    } catch (err) {
      setError(err.message);
    }
  };

  // text on the find button
  let findButtonText = "Find";
  if (isGroup) {
    findButtonText = "Add";
  }
  if (loading) {
    findButtonText = "...";
  }

  return (
    <div className="new-chat">
      <div className="tabs">
        <button className={!isGroup ? "tab active" : "tab"} onClick={() => switchTab(false)}>
          New chat
        </button>
        <button className={isGroup ? "tab active" : "tab"} onClick={() => switchTab(true)}>
          New group
        </button>
      </div>

      <p className="new-chat-hint">
        {isGroup ? "Add members one by one using their user ID." : "Ask your friend for their user ID and type it here."}
      </p>

      <form className="find-form" onSubmit={handleFind}>
        <div className="id-input">
          <span>@</span>
          <input type="text" value={idText} onChange={(e) => setIdText(e.target.value)} placeholder="user id" />
        </div>
        <button type="submit" className="small-btn" disabled={loading}>
          {findButtonText}
        </button>
      </form>

      {error && <p className="error">{error}</p>}

      {/* one-to-one: show the user we found */}
      {!isGroup && foundUser && (
        <div className="found-user">
          <Avatar name={foundUser.name} small={true} online={onlineUsers.includes(foundUser._id)} />
          <div className="found-user-text">
            <b>{foundUser.name}</b>
            <span>@{foundUser.username}</span>
          </div>
          <button className="small-btn" onClick={startChat}>
            Message
          </button>
        </div>
      )}

      {/* group: list of added members and the group name */}
      {isGroup && (
        <>
          {members.length > 0 && (
            <div className="chips">
              {members.map((member) => (
                <span key={member._id} className="chip">
                  {member.name}
                  <button type="button" onClick={() => removeMember(member._id)} title="Remove">
                    <Icon name="close" size={14} />
                  </button>
                </span>
              ))}
            </div>
          )}

          <form onSubmit={createGroup} className="group-form">
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Group name"
              maxLength={40}
            />
            <button type="submit" className="small-btn">
              Create group ({members.length})
            </button>
          </form>
        </>
      )}
    </div>
  );
}

export default NewChat;
