
import { useEffect, useState } from "react";
import Navbar from "../components/dashboard/Navbar";
import "./AdminDashboard.css";

function getStoredUser() {
  try {
    return JSON.parse(sessionStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

function AdminDashboard() {
  const [user] = useState(getStoredUser);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const API_BASE = "";

  async function loadUsers() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_BASE}/users`, {
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Unable to load users.");
      }

      setUsers(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function updateUser(userId, endpoint, body, successMessage) {
    try {
      setError("");
      setMessage("");

      const response = await fetch(`${API_BASE}/users/${userId}/${endpoint}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Unable to update user.");
      }

      setUsers((currentUsers) =>
        currentUsers.map((item) =>
          item._id === userId ? data.user : item
        )
      );

      setMessage(successMessage);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(userId) {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this account?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      const response = await fetch(`${API_BASE}/users/${userId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Unable to delete user.");
      }

      setUsers((currentUsers) =>
        currentUsers.filter((item) => item._id !== userId)
      );

      setMessage("User successfully deleted.");
    } catch (err) {
      setError(err.message);
    }
  }

  function handleLogout() {
    sessionStorage.removeItem("user");
    sessionStorage.removeItem("token");
    window.location.href = "/";
  }

  if (!user || user.role !== "admin") {
    return <p>Access denied.</p>;
  }

  return (
    <main className="admin-page">
      <Navbar user={user} onLogout={handleLogout} />

      <section className="admin-content">
        <div className="admin-heading">
          <p className="admin-eyebrow">ADMINISTRATION</p>
          <h1>User Management</h1>
          <p>View and manage registered accounts.</p>
        </div>

        <div className="admin-stats">
          <div className="admin-stat">
            <span>Total Users</span>
            <strong>{users.length}</strong>
          </div>

          <div className="admin-stat">
            <span>Active Users</span>
            <strong>
              {users.filter((item) => !item.isDisabled).length}
            </strong>
          </div>

          <div className="admin-stat">
            <span>Disabled Users</span>
            <strong>
              {users.filter((item) => item.isDisabled).length}
            </strong>
          </div>
        </div>

        {error && <div className="admin-error">{error}</div>}
        {message && <div className="admin-message">{message}</div>}

        <section className="admin-panel">
          <div className="admin-panel-header">
            <h2>Registered Accounts</h2>

            <button
              className="admin-refresh-button"
              onClick={loadUsers}
              disabled={loading}
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <p className="admin-loading">Loading users...</p>
          ) : users.length === 0 ? (
            <p className="admin-empty">No users found.</p>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Username</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {users.map((item) => (
                    <tr key={item._id}>
                      <td data-label="Name">
                        {`${item.firstName || ""} ${item.lastName || ""}`.trim() || "—"}
                      </td>

                      <td data-label="Username">{item.login}</td>
                      <td data-label="Email">{item.email || "—"}</td>

                      <td data-label="Role">
                        <span className={`admin-role ${item.role}`}>
                          {item.role}
                        </span>
                      </td>

                      <td data-label="Status">
                        <span
                          className={`admin-status ${
                            item.isDisabled ? "disabled" : "active"
                          }`}
                        >
                          {item.isDisabled ? "Disabled" : "Active"}
                        </span>
                      </td>

                      <td data-label="Actions">
                        <div className="admin-actions">
                          {item._id !== user._id && (
                            <>
                              <button
                                className="admin-action-button"
                                onClick={() =>
                                  updateUser(
                                    item._id,
                                    "role",
                                    {
                                      role:
                                        item.role === "admin" ? "user" : "admin",
                                    },
                                    "User role successfully updated."
                                  )
                                }
                              >
                                {item.role === "admin"
                                  ? "Make User"
                                  : "Make Admin"}
                              </button>

                              <button
                                className={`admin-action-button ${
                                  item.isDisabled ? "enable" : "disable"
                                }`}
                                onClick={() =>
                                  updateUser(
                                    item._id,
                                    "disable",
                                    { isDisabled: !item.isDisabled },
                                    item.isDisabled
                                      ? "User account enabled."
                                      : "User account disabled."
                                  )
                                }
                              >
                                {item.isDisabled ? "Enable" : "Disable"}
                              </button>

                              <button
                                className="admin-action-button delete"
                                onClick={() => handleDelete(item._id)}
                              >
                                Delete
                              </button>
                            </>
                          )}

                          {item._id === user._id && (
                            <span className="admin-you">Your account</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

export default AdminDashboard;
