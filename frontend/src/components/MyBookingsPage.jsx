import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3000"
).replace(/\/+$/, "");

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

function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [message, setMessage] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [cancellingBookingId, setCancellingBookingId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadBookings() {
      setIsLoading(true);
      try {
        const response = await axios.get(`${API_URL}/api/bookings/me`, {
          headers: authorizationHeaders(),
        });
        if (active) {
          setBookings(response.data.data);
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

    loadBookings();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  async function handleCancel(booking) {
    setMessage(null);
    setCancellingBookingId(booking.id);

    try {
      const response = await axios.post(
        `${API_URL}/api/bookings/${booking.id}/cancel`,
        {},
        { headers: authorizationHeaders() },
      );
      setMessage({
        type: "success",
        text: response.data.message || "Booking cancelled successfully.",
      });
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setMessage({ type: "error", text: getErrorMessage(error) });
    } finally {
      setCancellingBookingId(null);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-[0.2em] text-orange-300">
          Ticket Booking System
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">
          My bookings
        </h1>
      </div>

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
        <p className="text-sm text-zinc-400">Loading bookings...</p>
      ) : bookings.length === 0 ? (
        <p className="text-sm text-zinc-400">No bookings yet.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {bookings.map((booking) => {
            const eventTime = Date.parse(booking.dateTime);
            const eventHasStarted =
              Number.isFinite(eventTime) && eventTime <= Date.now();
            const canCancel =
              booking.status === "confirmed" && !eventHasStarted;

            return (
              <article
                className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-5"
                key={booking.id}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-orange-300">
                      Booking
                    </p>
                    <h2 className="mt-2 text-xl font-semibold">
                      {booking.eventName}
                    </h2>
                  </div>
                  <span className="rounded border border-zinc-700 px-2 py-1 text-xs uppercase tracking-wider text-zinc-300">
                    {booking.status}
                  </span>
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-zinc-500">
                      Venue
                    </dt>
                    <dd className="mt-1 text-zinc-200">{booking.venue}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-zinc-500">
                      Event date
                    </dt>
                    <dd className="mt-1 text-zinc-200">
                      {new Date(booking.dateTime).toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-zinc-500">
                      Tickets
                    </dt>
                    <dd className="mt-1 text-zinc-200">{booking.tickets}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-zinc-500">
                      Total price
                    </dt>
                    <dd className="mt-1 text-zinc-200">{booking.totalPrice}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs uppercase tracking-wider text-zinc-500">
                      Booked
                    </dt>
                    <dd className="mt-1 text-zinc-200">{booking.bookedAt}</dd>
                  </div>
                </dl>

                <div className="mt-5 border-t border-zinc-800 pt-4">
                  <button
                    className="rounded border border-orange-400 px-4 py-2 text-xs font-bold uppercase tracking-wider text-orange-300 hover:bg-orange-400 hover:text-zinc-950 disabled:cursor-not-allowed disabled:border-zinc-700 disabled:text-zinc-500"
                    disabled={!canCancel || cancellingBookingId === booking.id}
                    onClick={() => handleCancel(booking)}
                    type="button"
                  >
                    {booking.status !== "confirmed"
                      ? "Cancelled"
                      : eventHasStarted
                        ? "Event started"
                        : cancellingBookingId === booking.id
                          ? "Cancelling..."
                          : "Cancel booking"}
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

export default MyBookingsPage;
