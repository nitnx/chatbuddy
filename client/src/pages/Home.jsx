import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Icon from "../components/Icon";

// the cards in the "features" section
const FEATURES = [
  { icon: "bolt", title: "Real-time messages", text: "Messages arrive instantly with Socket.IO. No page refresh." },
  { icon: "group", title: "Chat by user ID", text: "Share your @ID with friends to chat one-to-one or make a group." },
  { icon: "doneAll", title: "Sent and seen ticks", text: "One tick when sent, blue double tick when your friend reads it." },
  { icon: "chat", title: "Online and typing", text: "See who is online right now and when someone is typing." },
  { icon: "star", title: "Starred and search", text: "Star important messages and search any word inside a chat." },
  { icon: "lock", title: "Safe login", text: "Passwords are hashed with bcrypt and login uses JWT tokens." },
];

function Home() {
  const { user } = useAuth();

  return (
    <div className="home">
      {/* top bar */}
      <header className="home-nav">
        <Link to="/" className="brand">
          <span className="brand-icon">
            <Icon name="chat" size={18} />
          </span>
          ChatBuddy
        </Link>
        <div className="home-nav-links">
          {user ? (
            <Link to="/chats" className="btn btn-primary">
              Open chats
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost">
                Log in
              </Link>
              <Link to="/register" className="btn btn-primary">
                Sign up
              </Link>
            </>
          )}
        </div>
      </header>

      {/* big title section */}
      <section className="hero">
        <div className="hero-text">
          <span className="pill">MERN + Socket.IO</span>
          <h1>
            Chat with your classmates, <span className="gradient-text">in real time.</span>
          </h1>
          <p>
            ChatBuddy is a simple WhatsApp-style app for private and group chats. See who is online, who is typing and
            when your message was read.
          </p>
          <div className="hero-buttons">
            {user ? (
              <Link to="/chats" className="btn btn-primary btn-big">
                Go to my chats
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn btn-primary btn-big">
                  Create free account
                </Link>
                <Link to="/login" className="btn btn-outline btn-big">
                  I have an account
                </Link>
              </>
            )}
          </div>
        </div>

        {/* a fake chat, only to show how the app looks */}
        <div className="hero-preview">
          <div className="preview-card">
            <div className="preview-header">
              <div className="avatar small" style={{ background: "#4db6ac" }}>
                <Icon name="group" size={18} />
              </div>
              <div>
                <div className="preview-title">BSc Project Team</div>
                <div className="preview-status">Riya is typing...</div>
              </div>
            </div>
            <div className="preview-body">
              <div className="preview-bubble">
                <b>Riya</b>
                Did everyone push their code? 👀
              </div>
              <div className="preview-bubble mine">
                Yes! The login page is done
                <span className="preview-meta">
                  10:42 <Icon name="doneAll" size={14} />
                </span>
              </div>
              <div className="preview-bubble">
                <b>Aman</b>
                Socket part works too 🚀
              </div>
              <div className="typing-dots">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* features section */}
      <section className="features">
        <h2>Everything you need to chat</h2>
        <div className="feature-grid">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="feature-card">
              <div className="feature-icon">
                <Icon name={feature.icon} size={22} />
              </div>
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="home-footer">ChatBuddy · BSc capstone project · MongoDB, Express, React, Node.js</footer>
    </div>
  );
}

export default Home;
