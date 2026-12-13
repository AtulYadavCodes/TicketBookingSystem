import { useState } from "react";
import AdminPage from "./components/AdminPage.jsx";
import AuthPage from "./components/AuthPage.jsx";
import EventsPage from "./components/EventsPage.jsx";
import MyBookingsPage from "./components/MyBookingsPage.jsx";

const viewLabels = {
  events: "Upcoming events",
  mybookings: "My bookings",
  admin: "Admin",
};

function readSession() {
  const token = localStorage.getItem("token");
  const storedUser = localStorage.getItem("user");

  if (!token || !storedUser) {
    return null;
  }

  try {
    return { token, user: JSON.parse(storedUser) };
  } catch (error) {
    console.error("Could not restore the saved user session.", error);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    return null;
  }
}

function App() {
  const [session, setSession] = useState(readSession);
  const [view, setView] = useState(session ? "events" : "auth");

  function handleAuthenticated(nextSession) {
    localStorage.setItem("token", nextSession.token);
    localStorage.setItem("user", JSON.stringify(nextSession.user));
    setSession(nextSession);
    setView("events");
  }

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setSession(null);
    setView("auth");
  }

  if (!session) {
    return <AuthPage onAuthenticated={handleAuthenticated} />;
  }

  const availableViews = [
    { id: "events", label: "Events" },
    { id: "mybookings", label: "My bookings" },
    ...(session.user.role === "admin"
      ? [{ id: "admin", label: "Admin" }]
      : []),
  ];

  return (
    <div className="min-h-screen bg-zinc-950 font-mono text-zinc-100">
      <header className="border-b border-zinc-800">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-5 px-6 py-5">
          <a className="text-sm font-bold uppercase tracking-widest" href="/">
            TBS<span className="text-orange-400">.</span>
          </a>
          <nav aria-label="Main navigation" className="flex flex-wrap gap-2">
            {availableViews.map(({ id, label }) => (
              <button
                aria-current={view === id ? "page" : undefined}
                className={`rounded border px-3 py-2 text-xs uppercase tracking-wider transition ${
                  view === id
                    ? "border-orange-400 text-orange-300"
                    : "border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-100"
                }`}
                key={id}
                onClick={() => setView(id)}
                type="button"
              >
                {label}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-4">
            <span className="text-xs text-zinc-400">
              {session.user.name || session.user.email}
            </span>
            <button
              className="rounded border border-zinc-700 px-3 py-2 text-xs uppercase tracking-wider text-zinc-300 hover:border-orange-400 hover:text-orange-300"
              onClick={handleLogout}
              type="button"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      {view === "events" ? (
        <EventsPage />
      ) : view === "mybookings" ? (
        <MyBookingsPage />
      ) : view === "admin" ? (
        <AdminPage userRole={session.user.role} />
      ) : (
        <main className="mx-auto max-w-5xl px-6 py-14">
          <p className="text-xs uppercase tracking-[0.2em] text-orange-300">
            Ticket Booking System
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
            {viewLabels[view]}
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-zinc-400">
            {view === "mybookings" && "Your bookings will appear here."}
            {view === "admin" && "Admin tools will appear here."}
          </p>
        </main>
      )}
    </div>
  );
}

export default App;
