import { useState } from "react";
import axios from "axios";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3000"
).replace(/\/+$/, "");

function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isRegistering = mode === "register";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setIsSubmitting(true);

    try {
      if (isRegistering) {
        const response = await axios.post(`${API_URL}/api/auth/register`, {
          name,
          email,
          password,
        });
        setMode("login");
        setName("");
        setPassword("");
        setNotice(
          response.data.message || "Account created. Log in to continue.",
        );
        return;
      }

      const response = await axios.post(`${API_URL}/api/auth/login`, {
        email,
        password,
      });
      const payload = response.data?.data;

      if (!payload?.token) {
        throw new Error("Login response did not include a token.");
      }

      const { token, ...user } = payload;
      onAuthenticated({ token, user });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "The request failed. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function toggleMode() {
    setMode(isRegistering ? "login" : "register");
    setName("");
    setPassword("");
    setError("");
    setNotice("");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-5 py-12 font-mono text-zinc-100">
      <section className="w-full max-w-md rounded-lg border border-zinc-800 bg-zinc-900/60 p-7 sm:p-9">
        <p className="text-xs uppercase tracking-[0.2em] text-orange-300">
          Ticket Booking System
        </p>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight">
          {isRegistering ? "Create account" : "Log in"}
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          {isRegistering
            ? "Register to start booking events."
            : "Sign in to continue to your events."}
        </p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          {isRegistering && (
            <label className="block space-y-2">
              <span className="text-xs uppercase tracking-wider text-zinc-400">
                Name
              </span>
              <input
                autoComplete="name"
                className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-3 text-sm outline-none focus:border-orange-400"
                name="name"
                onChange={(event) => setName(event.target.value)}
                required
                type="text"
                value={name}
              />
            </label>
          )}

          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-wider text-zinc-400">
              Email
            </span>
            <input
              autoComplete="email"
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-3 text-sm outline-none focus:border-orange-400"
              name="email"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>

          <label className="block space-y-2">
            <span className="text-xs uppercase tracking-wider text-zinc-400">
              Password
            </span>
            <input
              autoComplete={
                isRegistering ? "new-password" : "current-password"
              }
              className="w-full rounded border border-zinc-700 bg-zinc-950 px-3 py-3 text-sm outline-none focus:border-orange-400"
              name="password"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </label>

          {(error || notice) && (
            <p
              aria-live="polite"
              className="rounded border border-orange-400/40 px-3 py-3 text-sm text-orange-200"
              role="status"
            >
              {error || notice}
            </p>
          )}

          <button
            className="w-full rounded border border-orange-400 bg-orange-400 px-4 py-3 text-xs font-bold uppercase tracking-[0.16em] text-zinc-950 transition hover:bg-orange-300 disabled:cursor-wait disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting
              ? "Please wait..."
              : isRegistering
                ? "Register"
                : "Log in"}
          </button>
        </form>

        <div className="mt-6 border-t border-zinc-800 pt-5 text-center">
          <button
            className="text-xs uppercase tracking-wider text-zinc-400 hover:text-orange-300 disabled:opacity-60"
            disabled={isSubmitting}
            onClick={toggleMode}
            type="button"
          >
            {isRegistering ? "Back to log in" : "Create an account"}
          </button>
        </div>
      </section>
    </main>
  );
}

export default AuthPage;
