import { useEffect, useState } from "react";
import { API_URL } from "../api";
import { Message } from "./AuthFields";

const CATEGORIES = [
  "Academic", "Arts", "Career", "Community", "Club", "Music",
  "Sports", "Technology", "Other",
];

const EMPTY_FORM = {
  name: "", category: "Club", date: "", time: "",
  location: "", description: "",
};

function OrganizerDashboard({ token }) {
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  async function loadEvents() {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/organizer/events`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setEvents(data);
    } catch (error) {
      setMessage(error.message || "Could not load your events.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadEvents(); }, [token]);

  function update(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function beginEdit(event) {
    setEditingId(event._id);
    setForm({
      name: event.name, category: event.category, date: event.date,
      time: event.time, location: event.location, description: event.description,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId("");
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(
        editingId ? `${API_URL}/events/${editingId}` : `${API_URL}/events`,
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(form),
        }
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setMessage(data.message);
      resetForm();
      await loadEvents();
    } catch (error) {
      setMessage(error.message || "Could not save the event.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteEvent(event) {
    if (!window.confirm(`Delete "${event.name}"? Its registrations will also be removed.`)) return;
    setMessage("");
    try {
      const response = await fetch(`${API_URL}/events/${event._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setMessage(data.message);
      if (editingId === event._id) resetForm();
      await loadEvents();
    } catch (error) {
      setMessage(error.message || "Could not delete the event.");
    }
  }

  return (
    <section className="feature-page">
      <div className="section-heading page-title-row">
        <div><p className="eyebrow">ORGANIZER SPACE</p><h2>Event dashboard</h2>
          <p className="section-intro">Create and manage the campus events you organize.</p></div>
        <span className="result-count">{events.length} your events</span>
      </div>

      <section className="content-card event-form-card">
        <p className="eyebrow">{editingId ? "UPDATE DETAILS" : "PUBLISH SOMETHING NEW"}</p>
        <h3>{editingId ? "Edit event" : "Create a new event"}</h3>
        <form onSubmit={submit}>
          <div className="form-grid">
            <label>Event name
              <input name="name" value={form.name} onChange={update} required maxLength="100" />
            </label>
            <label>Category
              <select name="category" value={form.category} onChange={update}>
                {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
              </select>
            </label>
            <label>Date
              <input type="date" name="date" value={form.date} onChange={update} required />
            </label>
            <label>Time
              <input type="time" name="time" value={form.time} onChange={update} required />
            </label>
            <label className="full-width">Location
              <input name="location" value={form.location} onChange={update} required maxLength="150" />
            </label>
            <label className="full-width">Description
              <textarea name="description" value={form.description} onChange={update}
                rows="4" required maxLength="2000" />
            </label>
          </div>
          <div className="form-actions">
            <button className="primary-button" disabled={busy}>
              {busy ? "Saving..." : editingId ? "Save Changes" : "Create Event"}
            </button>
            {editingId && <button type="button" className="secondary-button" onClick={resetForm}>Cancel edit</button>}
          </div>
        </form>
      </section>

      <Message message={message} type={message.includes("successfully") ? "success" : "error"} />

      <div className="section-heading"><h3>Events you created</h3></div>
      {loading ? <p className="empty-state">Loading your events...</p> :
        events.length === 0 ? (
          <div className="empty-state"><h3>You haven't created any events</h3>
            <p>Use the form above to publish your first campus event.</p></div>
        ) : (
          <div className="event-grid">
            {events.map((event) => (
              <article className="event-card" key={event._id}>
                <span className="category-pill">{event.category}</span>
                <h3>{event.name}</h3>
                <div className="event-meta">
                  <span>▣ {event.date}</span><span>◷ {event.time}</span><span>⌖ {event.location}</span>
                </div>
                <p className="event-description">{event.description}</p>
                <div className="card-actions">
                  <button className="secondary-button" onClick={() => beginEdit(event)}>Edit</button>
                  <button className="danger-button" onClick={() => deleteEvent(event)}>Delete</button>
                </div>
              </article>
            ))}
          </div>
        )}
    </section>
  );
}

export default OrganizerDashboard;
