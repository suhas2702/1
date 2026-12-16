# Sweety — Blood Glucose Tracker

A small, private-by-account glucose tracking app built with React, Express and PostgreSQL. Each account can record one reading in each of four daily slots and review daily, month-to-date and previous-month summaries.

## Requirements

- Node.js 20 or later and npm
- PostgreSQL 14 or later (or Docker Desktop for the optional Compose setup)

## Install and run

1. Copy `.env.example` to `.env`. Set `DATABASE_URL` to your PostgreSQL connection string and replace `JWT_SECRET` with a long random secret. Keep `.env` private.
2. Create the database named `sweety` (or use a different name and update `DATABASE_URL`).
3. Install dependencies: `npm install`
4. Create the tables: `npm run db:init`
5. Optionally create the demo account: `npm run seed`
6. Start the API and frontend: `npm run dev`
7. Open <http://localhost:5173>.

The API listens on port 4000 by default. To use Docker for PostgreSQL, run `docker compose up -d db`, then continue from step 3. Stop it with `docker compose down` (add `-v` only if you intend to remove the local database volume).

## Demo account

After running the seed command, log in with:

- Email: `demo@sweety.app`
- Password: `SweetyDemo2026!`

The seed script resets that demo user's readings and creates four readings for the current date. It is safe to rerun, but do not use its demo password for a real account.

## Tests and production build

- `npm test` runs the API validation and report-range unit tests.
- `npm run build` creates the optimized React client in `client/dist`.
- `npm run start -w server` starts the API after dependencies and `.env` are configured.

## API overview

- `POST /api/auth/register` and `POST /api/auth/login`
- `GET /api/readings?page=1&limit=20`, `POST /api/readings`
- `PUT /api/readings/:id`, `DELETE /api/readings/:id`
- `GET /api/reports/daily?selected=YYYY-MM-DD`
- `GET /api/reports/mtd?selected=YYYY-MM-DD`
- `GET /api/reports/monthly?selected=YYYY-MM-DD`

Reading and report routes require `Authorization: Bearer <token>`. The API applies ownership filtering to every reading operation. Passwords are hashed with bcrypt, and the database also enforces valid slots, value range and one reading per user, date and slot.

## Notes

- Dates are calendar dates in the user's local context; PostgreSQL stores readings as `DATE`, without timezone conversion. The client sends its UTC offset so the API can check future dates against that local calendar day.
- A reading value is a whole number from 40 through 600 mg/dl. Each of the four named slots can be used once per date. Updating a reading keeps the same four-slot limit through the unique database constraint.
- Month-to-date includes the selected date. “Previous month” means the complete calendar month before the selected date's month.
- This is a tracking aid, not a diagnostic or treatment tool. The app does not set medical targets or provide clinical advice.
- With more time: add integration tests against a disposable PostgreSQL database, refresh-token/session hardening, accessibility review, and a chart for longer-term trends. Capture screenshots after starting the app locally; screenshots are not included in this source-only deliverable.
