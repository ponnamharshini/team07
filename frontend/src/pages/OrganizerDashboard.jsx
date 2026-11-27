
import { useNavigate } from "react-router-dom";
import "../styles/Dashboard.css";

function OrganizerDashboard() {
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("user"));

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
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
      </section>

    </div>
  );
}

export default OrganizerDashboard;
