
import { useState } from 'react';
import './PasswordReset.css';

function ResetPassword() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const token = new URLSearchParams(window.location.search).get('token');

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage('');
    setError('');

    if (!token) {
      setError('This password reset link is invalid.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password })
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.message || 'Could not reset your password.');
        return;
      }

      setMessage(data.message || 'Your password has been reset.');
      setSuccess(true);
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="password-reset-page">
      <form className="password-reset-form" onSubmit={handleSubmit}>
        <h1>Reset password</h1>
        <p className="password-reset-subtitle">
          Choose a new password for your account.
        </p>

        {error && <div className="form-error" role="alert">{error}</div>}
        {message && <div className="password-reset-success">{message}</div>}

        {!success && (
          <>
            <label className="field">
              <span>New password</span>
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>

            <label className="field">
              <span>Confirm password</span>
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Confirm your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </label>

            <label className="password-reset-show">
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
              />
              Show passwords
            </label>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
          </>
        )}

        {success && (
          <a href="/" className="password-reset-login">
            Return to login
          </a>
        )}

        {!success && (
          <p className="password-reset-footer">
            <a href="/">Back to login</a>
          </p>
        )}
      </form>
    </main>
  );
}

export default ResetPassword;
