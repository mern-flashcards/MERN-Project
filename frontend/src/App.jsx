import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import DeckViewer from "./pages/DeckViewer";
import AdminDashboard from "./pages/AdminDashboard";
import VerifyEmail from "./pages/VerifyEmail";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

function App() {
  const path = window.location.pathname;

  let user = null;

  try {
    user = JSON.parse(sessionStorage.getItem("user") || "null");
  } catch {
    user = null;
  }

  const loggedIn = Boolean(user);

  if (path === "/verify-email") {
    return <VerifyEmail />;
  }

  if (path === "/forgot-password") {
    return <ForgotPassword />;
  }

  if (path === "/reset-password") {
    return <ResetPassword />;
  }

  if (path === "/admin") {
    if (loggedIn && user.role === "admin") {
      return <AdminDashboard />;
    }

    window.location.href = loggedIn ? "/dashboard" : "/";
    return null;
  }

  if (path === "/dashboard" && loggedIn) {
    return <Dashboard />;
  }

  if (path.startsWith("/deck/") && loggedIn) {
    const deckId = path.split("/")[2];

    return <DeckViewer deckId={deckId} />;
  }

  if (path === "/register") {
    return <Register />;
  }

  return <Login />;
}

export default App;
