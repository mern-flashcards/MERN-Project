import { useEffect, useState } from "react";

function VerifyEmail() {
  const [message, setMessage] = useState("Verifying your email...");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");

    if (!token) {
      setMessage("Verification link is missing or invalid.");
      setLoading(false);
      return;
    }

    fetch(`/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then(async (response) => {
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Email verification failed.");
        }

        setSuccess(true);
        setMessage(data.message || "Your email has been verified.");
      })
      .catch((error) => {
        setMessage(error.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      background: "#f7f7fb"
    }}>
      <div style={{
        background: "white",
        padding: "40px",
        borderRadius: "12px",
        textAlign: "center",
        width: "350px",
        boxShadow: "0 4px 15px rgba(0,0,0,0.08)"
      }}>
        <h1>Email Verification</h1>

        <p>{message}</p>

        {!loading && (
          <a href="/" style={{
            display: "inline-block",
            marginTop: "15px",
            color: "#4f46e5",
            textDecoration: "none"
          }}>
            {success ? "Go to Login" : "Return to Login"}
          </a>
        )}
      </div>
    </div>
  );
}

export default VerifyEmail;
