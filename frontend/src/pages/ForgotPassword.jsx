
import { useState } from 'react';
import './PasswordReset.css';

function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage('');
    setError('');

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() })
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.message || 'Could not process your request.');
        return;
      }

      setMessage(data.message || 'If an account exists with that email, a reset link will be sent.');
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="password-reset-page">
      <form className="password-reset-form" onSubmit={handleSubmit}>
        <h1>Forgot password?</h1>
        <p className="password-reset-subtitle">
          Enter the email address associated with your account and we'll send you a reset link.
        </p>

        {error && <div className="form-error" role="alert">{error}</div>}
        {message && <div className="password-reset-success">{message}</div>}

        <label className="field">
          <span>Email address</span>
          <input
            type="email"
            autoComplete="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>

        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Sending...' : 'Send Reset Link'}
        </button>

        <p className="password-reset-footer">
          <a href="/">Back to login</a>
        </p>
      </form>
    </main>
  );
}

export default ForgotPassword;
