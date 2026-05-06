import React from "react";
import { useAuth } from "../components/auth/AuthProvider";

const Profile = () => {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <div className="container mt-3">
      <h4>My Profile</h4>

      <p><b>ID:</b> {user.id}</p>
      <p><b>Name:</b> {user.username}</p>
      <p><b>Email:</b> {user.email}</p>
      <p><b>Role:</b> {user.role}</p>
    </div>
  );
};

export default Profile;