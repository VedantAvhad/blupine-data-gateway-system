// src/pages/DevicesPage.jsx

import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

const DevicesPage = () => {
  const API = import.meta.env.VITE_API_URL;

  const [params] = useSearchParams();
  const makeId = params.get("makeId"); // ⚠️ still here, but backend uses modelId

  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(false); // 🔥 NEW
  const [error, setError] = useState(""); // 🔥 NEW
  const [editingId, setEditingId] = useState(null); // 🔥 NEW

  const [form, setForm] = useState({
    name: "",
    modelId: "", // 🔥 FIX: backend uses modelId
    plantId: "", // 🔥 REQUIRED
    ip: "",
    port: 502,
    slaveId: "",
  });

  /* ================= FETCH ================= */
  const fetchDevices = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API}/api/devices`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      const data = await res.json();

      const deviceList = Array.isArray(data)
        ? data
        : data.data || [];

      setDevices(deviceList);
    } catch (err) {
      setError("Failed to load devices");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDevices();
  }, []);

  /* ================= VALIDATION ================= */
  const isValidIP = (ip) =>
    /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/.test(ip);

  const validateForm = () => {
    if (!form.name || !form.modelId || !form.plantId || !form.ip || !form.slaveId) {
      return "All fields are required";
    }

    if (!isValidIP(form.ip)) return "Invalid IP";

    if (form.port < 1 || form.port > 65535) return "Invalid port";

    if (form.slaveId < 1 || form.slaveId > 255) return "Invalid slave ID";

    return null;
  };

  /* ================= HANDLE ================= */
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const resetForm = () => {
    setForm({
      name: "",
      modelId: "",
      plantId: "",
      ip: "",
      port: 502,
      slaveId: "",
    });
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setError("");

      const method = editingId ? "PUT" : "POST";
      const url = editingId
        ? `${API}/api/devices/${editingId}`
        : `${API}/api/devices`;

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Operation failed");
        return;
      }

      resetForm();
      fetchDevices();

    } catch (err) {
      setError("Request failed");
    }
  };

  /* ================= EDIT ================= */
  const handleEdit = (device) => {
    setForm({
      name: device.name,
      modelId: device.model_id,
      plantId: device.plant_id,
      ip: device.ip,
      port: device.port,
      slaveId: device.slave_id,
    });

    setEditingId(device.id);
  };

  /* ================= DELETE ================= */
  const handleDelete = async (id) => {
    if (!confirm("Delete this device?")) return;

    await fetch(`${API}/api/devices/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });

    fetchDevices();
  };

  return (
    <div className="container mt-4">
      <h2>Devices</h2>

      {/* ERROR */}
      {error && <div className="alert alert-danger">{error}</div>}

      {/* ================= FORM ================= */}
      <form className="card p-3 mb-4" onSubmit={handleSubmit}>
        <div className="row g-2">

          <div className="col-md-2">
            <input
              name="name"
              value={form.name}
              placeholder="Device Name"
              className="form-control"
              onChange={handleChange}
              required
            />
          </div>

          <div className="col-md-2">
            <input
              name="modelId"
              value={form.modelId}
              placeholder="Model ID"
              className="form-control"
              onChange={handleChange}
              required
            />
          </div>

          <div className="col-md-2">
            <input
              name="plantId"
              value={form.plantId}
              placeholder="Plant ID"
              className="form-control"
              onChange={handleChange}
              required
            />
          </div>

          <div className="col-md-2">
            <input
              name="ip"
              value={form.ip}
              placeholder="IP"
              className="form-control"
              onChange={handleChange}
              required
            />
          </div>

          <div className="col-md-1">
            <input
              name="port"
              type="number"
              value={form.port}
              className="form-control"
              onChange={handleChange}
            />
          </div>

          <div className="col-md-1">
            <input
              name="slaveId"
              value={form.slaveId}
              placeholder="Slave ID"
              className="form-control"
              onChange={handleChange}
              required
            />
          </div>

          <div className="col-md-2 d-flex gap-2">
            <button className="btn btn-primary w-100">
              {editingId ? "Update" : "Add"}
            </button>

            {editingId && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>

        </div>
      </form>

      {/* ================= LIST ================= */}
      <div className="card p-3">
        <h5>Device List</h5>

        {loading ? (
          <p>Loading...</p>
        ) : devices.length === 0 ? (
          <p className="text-muted">No devices</p>
        ) : (
          <table className="table table-sm">
            <thead>
              <tr>
                <th>Name</th>
                <th>IP</th>
                <th>Port</th>
                <th>Slave</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {devices.map((d) => (
                <tr key={d.id}>
                  <td>{d.name}</td>
                  <td>{d.ip}</td>
                  <td>{d.port}</td>
                  <td>{d.slave_id}</td>
                  <td className="d-flex gap-2">
                    <button
                      className="btn btn-sm btn-warning"
                      onClick={() => handleEdit(d)}
                    >
                      Edit
                    </button>

                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDelete(d.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default DevicesPage;