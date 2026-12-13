import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3000"
).replace(/\/+$/, "");

const emptyEvent = {
  code: "",
  name: "",
  venue: "",
  category: "concert",
  dateTime: "",
  ticketPrice: "",
  seatsAvailable: "",
};

function getErrorMessage(error) {
  return (
    error.response?.data?.message ||
    error.message ||
    "The request failed. Please try again."
  );
}

function authorizationHeaders() {
  const token = localStorage.getItem("token");
  if (!token) {
    throw new Error("Your session has expired. Please log in again.");
  }

  return { Authorization: `Bearer ${token}` };
}

function toDateTimeInput(dateTime) {
  const date = new Date(dateTime);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

function AdminPage({ userRole }) {
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(emptyEvent);
  const [editingId, setEditingId] = useState(null);
  const [seatsToAdd, setSeatsToAdd] = useState({});
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [pendingEventId, setPendingEventId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (userRole !== "admin") {
      return undefined;
    }

    let active = true;

    async function loadEvents() {
      setIsLoading(true);
      try {
        const response = await axios.get(`${API_URL}/api/events`, {
          headers: authorizationHeaders(),
        });
        if (active) {
          setEvents(response.data.data);
        }
      } catch (error) {
        if (active) {
          setMessage(getErrorMessage(error));
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadEvents();
    return () => {
      active = false;
    };
  }, [refreshKey, userRole]);

  if (userRole !== "admin") {
    return (
      <main className="mx-auto max-w-5xl px-6 py-10">
        <p className="text-sm text-zinc-300">Admin only</p>
      </main>
    );
  }

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function resetForm() {
    setForm(emptyEvent);
    setEditingId(null);
  }

  async function handleEventSubmit(event) {
    event.preventDefault();
    setMessage("");
    setIsSaving(true);

    const payload = {
      ...form,
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
    };

    try {
      const response = editingId
        ? await axios.put(
            `${API_URL}/api/events/${editingId}`,
            payload,
            { headers: authorizationHeaders() },
          )
        : await axios.post(`${API_URL}/api/events`, payload, {
            headers: authorizationHeaders(),
          });
      setMessage(
        response.data.message ||
          (editingId ? "Event updated successfully." : "Event created successfully."),
      );
      resetForm();
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  function editEvent(event) {
    setEditingId(event.id);
    setForm({
      code: event.code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toDateTimeInput(event.dateTime),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
    setMessage("");
  }

  async function deleteEvent(event) {
    if (!window.confirm(`Delete "${event.name}"?`)) {
      return;
    }

    setMessage("");
    setPendingEventId(event.id);
    try {
      const response = await axios.delete(
        `${API_URL}/api/events/${event.id}`,
        { headers: authorizationHeaders() },
      );
      setMessage(response.data.message || "Event deleted successfully.");
      if (editingId === event.id) {
        resetForm();
      }
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setPendingEventId(null);
    }
  }

  async function addSeats(event) {
    const seats = Number(seatsToAdd[event.id] ?? "1");
    if (!Number.isInteger(seats) || seats <= 0) {
      setMessage("Enter a positive whole number of seats.");
      return;
    }

    setMessage("");
    setPendingEventId(event.id);
    try {
      const response = await axios.post(
        `${API_URL}/api/events/${event.id}/add-seats`,
        { seats },
        { headers: authorizationHeaders() },
      );
      setMessage(
        response.data.message || "Event seats added successfully.",
      );
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setMessage(getErrorMessage(error));
    } finally {
      setPendingEventId(null);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <section className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-5 sm:p-7">
        <p className="text-xs uppercase tracking-[0.2em] text-orange-300">
          Admin
        </p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">
          {editingId ? "Edit event" : "Create event"}
        </h1>

        <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={handleEventSubmit}>
          <label className="space-y-2">
            <span className="block text-xs uppercase tracking-wider text-zinc-400">
              Code
            </span>
            <input
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-orange-400"
              name="code"
              onChange={updateForm}
              required
              value={form.code}
            />
          </label>

          <label className="space-y-2">
            <span className="block text-xs uppercase tracking-wider text-zinc-400">
              Name
            </span>
            <input
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-orange-400"
              name="name"
              onChange={updateForm}
              required
              value={form.name}
            />
          </label>

          <label className="space-y-2">
            <span className="block text-xs uppercase tracking-wider text-zinc-400">
              Venue
            </span>
            <input
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-orange-400"
              name="venue"
              onChange={updateForm}
              required
              value={form.venue}
            />
          </label>

          <label className="space-y-2">
            <span className="block text-xs uppercase tracking-wider text-zinc-400">
              Category
            </span>
            <select
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-orange-400"
              name="category"
              onChange={updateForm}
              value={form.category}
            >
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </label>

          <label className="space-y-2">
            <span className="block text-xs uppercase tracking-wider text-zinc-400">
              Date and time
            </span>
            <input
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-orange-400"
              name="dateTime"
              onChange={updateForm}
              required
              type="datetime-local"
              value={form.dateTime}
            />
          </label>

          <label className="space-y-2">
            <span className="block text-xs uppercase tracking-wider text-zinc-400">
              Price
            </span>
            <input
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-orange-400"
              min="0"
              name="ticketPrice"
              onChange={updateForm}
              required
              step="0.01"
              type="number"
              value={form.ticketPrice}
            />
          </label>

          <label className="space-y-2">
            <span className="block text-xs uppercase tracking-wider text-zinc-400">
              Seats
            </span>
            <input
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-orange-400"
              min="0"
              name="seatsAvailable"
              onChange={updateForm}
              required
              step="1"
              type="number"
              value={form.seatsAvailable}
            />
          </label>

          <div className="flex flex-wrap items-end gap-3 sm:col-span-2">
            <button
              className="rounded border border-orange-400 bg-orange-400 px-4 py-2 text-xs font-bold uppercase tracking-wider text-zinc-950 hover:bg-orange-300 disabled:opacity-60"
              disabled={isSaving}
              type="submit"
            >
              {isSaving
                ? "Saving..."
                : editingId
                  ? "Update event"
                  : "Create event"}
            </button>
            {editingId && (
              <button
                className="rounded border border-zinc-700 px-4 py-2 text-xs uppercase tracking-wider text-zinc-300 hover:border-orange-400 hover:text-orange-300"
                onClick={resetForm}
                type="button"
              >
                Cancel edit
              </button>
            )}
          </div>
        </form>
      </section>

      {message && (
        <p
          aria-live="polite"
          className="mt-5 rounded border border-orange-400/40 px-4 py-3 text-sm text-orange-200"
          role="status"
        >
          {message}
        </p>
      )}

      <section className="mt-10">
        <h2 className="text-xl font-semibold tracking-tight">Events</h2>
        {isLoading ? (
          <p className="mt-4 text-sm text-zinc-400">Loading events...</p>
        ) : events.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-400">No events found.</p>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {events.map((event) => (
              <article
                className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-5"
                key={event.id}
              >
                <p className="text-xs uppercase tracking-wider text-orange-300">
                  {event.code} · {event.category}
                </p>
                <h3 className="mt-2 text-lg font-semibold">{event.name}</h3>
                <p className="mt-1 text-sm text-zinc-400">
                  {event.venue} · {new Date(event.dateTime).toLocaleString()}
                </p>
                <p className="mt-3 text-sm text-zinc-300">
                  {event.ticketPrice} · {event.seatsAvailable} seats
                </p>

                <div className="mt-5 flex flex-wrap gap-2 border-t border-zinc-800 pt-4">
                  <button
                    className="rounded border border-zinc-700 px-3 py-2 text-xs uppercase tracking-wider text-zinc-300 hover:border-orange-400 hover:text-orange-300"
                    onClick={() => editEvent(event)}
                    type="button"
                  >
                    Edit
                  </button>
                  <button
                    className="rounded border border-zinc-700 px-3 py-2 text-xs uppercase tracking-wider text-zinc-300 hover:border-orange-400 hover:text-orange-300 disabled:opacity-60"
                    disabled={pendingEventId === event.id}
                    onClick={() => deleteEvent(event)}
                    type="button"
                  >
                    Delete
                  </button>
                  <label className="flex min-w-36 flex-1 gap-2">
                    <span className="sr-only">Seats to add</span>
                    <input
                      className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-orange-400"
                      min="1"
                      onChange={(inputEvent) =>
                        setSeatsToAdd((current) => ({
                          ...current,
                          [event.id]: inputEvent.target.value,
                        }))
                      }
                      type="number"
                      value={seatsToAdd[event.id] ?? "1"}
                    />
                  </label>
                  <button
                    className="rounded border border-zinc-700 px-3 py-2 text-xs uppercase tracking-wider text-zinc-300 hover:border-orange-400 hover:text-orange-300 disabled:opacity-60"
                    disabled={
                      !Number.isInteger(Number(seatsToAdd[event.id] ?? "1")) ||
                      Number(seatsToAdd[event.id] ?? "1") <= 0 ||
                      pendingEventId === event.id
                    }
                    onClick={() => addSeats(event)}
                    type="button"
                  >
                    Add seats
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default AdminPage;
