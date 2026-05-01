import { Navigate } from "react-router-dom";
import { useAuth } from "./auth/AuthProvider";

const ProtectedRoute = ({ children }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) return null; // wait

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;