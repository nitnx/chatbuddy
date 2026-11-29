import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// shows the page only if the user is logged in
// if adminOnly is true, the user must also be an admin
function ProtectedRoute({ children, adminOnly }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <p className="center-message">Loading...</p>;
  }
  if (!user) {
    return <Navigate to="/login" />;
  }
  if (adminOnly && user.role !== "admin") {
    return <Navigate to="/chats" />;
  }
  return children;
}

export default ProtectedRoute;
