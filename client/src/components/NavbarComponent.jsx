// src/components/NavbarComponent.jsx

import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../components/auth/AuthProvider";
import "./Navbar.css";

export const AppNavbar = () => {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();

  if (isLoading) return null;

  const username = user?.username || "Guest";
  const firstLetter = username.charAt(0).toUpperCase();

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-dark">
      <div className="container">

        {/* BRAND */}
        <Link className="navbar-brand" to="/">
          Data Gateway
        </Link>

        {/* TOGGLE */}
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarNav"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="navbarNav">

          {/* LEFT LINKS */}
          <ul className="navbar-nav me-auto">

            <li className="nav-item">
              <NavLink className="nav-link" to="/">
                Home
              </NavLink>
            </li>

            {user && (
              <li className="nav-item">
                <NavLink className="nav-link" to="/config">
                  Config
                </NavLink>
              </li>
            )}

          </ul>

          {/* RIGHT SIDE */}
          <div className="d-flex align-items-center gap-3">

            {/* NOT LOGGED IN → ONLY LOGIN */}
            {!user && (
              <Link to="/login" className="btn btn-outline-light btn-sm">
                Login
              </Link>
            )}

            {/* LOGGED IN */}
            {user && (
              <div className="dropdown">
                <button
                  className="btn btn-secondary dropdown-toggle rounded-circle"
                  type="button"
                  data-bs-toggle="dropdown"
                >
                  {firstLetter}
                </button>

                <ul className="dropdown-menu dropdown-menu-end">

                  <li className="dropdown-item-text">
                    Signed in as <strong>{username}</strong>
                  </li>

                  <li><hr className="dropdown-divider" /></li>
                  {user?.role === "ADMIN" && (
                    <Link className="dropdown-item" to="/admin">
                      Admin Dashboard
                    </Link>
                  )}

                  <Link className="dropdown-item" to="/profile">
                    Profile
                  </Link>

                  <li>
                    <Link className="dropdown-item" to="/">
                      Home
                    </Link>
                  </li>

                  <li>
                    <Link className="dropdown-item" to="/config">
                      Config
                    </Link>
                  </li>

                  <li><hr className="dropdown-divider" /></li>

                  <li>
                    <button className="dropdown-item" onClick={handleLogout}>
                      Logout
                    </button>
                  </li>

                </ul>
              </div>
            )}

          </div>
        </div>
      </div>
    </nav>
  );
};