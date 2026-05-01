// src/pages/HomePage.jsx

import React, { useEffect, useState } from "react";
import { Container, Row, Col, Card, Button } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import "./HomePage.css";

const HomePage = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState("User");

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) return;

    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      setUsername(payload.username || "User");
    } catch (err) {
      console.error("Invalid token:", err);
    }
  }, []);

  return (
    <div className="home-container">
      <Container fluid="lg">
        
        {/* ================= HEADER ================= */}
        <Row className="align-items-center mb-4">
          <Col>
            <h1 className="home-title">Hello {username} 👋</h1>
            <p className="home-subtitle">
              Data Gateway System for device configuration and monitoring
            </p>
          </Col>
        </Row>

        {/* ================= MODULE CARDS ================= */}
        <Row className="g-4">
          
          {/* CONFIG MODULE */}
          <Col xs={12} md={6} lg={4}>
            <Card className="home-card shadow-sm h-100">
              <Card.Body className="text-center">
                <Card.Title>Device Configuration</Card.Title>
                <Card.Text>
                  Create device types, makes, and registers for inverters
                </Card.Text>

                <Button
                  variant="primary"
                  onClick={() => navigate("/config")}
                >
                  Go to Config
                </Button>
              </Card.Body>
            </Card>
          </Col>

          {/* LIVE DATA */}
          <Col xs={12} md={6} lg={4}>
            <Card className="home-card shadow-sm h-100">
              <Card.Body className="text-center">
                <Card.Title>Live Data</Card.Title>
                <Card.Text>
                  View real-time inverter data
                </Card.Text>

                <Button
                  variant="success"
                  onClick={() => navigate("/live")}
                >
                  Go to Live
                </Button>
              </Card.Body>
            </Card>
          </Col>

          {/* FUTURE: EVENTS */}
          <Col xs={12} md={6} lg={4}>
            <Card className="home-card shadow-sm h-100 disabled-card">
              <Card.Body className="text-center">
                <Card.Title>Events & Alerts</Card.Title>
                <Card.Text>
                  Monitor faults and alarms (coming soon)
                </Card.Text>

                <Button
                  variant="danger"
                  onClick={() => navigate("/events")}
                >
                  Go to Events
                </Button>
              </Card.Body>
            </Card>
          </Col>

        </Row>

        {/* ================= FOOT NOTE ================= */}
        <Row className="mt-5">
          <Col className="text-center text-muted">
            <small>
              System will expand to live monitoring, storage, and analytics
            </small>
          </Col>
        </Row>

      </Container>
    </div>
  );
};

export default HomePage;