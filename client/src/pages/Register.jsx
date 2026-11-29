import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthLayout from "../components/AuthLayout";

function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  // controlled form fields
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) {
    return <Navigate to="/chats" />;
  }

  // returns an error message, or "" if the form is ok
  const validate = () => {
    if (name.trim().length < 2) {
      return "Name must be at least 2 characters";
    }
    // only small letters, numbers and _ (3 to 20 characters)
    if (!/^[a-z0-9_]{3,20}$/.test(username)) {
      return "User ID must be 3-20 characters: letters, numbers or _";
    }
    if (!email.includes("@") || !email.includes(".")) {
      return "Please enter a valid email";
    }
    if (password.length < 6) {
      return "Password must be at least 6 characters";
    }
    if (password !== confirmPassword) {
      return "Passwords do not match";
    }
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const message = validate();
    setError(message);
    if (message) {
      return;
    }

    setLoading(true);
    try {
      await register(name.trim(), username, email.trim(), password);
      navigate("/chats");
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  // text type when "Show" is clicked
  let passwordType = "password";
  if (showPassword) {
    passwordType = "text";
  }

  return (
    <AuthLayout title="Create your account" subtitle="It takes less than a minute.">
      <form className="auth-form" onSubmit={handleSubmit}>
        <label>Name</label>
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />

        <label>User ID</label>
        <div className="id-input">
          <span>@</span>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase().trim())}
            placeholder="nitin_07"
            maxLength={20}
          />
        </div>
        <p className="field-hint">Friends type this ID to start a chat with you.</p>

        <label>Email</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />

        <label>Password</label>
        <div className="password-box">
          <input
            type={passwordType}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
          />
          <button type="button" className="show-btn" onClick={() => setShowPassword(!showPassword)}>
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>

        <label>Confirm password</label>
        <input
          type={passwordType}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Type password again"
        />

        {error && <p className="error">{error}</p>}

        <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
          {loading ? "Creating account..." : "Create account"}
        </button>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default Register;
