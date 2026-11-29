import { Link } from "react-router-dom";
import Icon from "./Icon";

// shared look for the login and register pages:
// green panel on the left, the form (children) on the right
function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <div className="auth-side">
        <Link to="/" className="brand light">
          <span className="brand-icon">
            <Icon name="chat" size={18} />
          </span>
          ChatBuddy
        </Link>

        <div>
          <h2>Stay connected with your class.</h2>
          <ul className="auth-points">
            <li>
              <Icon name="check" size={18} /> Private and group chats
            </li>
            <li>
              <Icon name="check" size={18} /> Live messages and typing indicator
            </li>
            <li>
              <Icon name="check" size={18} /> Seen ticks and online status
            </li>
            <li>
              <Icon name="check" size={18} /> Star and search your messages
            </li>
          </ul>
        </div>

        <p className="auth-side-footer">BSc MERN capstone project</p>
      </div>

      <div className="auth-main">
        <div className="auth-box">
          <Link to="/" className="back-home">
            <Icon name="back" size={16} /> Back to home
          </Link>
          <h1>{title}</h1>
          <p className="auth-subtitle">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

export default AuthLayout;
