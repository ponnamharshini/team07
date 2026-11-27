import { useEffect, useState } from "react";
import Signup from "./components/Signup";
import Login from "./components/Login";
import Events from "./components/Events";
import MyEvents from "./components/MyEvents";
import OrganizerDashboard from "./components/OrganizerDashboard";
import { API_URL } from "./api";
import "./App.css";

function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem("campusToken") || "");
  const [activePage, setActivePage] = useState("events");
  const [notice, setNotice] = useState("");

  // Restore the signed-in account after a browser refresh.
  useEffect(() => {
    async function restoreSession() {
      if (!token) return;
      try {
        const response = await fetch(`${API_URL}/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();
        if (response.ok) setUser(data.user);
        else logout();
      } catch {
        setNotice("The server is unavailable. Start the backend and refresh.");
      }
    }
    restoreSession();
  }, [token]);

  function handleLogin(result) {
    localStorage.setItem("campusToken", result.token);
    setToken(result.token);
    setUser(result.user);
    setActivePage("events");
    setNotice(`Welcome, ${result.user.f_name}!`);
  }

  function logout() {
    localStorage.removeItem("campusToken");
    setToken("");
    setUser(null);
    setActivePage("events");
    setNotice("You have been logged out.");
  }

  function renderPage() {
    if (activePage === "signup") {
      return <Signup onSwitchToLogin={() => setActivePage("login")} />;
    }
    if (activePage === "login") {
      return <Login onLogin={handleLogin} onSwitchToSignup={() => setActivePage("signup")} />;
    }
    if (activePage === "events") {
      return <Events user={user} token={token} />;
    }
    if (activePage === "my-events" && user?.role === "Student") {
      return <MyEvents token={token} />;
    }
    if (activePage === "organizer" && user?.role === "Organizer") {
      return <OrganizerDashboard token={token} />;
    }
    return <Events user={user} token={token} />;
  }

  const navigation = [
    { id: "events", label: "Browse Events", show: true },
    { id: "my-events", label: "My Events", show: user?.role === "Student" },
    { id: "organizer", label: "Organizer Dashboard", show: user?.role === "Organizer" },
  ];

  return (
    <main className="app">
      <header className="app-header">
        <div className="brand-mark" aria-hidden="true">✦</div>
        <p className="eyebrow">CAMPUS COMMUNITY</p>
        <h1>Campus Event Management</h1>
        <p className="app-subtitle">
          Find your people. Discover what's happening on campus.
        </p>
        {user && (
          <div className="account-bar">
            <span>Signed in as <strong>{user.f_name} {user.l_name}</strong></span>
            <span className="role-pill">{user.role}</span>
            <button className="text-button" onClick={logout}>Log out</button>
          </div>
        )}
      </header>

      <nav className="main-nav" aria-label="Main navigation">
        {navigation.filter((item) => item.show).map((item) => (
          <button
            key={item.id}
            className={activePage === item.id ? "nav-button active" : "nav-button"}
            onClick={() => { setActivePage(item.id); setNotice(""); }}
          >
            {item.label}
          </button>
        ))}
        {!user && (
          <>
            <button className={activePage === "login" ? "nav-button active" : "nav-button"}
              onClick={() => setActivePage("login")}>Log In</button>
            <button className={activePage === "signup" ? "nav-button active" : "nav-button"}
              onClick={() => setActivePage("signup")}>Sign Up</button>
          </>
        )}
      </nav>

      {notice && <div className="global-notice" role="status">{notice}</div>}
      <div className="page-content">{renderPage()}</div>

      <footer className="app-footer">
        <p>Campus Event Management System · Discover. Connect. Participate.</p>
      </footer>
    </main>
  );
}

export default App;
