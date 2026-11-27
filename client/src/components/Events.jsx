import { useEffect, useState } from "react";
import { API_URL } from "../api";
import { Message } from "./AuthFields";

const CATEGORIES = [
  "All", "Academic", "Arts", "Career", "Community", "Club",
  "Music", "Sports", "Technology", "Other",
];

function Events({ user, token }) {
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");

  async function loadEvents() {
    setLoading(true);
    setMessage("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (category !== "All") params.set("category", category);
      const response = await fetch(`${API_URL}/events?${params}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setEvents(data);
    } catch (error) {
      setMessage(error.message || "Could not load events.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadEvents(); }, []);

  async function register(eventId) {
    if (!user) {
      setMessage("Please log in with a student account to register.");
      return;
    }
    if (user.role !== "Student") {
      setMessage("Only student accounts can register for events.");
      return;
    }
    setBusyId(eventId);
    setMessage("");
    try {
      const response = await fetch(`${API_URL}/events/${eventId}/register`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      setMessage(data.message);
    } catch {
      setMessage("Could not complete registration.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="feature-page">
      <div className="hero-panel">
        <div>
          <p className="eyebrow">WHAT'S HAPPENING</p>
          <h2>Find your next campus experience.</h2>
          <p>Explore events, meet people, and get involved in campus life.</p>
        </div>
        <div className="hero-symbol" aria-hidden="true">✦</div>
      </div>

      <div className="section-heading">
        <div>
          <p className="eyebrow">EXPLORE</p>
          <h2>Upcoming events</h2>
        </div>
        <span className="result-count">{events.length} {events.length === 1 ? "event" : "events"}</span>
      </div>

      <form className="filter-bar" onSubmit={(event) => { event.preventDefault(); loadEvents(); }}>
        <label className="search-field">Search by event name
          <input value={search} onChange={(event) => setSearch(event.target.value)}
            placeholder="Try “Tech Talk”" />
        </label>
        <label>Category
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            {CATEGORIES.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <button className="primary-button compact-button">Search</button>
        <button type="button" className="secondary-button"
          onClick={async () => {
            setSearch("");
            setCategory("All");
            setLoading(true);
            setMessage("");
            try {
              const response = await fetch(`${API_URL}/events`);
              const data = await response.json();
              if (!response.ok) throw new Error(data.message);
              setEvents(data);
            } catch (error) {
              setMessage(error.message || "Could not load events.");
            } finally {
              setLoading(false);
            }
          }}>
          Clear
        </button>
      </form>

      <Message message={message} type={message.includes("successful") ? "success" : "error"} />

      {loading ? <p className="empty-state">Loading events...</p> :
        events.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">✧</span>
            <h3>No events found</h3>
            <p>Try another search or category, or check back later for new events.</p>
          </div>
        ) : (
          <div className="event-grid">
            {events.map((event) => (
              <article className="event-card" key={event._id}>
                <div className="event-card-top">
                  <span className="category-pill">{event.category}</span>
                  <span className="event-date">{new Date(`${event.date}T00:00:00`).toLocaleDateString(undefined,
                    { month: "short", day: "numeric", year: "numeric" })}</span>
                </div>
                <h3>{event.name}</h3>
                <p className="event-description">{event.description}</p>
                <div className="event-meta">
                  <span>◷ {event.time}</span>
                  <span>⌖ {event.location}</span>
                </div>
                <div className="card-actions">
                  <button className="secondary-button" onClick={() => setSelected(event)}>Details</button>
                  {user?.role === "Student" && (
                    <button className="primary-button compact-button" disabled={busyId === event._id}
                      onClick={() => register(event._id)}>
                      {busyId === event._id ? "Registering..." : "Register"}
                    </button>
                  )}
                  {!user && <span className="login-hint">Log in to register</span>}
                </div>
              </article>
            ))}
          </div>
        )}

      {selected && (
        <div className="modal-backdrop" role="presentation" onClick={() => setSelected(null)}>
          <section className="modal-card" role="dialog" aria-modal="true"
            aria-labelledby="event-detail-title" onClick={(event) => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelected(null)} aria-label="Close">×</button>
            <span className="category-pill">{selected.category}</span>
            <h2 id="event-detail-title">{selected.name}</h2>
            <p>{selected.description}</p>
            <div className="detail-list">
              <p><strong>Date:</strong> {selected.date}</p>
              <p><strong>Time:</strong> {selected.time}</p>
              <p><strong>Location:</strong> {selected.location}</p>
            </div>
            {user?.role === "Student" && (
              <button className="primary-button" onClick={() => register(selected._id)}>Register for this event</button>
            )}
          </section>
        </div>
      )}
    </section>
  );
}

export default Events;
