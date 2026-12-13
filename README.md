# Ticket Booking System

A ticket-booking application with an Express REST API and a React/Vite/Tailwind frontend for managing events, users, and bookings.

## Reviewer Guide: How to Check the App

### Open the app

- Frontend: [Ticket Booking System](https://ticketbookingsystem-1-74c7.onrender.com)
- Backend health check: [API health](https://ticketbookingsystem-3t2l.onrender.com/health)

### Check admin features

The seed command creates an admin using `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

- admin  email: `admin@example.com`
- admin password: `DemoAdmin123!`

These are the seeded admin credentials. Sign in to create, edit, or delete events and add seats.

### Check the user flow

1. Select **Create an account** and register with a name, email, and password.
2. Return to **Log in** and sign in with the account you just created.
3. Browse and filter events, book tickets, then check **My bookings** to view or cancel an eligible booking.

## Architecture

The backend uses a small layered structure: Express routes map URLs to controller functions, middleware handles authentication and errors, and controllers perform validation and database operations.

```mermaid
flowchart LR
    Client["React + Tailwind client"]
    Routes["Express routes"]
    Auth["verifyJWT / adminOnly"]
    Controllers["Controllers"]
    Errors["Error middleware"]
    DB[("SQLite database")]

    Client -->|"HTTP + JSON, Bearer JWT"| Routes
    Routes --> Auth
    Auth --> Controllers
    Controllers --> DB
    Routes -. "public routes skip auth" .-> Controllers
    Controllers -->|"errors"| Errors
    Errors -->|"JSON error response"| Client
    Controllers -->|"JSON response"| Client
```

### Booking transaction

Booking and cancellation each run their related database writes in a SQLite transaction. If an operation fails, the transaction rolls back rather than leaving only part of the change applied.

```mermaid
flowchart TD
    B["POST /api/events/:id/book"] --> V["Validate ticket count and future event"]
    V --> D["Transaction: decrement seats only if enough remain"]
    D --> I["Insert confirmed booking"]
    I --> C["Commit and return booking"]

    X["POST /api/bookings/:id/cancel"] --> O["Transaction: load booking and verify owner"]
    O --> T["Check event has not started"]
    T --> S["Change confirmed booking to cancelled"]
    S --> R["Return its seats to the event"]
    R --> K["Commit and return updated booking"]
```

## Authentication

1. `POST /api/auth/register` creates a regular user and stores a bcrypt-hashed password. It does not log the user in automatically.
2. `POST /api/auth/login` checks the password and returns a JWT containing the user's ID and role. The current token lifetime is one day.
3. For protected endpoints, send `Authorization: Bearer <token>`. `verifyJWT` verifies the token with `JWT_SECRET` and adds the ID and role to the request.
4. Admin-only event-management endpoints also use `adminOnly`, which checks that the verified token role is `admin`.
5. Create the initial admin using the seed command in [Setup](#setup-and-run).

## API endpoints

All paths are relative to the backend host, for example `http://localhost:3000`.

| Method | Path | Purpose | Access |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Register a regular user | Public |
| `POST` | `/api/auth/login` | Verify credentials and return a JWT | Public |
| `GET` | `/health` | Check that the API is responding | Public |
| `GET` | `/api/events` | List upcoming events | Authenticated user |
| `GET` | `/api/events/search` | Search/filter events by name, venue, category, dates, or price | Authenticated user |
| `POST` | `/api/events/:id/book` | Book one or more tickets | Authenticated user |
| `GET` | `/api/bookings/me` | List the signed-in user's bookings | Authenticated user |
| `POST` | `/api/bookings/:id/cancel` | Cancel the signed-in user's booking | Authenticated user (owner only) |
| `POST` | `/api/events` | Create an event | Admin |
| `PUT` | `/api/events/:id` | Update event fields | Admin |
| `DELETE` | `/api/events/:id` | Delete an event | Admin |
| `POST` | `/api/events/:id/add-seats` | Add seats to an event | Admin |

## Business rules implemented

- New accounts are regular users; duplicate email addresses are rejected.
- Event codes must be unique. Event creation and updates require a future event date; event categories are `concert`, `conference`, `sports`, and `theatre`.
- Event listings include future events. Search supports partial name/venue matching, exact category matching, date bounds, and price bounds.
- Booking requires a positive whole-number ticket count and a future event. The API checks and decrements available seats and inserts the booking in one transaction; insufficient seats do not create a booking or change the seat count.
- A user can view only their own bookings and cancel only their own booking before the event starts.
- Cancellation changes a confirmed booking to `cancelled` and restores its seats in one transaction. A second cancellation cannot restore seats again.
- Admins can create, update, and delete events, and add a positive whole number of seats.

## Technology and design choices

| Technology | Use in this project |
| --- | --- |
| Node.js | Runs the JavaScript backend and its tooling. |
| Express | Provides the HTTP server, route composition, middleware, and JSON API. |
| SQLite (`better-sqlite3`) | Stores users, events, and bookings in a local relational database; transactions keep booking updates together. |
| React | Builds the client UI in `frontend/`. |
| Vite | Runs the frontend development server and creates production builds. |
| Tailwind CSS | Provides utility-first styling through the Vite plugin. |
| Jest | Runs the backend test suites. |
| Supertest | Exercises Express endpoints in tests without starting a separate server. |
| `jsonwebtoken` and `bcryptjs` | Sign/verify JWTs and hash/compare passwords. |

## Project structure

```text
.
├── README.md
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── src/
│   └── vite.config.js
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── constants.js
│   │   ├── controllers/
│   │   ├── db/
│   │   ├── middlewares/
│   │   ├── routes/
│   │   └── utils/
│   └── tests/
└── prompts/
```

- `backend/src/app.js` configures Express, CORS, JSON parsing, API routes, and error handling. `server.js` starts listening on the configured port.
- `backend/src/routes/` declares endpoint paths and attaches the relevant auth middleware and controller.
- `backend/src/controllers/` implements registration/login, event management/search, and booking/cancellation behavior.
- `backend/src/middlewares/` contains JWT/role checks and the shared error response handler.
- `backend/src/db/` opens SQLite, creates the tables if needed, and contains the admin seed script.
- `backend/src/utils/` contains shared API response/error helpers and async route handling.
- `backend/tests/` contains Jest and Supertest tests, plus test database setup.
- `frontend/src/` contains the React entry point, starter page, and Tailwind stylesheet.
- `prompts/` contains project prompt/session material; it is not part of the running API.

## Setup and run

Requirements: Node.js and npm.

1. Install backend dependencies:

   ```sh
   cd backend
   npm install
   ```

2. Copy `backend/.env.example` to `backend/.env` and set your own values:

   ```dotenv
   PORT=3000
   CORS_ORIGIN=http://localhost:5173
   JWT_SECRET=replace-with-a-long-random-secret
   DB_PATH=./data/app.db
   ADMIN_EMAIL=admin@example.com
   ADMIN_PASSWORD=DemoAdmin123!
   ```

   `DB_PATH` is resolved relative to the backend directory unless it is an absolute path. Keep `.env` private and do not commit real credentials. The example also contains `JWT_EXPIRES_IN`, but the current login code sets token expiry to one day directly and does not read that variable.

3. Create the admin account using the configured `ADMIN_EMAIL` and `ADMIN_PASSWORD`:

   ```sh
   npm run seed:admin
   ```

   The seed script creates an admin with a hashed password. If that email already belongs to a regular user, it reports the conflict and makes no changes.

   Local demo admin login:

   ```text
   Email: admin@example.com
   Password: DemoAdmin123!
   ```

   These credentials are for local development only. Replace them before deploying, and use the values configured in `backend/.env` when they differ.

4. In Terminal 1, start the API:

   ```sh
   npm run dev
   ```

   The API listens on `http://localhost:3000` by default. Use `npm start` to run it without nodemon.

5. In Terminal 2, install and start the frontend:

   ```sh
   cd frontend
   npm install
   npm run dev
   ```

   Vite serves the frontend at `http://localhost:5173` by default. The API URL defaults to `http://localhost:3000`; copy `frontend/.env.example` to `frontend/.env` to override it with `VITE_API_URL`. Run `npm run build` to create a production build and `npm run preview` to serve it locally.

## Deployment on Render

### Live application

- Frontend: [https://ticketbookingsystem-1-74c7.onrender.com](https://ticketbookingsystem-1-74c7.onrender.com)
- Backend API: [https://ticketbookingsystem-3t2l.onrender.com](https://ticketbookingsystem-3t2l.onrender.com)
- Health check: [https://ticketbookingsystem-3t2l.onrender.com/health](https://ticketbookingsystem-3t2l.onrender.com/health)

### Frontend static site

Configure the Render frontend site with:

- Root directory: `frontend`
- Build command: `npm install && npm run build`
- Publish directory: `dist`
- Environment variable: `VITE_API_URL=https://ticketbookingsystem-3t2l.onrender.com`

`VITE_API_URL` is used during the Vite build, so rebuild/redeploy the frontend after changing it.

### Backend web service

Configure the Render web service with:

- Root directory: `backend`
- Build command: `npm install`
- Start command: `npm run seed:admin && npm start`

Set these environment variables in Render:

- `CORS_ORIGIN=https://ticketbookingsystem-1-74c7.onrender.com`
- `JWT_SECRET` to a strong, unique secret
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` to the production admin credentials
- `DB_PATH` to the SQLite file path

The seed command creates the admin from `ADMIN_EMAIL` and `ADMIN_PASSWORD` before starting the API. The server uses Render's `PORT` environment variable. SQLite data on the service's default filesystem may not persist across redeploys; use a persistent disk and point `DB_PATH` to its mount path if the database must be retained.

## Test report

The backend uses a red/green workflow: add a focused test first and confirm it fails for the missing behavior, implement the smallest change to make it pass, then refactor while keeping the tests green. Frontend smoke tests use Node's built-in test runner.

- Backend: **6 suites passed, 29 tests passed**
- Frontend: **5 tests passed**

Run the backend tests from the `backend` directory:

```sh
npm test
```

Run the frontend smoke tests from the repository root:

```sh
node --test --test-concurrency=1 frontend/tests/*.test.js
```

Backend tests use per-suite SQLite test databases and cover authentication, admin seeding, event operations, booking/cancellation rules, and the health endpoint.

## My AI Usage

Tools I used: GitHub Copilot in VS Code and Muse

Copilot wrote the code and tests from my instructions. My workflow was test first :  I gave Copilot the test cases for a feature, ran them red, committed the failing tests, then asked for the smallest implementation to make them pass and committed again with the test result in the message. I reviewed the output each time and decided the design points myself, like keeping verifyJWT and adminOnly separate, seeding admin through a script instead of public registration, and doing seat decrement plus booking insert in one transaction. Auth middleware I wrote myself along with few other important features like registration controller and login controller.

I used Muse for planning the order of work, frontend structure, deployment setup, and debugging guidance.

**My reflection:**
 AI helped me speed up the boilerplate and tests part. It slowed me down in the explanation and prompting part, because I had to understand what I was asking for before giving the prompt. I learned about Jest and admin seeding during this project. Using both AI and writing some code myself is a good balance. Test first is a good approach to get the desired output from AI rather than garbage, because the failing test tells the AI exactly what to build.

## Known limitations and future improvements

- SQLite and a local database file are suitable for this small project, but would need deployment and concurrency planning for a larger service.
- The database tables are initialized in code; there is no versioned migration system yet.
- The API currently has no pagination.
