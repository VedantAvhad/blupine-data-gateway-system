import React, { useEffect, useState } from "react";
import { Modal, Button, Form } from "react-bootstrap";
import { useAuth } from "../components/auth/AuthProvider";

const AdminDashboard = () => {
  const API = import.meta.env.VITE_API_URL;
  const token = localStorage.getItem("token");
  const { user } = useAuth();

  const [users, setUsers] = useState([]);
  const [editingUser, setEditingUser] = useState(null);
    const [formData, setFormData] = useState({
    username: "",
    email: "",
    role: "USER"
    });
    const [deleteUserId, setDeleteUserId] = useState(null);

  const fetchUsers = async () => {
    const res = await fetch(`${API}/api/auth/users`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const data = await res.json();
    setUsers(data.users || []);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const deleteUser = async (id) => {
    await fetch(`${API}/api/auth/users/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    fetchUsers();
  };

  const updateUser = async () => {
    await fetch(`${API}/api/auth/users/${editingUser.id}`, {
        method: "PUT",
        headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(formData)
    });

    setEditingUser(null);
    fetchUsers();
    };

  useEffect(() => {
    if (editingUser) {
        setFormData({
        username: editingUser.username,
        email: editingUser.email,
        role: editingUser.role
        });
    }
    }, [editingUser]);

  return (
    <div className="container mt-3">
      <h4>Admin Dashboard</h4>

      <Modal show={!!editingUser} onHide={() => setEditingUser(null)} centered>
        <Modal.Header closeButton>
            <Modal.Title>Edit User</Modal.Title>
        </Modal.Header>

        <Modal.Body>
            <Form>
            <Form.Group className="mb-2">
                <Form.Label>Username</Form.Label>
                <Form.Control
                type="text"
                value={formData.username}
                onChange={(e) =>
                    setFormData({ ...formData, username: e.target.value })
                }
                />
            </Form.Group>

            <Form.Group className="mb-2">
                <Form.Label>Email</Form.Label>
                <Form.Control
                type="email"
                value={formData.email}
                onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                }
                />
            </Form.Group>

            <Form.Group className="mb-2">
                <Form.Label>Role</Form.Label>
                <Form.Select
                value={formData.role}
                onChange={(e) =>
                    setFormData({ ...formData, role: e.target.value })
                }
                >
                <option value="USER">USER</option>
                <option value="ADMIN">ADMIN</option>
                </Form.Select>
            </Form.Group>
            </Form>
        </Modal.Body>

        <Modal.Footer>
            <Button variant="secondary" onClick={() => setEditingUser(null)}>
            Cancel
            </Button>

            <Button variant="success" onClick={updateUser}>
            Save Changes
            </Button>
        </Modal.Footer>
        </Modal>

      <table className="table table-bordered mt-3">
        <thead>
          <tr>
            <th>ID</th>
            <th>Username</th>
            <th>Email</th>
            <th>Role</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {users.map(u => (
            <tr key={u.id}>
              <td>{u.id}</td>
              <td>{u.username}</td>
              <td>{u.email}</td>
              <td>{u.role}</td>
              <td>
                <button
                    className="btn btn-warning btn-sm me-2"
                    disabled={!user || u.id === user.id || u.role === "ADMIN"}
                    onClick={() => setEditingUser(u)}
                >
                    Edit
                </button>

                <button
                    className="btn btn-danger btn-sm"
                    disabled={!user || u.id === user.id || u.role === "ADMIN"}
                    onClick={() => setDeleteUserId(u.id)}
                >
                    Delete
                </button>
               </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Modal show={!!deleteUserId} onHide={() => setDeleteUserId(null)} centered>
        <Modal.Header closeButton>
            <Modal.Title>Confirm Delete</Modal.Title>
        </Modal.Header>

        <Modal.Body>
            Are you sure you want to delete this user?
        </Modal.Body>

        <Modal.Footer>
            <Button variant="secondary" onClick={() => setDeleteUserId(null)}>
            Cancel
            </Button>

            <Button
            variant="danger"
            onClick={() => {
                deleteUser(deleteUserId);
                setDeleteUserId(null);
            }}
            >
            Delete
            </Button>
        </Modal.Footer>
        </Modal>
    </div>
  );
};

export default AdminDashboard;