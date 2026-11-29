import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Avatar from "./Avatar";
import Icon from "./Icon";

// side bar with icons (left on computers, bottom on phones)
function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // no bar when logged out, and no bar on the home page
  if (!user || location.pathname === "/") {
    return null;
  }

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <nav className="rail">
      <Link to="/" className="rail-logo" title="Home">
        <Icon name="chat" size={22} />
      </Link>

      <NavLink to="/chats" className="rail-link" title="Chats">
        <Icon name="chat" />
        <span>Chats</span>
      </NavLink>
      <NavLink to="/starred" className="rail-link" title="Starred messages">
        <Icon name="star" />
        <span>Starred</span>
      </NavLink>
      {user.role === "admin" && (
        <NavLink to="/admin" className="rail-link" title="Admin">
          <Icon name="shield" />
          <span>Admin</span>
        </NavLink>
      )}

      <div className="rail-bottom">
        <div className="rail-user" title={user.name + " (" + user.email + ")"}>
          <Avatar name={user.name} small={true} />
        </div>
        <button className="rail-link logout-btn" onClick={handleLogout} title="Logout">
          <Icon name="logout" />
          <span>Logout</span>
        </button>
      </div>
    </nav>
  );
}

export default Navbar;
