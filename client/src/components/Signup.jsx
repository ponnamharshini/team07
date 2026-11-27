import { useState } from "react";
import { API_URL } from "../api";
import { Message } from "./AuthFields";

function Signup({ onSwitchToLogin }) {
  const [form, setForm] = useState({
    f_name: "", l_name: "", username: "", email: "",
    password: "", role: "Student",
  });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  function update(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setBusy(true);
    try {
      const response = await fetch(`${API_URL}/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      setMessage(data.message);
      if (response.ok) {
        setForm({
          f_name: "", l_name: "", username: "", email: "",
          password: "", role: "Student",
        });
      }
    } catch {
      setMessage("Could not connect to the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-card">
      <p className="eyebrow">JOIN THE COMMUNITY</p>
      <h2>Create your account</h2>
      <p className="section-intro">Sign up as a student or event organizer.</p>
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <label>First name
            <input name="f_name" value={form.f_name} onChange={update} required />
          </label>
          <label>Last name
            <input name="l_name" value={form.l_name} onChange={update} required />
          </label>
          <label>Username
            <input name="username" value={form.username} onChange={update} required />
          </label>
          <label>Email
            <input name="email" type="email" value={form.email} onChange={update} required />
          </label>
          <label>Password (at least 8 characters)
            <input name="password" type="password" minLength="8" value={form.password}
              onChange={update} required />
          </label>
          <label>Account role
            <select name="role" value={form.role} onChange={update}>
              <option>Student</option>
              <option>Organizer</option>
            </select>
          </label>
        </div>
        <button className="primary-button" disabled={busy}>
          {busy ? "Creating account..." : "Create Account"}
        </button>
      </form>
      <Message message={message} type={message.includes("successfully") ? "success" : "error"} />
      <p className="auth-switch">Already have an account? <button onClick={onSwitchToLogin}>Log in</button></p>
    </section>
  );
}

export default Signup;
