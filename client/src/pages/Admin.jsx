import { useEffect, useState } from "react";
import { apiRequest } from "../api";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { formatDateTime } from "../utils";
import Avatar from "../components/Avatar";

function Admin() {
  const { user } = useAuth();
  const { onlineUsers } = useSocket();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const loadUsers = async () => {
      try {
        const data = await apiRequest("/api/admin/users");
        setUsers(data.users);
      } catch (err) {
        setError(err.message);
      }
      setLoading(false);
    };
    loadUsers();
  }, []);

  // numbers for the summary cards
  const countOnline = () => {
    let count = 0;
    for (const u of users) {
      if (onlineUsers.includes(u._id)) {
        count = count + 1;
      }
    }
    return count;
  };

  const countAdmins = () => {
    let count = 0;
    for (const u of users) {
      if (u.role === "admin") {
        count = count + 1;
      }
    }
    return count;
  };

  const deleteUser = async (u) => {
    if (!window.confirm("Delete " + u.name + "? Their private chats will also be deleted.")) {
      return;
    }
    setError("");
    try {
      const data = await apiRequest("/api/admin/users/" + u._id, "DELETE");
      setUsers(users.filter((item) => item._id !== u._id));
      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h2>Admin dashboard</h2>
        <p>All registered users. Only admins can open this page.</p>
      </div>

      {/* small summary cards */}
      <div className="stats">
        <div className="stat-card">
          <span className="stat-number">{users.length}</span>
          <span>Total users</span>
        </div>
        <div className="stat-card">
          <span className="stat-number">{countOnline()}</span>
          <span>Online now</span>
        </div>
        <div className="stat-card">
          <span className="stat-number">{countAdmins()}</span>
          <span>Admins</span>
        </div>
      </div>

      {loading && <p className="info">Loading users...</p>}
      {error && <p className="error">{error}</p>}
      {message && <p className="success">{message}</p>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>User ID</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Joined</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td>
                  <div className="table-user">
                    <Avatar name={u.name} small={true} online={onlineUsers.includes(u._id)} />
                    {u.name}
                  </div>
                </td>
                <td className="muted-cell">@{u.username}</td>
                <td>{u.email}</td>
                <td>
                  <span className={"role-pill " + u.role}>{u.role}</span>
                </td>
                <td>{onlineUsers.includes(u._id) ? <span className="online-text">online</span> : "offline"}</td>
                <td>{formatDateTime(u.createdAt)}</td>
                <td>
                  {u._id !== user._id && (
                    <button className="btn btn-danger" onClick={() => deleteUser(u)}>
                      Delete
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Admin;
