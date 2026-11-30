
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Dashboard.css";

function MyEvents() {
  const navigate = useNavigate();

  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [selectedRegistration, setSelectedRegistration] =
    useState(null);
  const [canceling, setCanceling] = useState(false);

  const token = localStorage.getItem("token");

  //user story 5
  useEffect(() => {
    const controller = new AbortController();

    const loadRegistrations = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/registrations/my-events",
          {
            headers: {
              Authorization: `Bearer ${token}`
            },
            signal: controller.signal
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load events."
          );
        }

        setRegistrations(data);

      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadRegistrations();

    return () => controller.abort();

  }, [token]);

  //user story 4
  const handleCancel = async () => {
    if (!selectedRegistration || canceling) return;

    setCanceling(true);
    setFeedback(null);

    try {
      const response = await fetch(
        `http://localhost:5000/api/registrations/${selectedRegistration._id}`,
        {
          method: "DELETE",

          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Cancellation failed."
        );
      }

      //only removes the event after successful cancelation
      setRegistrations((previous) =>
        previous.filter(
          (item) => item._id !== selectedRegistration._id
        )
      );

      setSelectedRegistration(null);

      setFeedback({
        type: "success",
        message: "Registration canceled successfully."
      });

    } catch (error) {
      setFeedback({
        type: "error",
        message: error.message || "Unable to confirm cancellation. Refresh to verify."
      });

    } finally {
      setCanceling(false);
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("en-US", {
      timeZone: "UTC"
    });
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <div className="student-dashboard">

      <header className="dashboard-header">
        <h1>My Events</h1>

        <p>
          View and manage your registered campus events.
        </p>

        <button
          className="dashboard-nav-button"
          onClick={() => navigate("/student-dashboard")}
        >
          Browse Events
        </button>

        <button
          className="logout-button"
          onClick={handleLogout}
        >
          Logout
        </button>
      </header>

      <section className="events-section">

        <h2>My Registered Events</h2>

        {!selectedRegistration && feedback && (
          <p
            role="status"
            className={`registration-${feedback.type}`}
          >
            {feedback.message}
          </p>
        )}

        {loading ? (
          <p className="dashboard-message">
            Loading registered events...
          </p>

        ) : loadError ? (
          <p className="registration-error">
            {loadError}
          </p>

        ) : registrations.length === 0 ? (
          <p className="dashboard-message">
            You have not registered for any events yet.
          </p>

        ) : (
          <div className="event-list">

            {registrations.map((registration) => (
              <div
                className="event-card"
                key={registration._id}
              >

                <h3>{registration.event.name}</h3>

                <p>
                  <strong>Date:</strong>{" "}
                  {formatDate(registration.event.date)}
                </p>

                <p>
                  <strong>Time:</strong>{" "}
                  {registration.event.time}
                </p>

                <p>
                  <strong>Location:</strong>{" "}
                  {registration.event.location}
                </p>

                <p>
                  <strong>Category:</strong>{" "}
                  {registration.event.category}
                </p>

                <p className="registration-success">
                  Registered
                </p>

                <button
                  className="cancel-registration-button"
                  disabled={canceling || !!selectedRegistration}
                  onClick={() => {
                    setFeedback(null);
                    setSelectedRegistration(registration);
                  }}
                >
                  Cancel Registration
                </button>

              </div>
            ))}

          </div>
        )}

      </section>

      {selectedRegistration && (
        <section
          className="event-details"
          aria-labelledby="cancel-heading"
        >

          <h2 id="cancel-heading">
            Confirm Cancellation
          </h2>

          <p>
            Are you sure you want to cancel your registration for
            {" "}
            <strong>
              {selectedRegistration.event.name}
            </strong>?
          </p>

          {feedback && (
            <p
              role="alert"
              className={`registration-${feedback.type}`}
            >
              {feedback.message}
            </p>
          )}

          <button
            className="cancel-registration-button"
            disabled={canceling}
            onClick={handleCancel}
          >
            {canceling
              ? "Canceling..."
              : "Confirm Cancellation"}
          </button>

          <button
            disabled={canceling}
            onClick={() => {
              setSelectedRegistration(null);
              setFeedback(null);
            }}
          >
            Keep Registration
          </button>

        </section>
      )}

    </div>
  );
}

export default MyEvents;
