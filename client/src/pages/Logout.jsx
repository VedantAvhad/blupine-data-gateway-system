import { useEffect } from "react";

export const Logout = () => {
  useEffect(() => {
    localStorage.removeItem("token");
    setToken(null);
  }, []);

  return null;
};