function App() {
  return (
    <div className="min-h-screen bg-stone-50 text-stone-950">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <a className="text-lg font-bold tracking-tight" href="/">
          TBS<span className="text-orange-600">.</span>
        </a>
        <span className="text-sm text-stone-500">Event discovery</span>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-16">
        <section className="py-20 sm:py-28">
          <p className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] text-orange-700">
            Ticket Booking System
          </p>
          <h1 className="max-w-3xl text-5xl font-bold tracking-tight sm:text-7xl">
            Find your next live experience.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-stone-600">
            Your event discovery experience starts here. Upcoming events will
            appear once the frontend is connected to the API.
          </p>
        </section>

        <section
          aria-labelledby="upcoming-events-heading"
          className="border-t border-stone-200 pt-8"
        >
          <h2
            className="text-2xl font-semibold tracking-tight"
            id="upcoming-events-heading"
          >
            Upcoming events
          </h2>
          <p className="mt-2 text-stone-600">
            Event listings will be added here.
          </p>
        </section>
      </main>
    </div>
  );
}

export default App;
