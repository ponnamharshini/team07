import { useEffect, useState } from "react";
import { API_URL } from "../api";
import { Message } from "./AuthFields";

function MyEvents({ token }) {
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [canceling, setCanceling] = useState("");

  async function load() {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/my-events`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setItems(data);
    } catch (error) {
      setMessage(error.message || "Could not load your events.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [token]);

  async function cancel(registrationId, eventName) {
    if (!window.confirm(`Cancel your registration for "${eventName}"?`)) return;
    setCanceling(registrationId);
    setMessage("");
    try {
      const response = await fetch(`${API_URL}/registrations/${registrationId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setMessage(data.message);
      await load();
    } catch (error) {
      setMessage(error.message || "Could not cancel the registration.");
    } finally {
      setCanceling("");
    }
  }

  return (
    <section className="feature-page">
      <div className="section-heading page-title-row">
        <div><p className="eyebrow">YOUR CAMPUS CALENDAR</p><h2>My registered events</h2>
          <p className="section-intro">Keep track of the events you plan to attend.</p></div>
        <span className="result-count">{items.length} registered</span>
      </div>
      <Message message={message} type={message.includes("successfully") ? "success" : "error"} />
      {loading ? <p className="empty-state">Loading your registrations...</p> :
        items.length === 0 ? (
          <div className="empty-state"><span className="empty-icon">✧</span>
            <h3>No registered events yet</h3><p>Browse upcoming events and register for something that interests you.</p>
          </div>
        ) : (
          <div className="event-grid">
            {items.map((item) => (
              <article className="event-card" key={item.registration_id}>
                <span className="category-pill">{item.event.category}</span>
                <h3>{item.event.name}</h3>
                <div className="event-meta">
                  <span>▣ {item.event.date}</span><span>◷ {item.event.time}</span>
                  <span>⌖ {item.event.location}</span>
                </div>
                <div className="card-actions">
                  <span className="registered-label">✓ Registered</span>
                  <button className="danger-button" disabled={canceling === item.registration_id}
                    onClick={() => cancel(item.registration_id, item.event.name)}>
                    {canceling === item.registration_id ? "Canceling..." : "Cancel registration"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
    </section>
  );
}

export default MyEvents;
