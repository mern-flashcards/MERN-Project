
import UserInfo from "./UserInfo";
import "./Navbar.css";

function Navbar({ user, onLogout }) {
  const isAdminPage = window.location.pathname === "/admin";

  return (
    <header className="dashboard-navbar">
      <div className="dashboard-brand">
        <span className="brand-icon">F</span>
        <h1>Flashcards</h1>
      </div>

      <div className="navbar-right">
        {user?.role === "admin" && (
          <button
            className="admin-button"
            onClick={() => {
              window.location.href = isAdminPage ? "/dashboard" : "/admin";
            }}
          >
            {isAdminPage ? "Dashboard" : "Admin"}
          </button>
        )}

        <UserInfo user={user} />

        <button
          className="logout-button"
          onClick={onLogout}
        >
          Log Out
        </button>
      </div>
    </header>
  );
}

export default Navbar;
