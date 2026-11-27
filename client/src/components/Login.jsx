import { useState } from "react";
import { API_URL } from "../api";
import { Message } from "./AuthFields";

function Login({ onLogin, onSwitchToSignup }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();
      if (response.ok) onLogin(data);
      else setMessage(data.message);
    } catch {
      setMessage("Could not connect to the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-card narrow-card">
      <p className="eyebrow">WELCOME BACK</p>
      <h2>Log in</h2>
      <p className="section-intro">Sign in to register for events or manage your campus activities.</p>
      <form onSubmit={handleSubmit}>
        <label>Username
          <input value={username} onChange={(event) => setUsername(event.target.value)} required />
        </label>
        <label>Password
          <input type="password" value={password}
            onChange={(event) => setPassword(event.target.value)} required />
        </label>
        <button className="primary-button" disabled={busy}>
          {busy ? "Logging in..." : "Log In"}
        </button>
      </form>
      <Message message={message} />
      <p className="auth-switch">New here? <button onClick={onSwitchToSignup}>Create an account</button></p>
    </section>
  );
}

export default Login;
