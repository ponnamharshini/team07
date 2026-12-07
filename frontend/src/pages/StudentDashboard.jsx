
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Dashboard.css";

function StudentDashboard() {
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("user"));

  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [registering, setRegistering] = useState(false);
  const [registrationFeedback, setRegistrationFeedback] = useState(null);

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };


  //user story 3; register for event
  const handleRegister = async (eventId) => {
    if (registering) return;

    setRegistering(true);
    setRegistrationFeedback(null);

    try {
      const response = await fetch(
        "http://localhost:5000/api/registrations",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`
          },

          body: JSON.stringify({ eventId })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setRegistrationFeedback({
          eventId,
          type: "error",
          message: data.message || "Registration failed."
        });
        return;
      }

      setRegistrationFeedback({
        eventId,
        type: "success",
        message: "Registration successful!"
      });

    } catch (error) {
      setRegistrationFeedback({
        eventId,
        type: "error",
        message: "Unable to confirm registration. Check My Events."
      });

    } finally {
      setRegistering(false);
    }
  };

  
  // Format event date
  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("en-US", {
      timeZone: "UTC",
    });
  };

  // Fetch upcoming events
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          "http://localhost:5000/api/events"
        );

        if (!response.ok) {
          throw new Error("Unable to load events.");
        }

        const data = await response.json();
        setEvents(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, []);

  // Available event categories
  const categories = useMemo(() => {
    return [...new Set(events.map((event) => event.category))].sort();
  }, [events]);

  // Search and filter events
  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const matchesSearch = event.name
        .toLowerCase()
        .includes(search.trim().toLowerCase());

      const matchesCategory =
        category === "" || event.category === category;

      return matchesSearch && matchesCategory;
    });
  }, [events, search, category]);

  return (
    <div className="student-dashboard">

      {/* Dashboard Header */}
      <header className="dashboard-header">
        <h1>Student Dashboard</h1>

        <h2>Welcome, {user?.firstName}!</h2>

        <p>Discover and explore upcoming campus events.</p>

        <button
          className="dashboard-nav-button"
          onClick={() => navigate("/my-events")}
        >
          My Events
        </button>

        <button
          className="logout-button"
          onClick={handleLogout}
        >
          Logout
        </button>
      </header>

      {/* Upcoming Events */}
      <section className="events-section">
        <h2>Upcoming Campus Events</h2>

        {/* Search and Category Filter */}
        <div className="event-filters">
          <input
            type="text"
            placeholder="Search events by name..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSelectedEvent(null);
            }}
          />

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setSelectedEvent(null);
            }}
          >
            <option value="">All Categories</option>

            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        {/* Event List */}
        {loading ? (
          <p className="dashboard-message">
            Loading events...
          </p>
        ) : error ? (
          <p className="dashboard-message">
            {error}
          </p>
        ) : events.length === 0 ? (
          <p className="dashboard-message">
            No upcoming events are available at the moment.
          </p>
        ) : filteredEvents.length === 0 ? (
          <p className="dashboard-message">
            No events match your search or selected category.
          </p>
        ) : (
          <div className="event-list">
            {filteredEvents.map((event) => (
              <div className="event-card" key={event._id}>
                <h3>{event.name}</h3>

                <p>
                  <strong>Date:</strong> {formatDate(event.date)}
                </p>

                <p>
                  <strong>Time:</strong> {event.time}
                </p>

                <p>
                  <strong>Location:</strong> {event.location}
                </p>

                <p>
                  <strong>Category:</strong> {event.category}
                </p>

                <p className="event-description">
                  {event.description}
                </p>

                <button
                  onClick={() => setSelectedEvent(event)}
                >
                  View Details
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Selected Event Details */}
      {selectedEvent && (
        <section className="event-details">
          <h2>Event Details</h2>

          <h3>{selectedEvent.name}</h3>

          <p>
            <strong>Date:</strong>{" "}
            {formatDate(selectedEvent.date)}
          </p>

          <p>
            <strong>Time:</strong> {selectedEvent.time}
          </p>

          <p>
            <strong>Location:</strong> {selectedEvent.location}
          </p>

          <p>
            <strong>Category:</strong> {selectedEvent.category}
          </p>

          <p>
            <strong>Description:</strong>{" "}
            {selectedEvent.description}
          </p>
 
          <button
            disabled={
              registering ||
              (
                registrationFeedback?.eventId === selectedEvent._id &&
                registrationFeedback?.type === "success"
              )
            }
            onClick={() => handleRegister(selectedEvent._id)}
          >
            {registering
              ? "Registering..."
              : registrationFeedback?.eventId === selectedEvent._id &&
                registrationFeedback?.type === "success"
                ? "Registered"
                : "Register for Event"}
          </button>

          {registrationFeedback?.eventId === selectedEvent._id && (
            <p
              role="status"
              className={
                registrationFeedback.type === "success"
                  ? "registration-success"
                  : "registration-error"
              }
            >
              {registrationFeedback.message}
            </p>
          )}

          {registrationFeedback?.eventId === selectedEvent._id &&
          registrationFeedback?.type === "success" && (
            <button onClick={() => navigate("/my-events")}>
              View My Events
            </button>
          )}
          <button onClick={() => setSelectedEvent(null)}>
            Close Details
          </button>
        </section>
      )}
    </div>
  );
}

export default StudentDashboard;
