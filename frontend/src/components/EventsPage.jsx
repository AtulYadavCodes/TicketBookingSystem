import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3000"
).replace(/\/+$/, "");

const emptyFilters = {
  name: "",
  venue: "",
  category: "",
  dateFrom: "",
  dateTo: "",
  minPrice: "",
  maxPrice: "",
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

function EventsPage() {
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(emptyFilters);
  const [ticketCounts, setTicketCounts] = useState({});
  const [message, setMessage] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [bookingEventId, setBookingEventId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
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
          setMessage({ type: "error", text: getErrorMessage(error) });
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
  }, [refreshKey]);

  function updateFilter(event) {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
  }

  async function handleSearch(event) {
    event.preventDefault();
    setMessage(null);
    setIsLoading(true);

    const params = Object.fromEntries(
      Object.entries(filters)
        .map(([key, value]) => [key, value.trim()])
        .filter(([, value]) => value !== ""),
    );

    try {
      const response = await axios.get(`${API_URL}/api/events/search`, {
        params,
        headers: authorizationHeaders(),
      });
      setEvents(response.data.data);
    } catch (error) {
      setMessage({ type: "error", text: getErrorMessage(error) });
    } finally {
      setIsLoading(false);
    }
  }

  function handleClear() {
    setFilters(emptyFilters);
    setMessage(null);
    setRefreshKey((current) => current + 1);
  }

  async function handleBooking(event) {
    const tickets = Number(ticketCounts[event.id] ?? "1");
    if (!Number.isInteger(tickets) || tickets < 1) {
      setMessage({ type: "error", text: "Enter a whole number of tickets." });
      return;
    }

    setMessage(null);
    setBookingEventId(event.id);
    try {
      const response = await axios.post(
        `${API_URL}/api/events/${event.id}/book`,
        { tickets },
        { headers: authorizationHeaders() },
      );
      setMessage({
        type: "success",
        text: response.data.message || "Booking created successfully.",
      });
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setMessage({ type: "error", text: getErrorMessage(error) });
    } finally {
      setBookingEventId(null);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-[0.2em] text-orange-300">
          Ticket Booking System
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">Events</h1>
      </div>

      <form
        className="mb-8 rounded-lg border border-zinc-800 bg-zinc-900/50 p-5"
        onSubmit={handleSearch}
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="space-y-2">
            <span className="block text-xs uppercase tracking-wider text-zinc-400">
              Search
            </span>
            <input
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-orange-400"
              name="name"
              onChange={updateFilter}
              placeholder="Event name"
              value={filters.name}
            />
          </label>

          <label className="space-y-2">
            <span className="block text-xs uppercase tracking-wider text-zinc-400">
              Venue
            </span>
            <input
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-orange-400"
              name="venue"
              onChange={updateFilter}
              placeholder="Venue"
              value={filters.venue}
            />
          </label>

          <label className="space-y-2">
            <span className="block text-xs uppercase tracking-wider text-zinc-400">
              Category
            </span>
            <select
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-orange-400"
              name="category"
              onChange={updateFilter}
              value={filters.category}
            >
              <option value="">All categories</option>
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </label>

          <label className="space-y-2">
            <span className="block text-xs uppercase tracking-wider text-zinc-400">
              Date from
            </span>
            <input
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-orange-400"
              name="dateFrom"
              onChange={updateFilter}
              type="date"
              value={filters.dateFrom}
            />
          </label>

          <label className="space-y-2">
            <span className="block text-xs uppercase tracking-wider text-zinc-400">
              Date to
            </span>
            <input
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-orange-400"
              name="dateTo"
              onChange={updateFilter}
              type="date"
              value={filters.dateTo}
            />
          </label>

          <label className="space-y-2">
            <span className="block text-xs uppercase tracking-wider text-zinc-400">
              Min price
            </span>
            <input
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-orange-400"
              min="0"
              name="minPrice"
              onChange={updateFilter}
              type="number"
              value={filters.minPrice}
            />
          </label>

          <label className="space-y-2">
            <span className="block text-xs uppercase tracking-wider text-zinc-400">
              Max price
            </span>
            <input
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-orange-400"
              min="0"
              name="maxPrice"
              onChange={updateFilter}
              type="number"
              value={filters.maxPrice}
            />
          </label>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            className="rounded border border-orange-400 bg-orange-400 px-4 py-2 text-xs font-bold uppercase tracking-wider text-zinc-950 hover:bg-orange-300 disabled:opacity-60"
            disabled={isLoading}
            type="submit"
          >
            Search
          </button>
          <button
            className="rounded border border-zinc-700 px-4 py-2 text-xs uppercase tracking-wider text-zinc-300 hover:border-orange-400 hover:text-orange-300"
            onClick={handleClear}
            type="button"
          >
            Clear
          </button>
        </div>
      </form>

      {message && (
        <p
          aria-live="polite"
          className="mb-6 rounded border border-orange-400/40 px-4 py-3 text-sm text-orange-200"
          role="status"
        >
          {message.text}
        </p>
      )}

      {isLoading ? (
        <p className="text-sm text-zinc-400">Loading events...</p>
      ) : events.length === 0 ? (
        <p className="text-sm text-zinc-400">No events found.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {events.map((event) => {
            const eventTime = Date.parse(event.dateTime);
            const hasStarted =
              Number.isFinite(eventTime) && eventTime <= Date.now();
            const isSoldOut = event.seatsAvailable <= 0;
            const ticketCount = Number(ticketCounts[event.id] ?? "1");
            const isInvalidCount =
              !Number.isInteger(ticketCount) ||
              ticketCount < 1 ||
              ticketCount > event.seatsAvailable;

            return (
              <article
                className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-5"
                key={event.id}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-orange-300">
                      {event.code} · {event.category}
                    </p>
                    <h2 className="mt-2 text-xl font-semibold">{event.name}</h2>
                  </div>
                  <span className="rounded border border-zinc-700 px-2 py-1 text-xs text-zinc-300">
                    {event.seatsAvailable} left
                  </span>
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-zinc-500">
                      Venue
                    </dt>
                    <dd className="mt-1 text-zinc-200">{event.venue}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-zinc-500">
                      Date
                    </dt>
                    <dd className="mt-1 text-zinc-200">
                      {new Date(event.dateTime).toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-zinc-500">
                      Price
                    </dt>
                    <dd className="mt-1 text-zinc-200">{event.ticketPrice}</dd>
                  </div>
                </dl>

                <div className="mt-6 flex items-end gap-3 border-t border-zinc-800 pt-4">
                  <label className="flex-1 space-y-2">
                    <span className="block text-xs uppercase tracking-wider text-zinc-400">
                      Tickets
                    </span>
                    <input
                      className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-orange-400"
                      max={event.seatsAvailable}
                      min="1"
                      onChange={(inputEvent) =>
                        setTicketCounts((current) => ({
                          ...current,
                          [event.id]: inputEvent.target.value,
                        }))
                      }
                      type="number"
                      value={ticketCounts[event.id] ?? "1"}
                    />
                  </label>
                  <button
                    className="rounded border border-orange-400 px-4 py-2 text-xs font-bold uppercase tracking-wider text-orange-300 hover:bg-orange-400 hover:text-zinc-950 disabled:cursor-not-allowed disabled:border-zinc-700 disabled:text-zinc-500"
                    disabled={
                      hasStarted ||
                      isSoldOut ||
                      isInvalidCount ||
                      bookingEventId === event.id
                    }
                    onClick={() => handleBooking(event)}
                    type="button"
                  >
                    {hasStarted
                      ? "Started"
                      : isSoldOut
                        ? "Sold out"
                        : bookingEventId === event.id
                          ? "Booking..."
                          : "Book"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}

export default EventsPage;
