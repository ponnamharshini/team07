import { useNavigate } from "react-router-dom";
import "../styles/Dashboard.css";
import { useState, useEffect } from "react";

const API_URL = "http://localhost:5000/api/events";

const emptyForm = {
  name: "",
  date: "",
  time: "",
  location: "",
  description: "",
  category: "",
};

function OrganizerDashboard() {
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("user"));

  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  // Send authenticated API requests
  const apiRequest = async (path, method = "GET", body) => {
    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      ...(body && { body: JSON.stringify(body) }),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Request failed.");
    return data;
  };

  // Retrieve organizer's events
  useEffect(() => {
    apiRequest("/my-events")
      .then(setEvents)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  // US-06 and US-07: Create or update events
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (Object.values(form).some(value => !value.trim())) {
      setError("Please fill in all required fields.");
      return;
    }

    setBusy(true);

    try {
      const data = await apiRequest(
        editingId ? `/${editingId}` : "/create",
        editingId ? "PUT" : "POST",
        form
      );

      setEvents(previous => editingId
        ? previous.map(event => event._id === editingId ? data.event : event)
        : [...previous, data.event]
      );

      setMessage(data.message);
      resetForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  // US-07: Select event to edit
  const handleEdit = (event) => {
    setEditingId(event._id);
    setForm({
      name: event.name,
      date: event.date.slice(0, 10),
      time: event.time,
      location: event.location,
      description: event.description,
      category: event.category,
    });
    setMessage("");
    setError("");
  };

  // US-08: Delete event
  const handleDelete = async (event) => {
    setMessage("");
    setError("");

    if (!window.confirm(`Are you sure you want to delete "${event.name}"?`)) {
      setMessage("Deletion cancelled. Event has not been removed.");
      return;
    }

    setBusy(true);

    try {
      const data = await apiRequest(`/${event._id}`, "DELETE");
      setEvents(previous => previous.filter(item => item._id !== event._id));
      if (editingId === event._id) resetForm();
      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="student-dashboard">

      <header className="dashboard-header">
        <h1>Organizer Dashboard</h1>

        <h2>Welcome, {user?.firstName}!</h2>

        <p>Create and manage your campus events.</p>

        <button
          className="logout-button"
          onClick={handleLogout}
        >
          Logout
        </button>
      </header>

      <section className="events-section">
        <h2>Event Management</h2>

        <p className="dashboard-message">
          Welcome to the organizer dashboard.
          You can use this space to manage your campus events.
        </p>

        {message && <p className="registration-success" role="status">{message}</p>}
        {error && <p className="registration-error" role="alert">{error}</p>}

        <h2>{editingId ? "Edit Event" : "Create Event"}</h2>

        <form className="organizer-form" onSubmit={handleSubmit} noValidate>
          <fieldset disabled={busy || loading}>
            {["name", "date", "time", "location", "category"].map(field => (
              <label key={field}>
                {field === "name" ? "Event Name" : field.charAt(0).toUpperCase() + field.slice(1)}
                <input
                  type={field === "date" || field === "time" ? field : "text"}
                  name={field}
                  value={form[field]}
                  onChange={handleChange}
                  required
                />
              </label>
            ))}

            <label>
              Description
              <textarea name="description" value={form.description}
                onChange={handleChange} required />
            </label>

            <button type="submit">
              {editingId ? "Save Changes" : "Create Event"}
            </button>

            {editingId && (
              <button type="button" onClick={resetForm}>Cancel Edit</button>
            )}
          </fieldset>
        </form>

        <h2>My Created Events</h2>

        {loading ? <p>Loading events...</p> : events.length === 0 && (
          <p>You haven't created any events yet.</p>
        )}

        <div className="event-list">
          {events.map(event => (
            <div className="event-card" key={event._id}>
              <h3>{event.name}</h3>
              <p>Date: {event.date.slice(0, 10)}</p>
              <p>Time: {event.time}</p>
              <p>Location: {event.location}</p>
              <p>Category: {event.category}</p>
              <p>{event.description}</p>

              <button onClick={() => handleEdit(event)} disabled={busy}>
                Edit
              </button>

              <button onClick={() => handleDelete(event)} disabled={busy}>
                Delete
              </button>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
}

export default OrganizerDashboard;