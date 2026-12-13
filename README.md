# BinaGreen (بيننا)

**Your waste has value.** BinaGreen is a collaborative recycling marketplace for Greater Tunis. Households and businesses publish their sorted recyclable waste (plastic, glass, cardboard, used cooking oil, aluminium), and independent collectors book the lots on a map, pick them up, and pay in cash.

Built as a student project at SUP'COM Tunis.

---

## Table of contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Prerequisites](#prerequisites)
4. [Getting started (first run)](#getting-started-first-run)
5. [Using the app for the first time](#using-the-app-for-the-first-time)
6. [Project structure](#project-structure)
7. [Database](#database)
8. [API reference](#api-reference)
9. [Roles and permissions](#roles-and-permissions)
10. [Security notes](#security-notes)
11. [Troubleshooting](#troubleshooting)
12. [Roadmap](#roadmap)

---

## Features

- **Accounts and roles**: sign up as a *Household / Business* (publishes lots) or as a *Collector* (books lots).
- **Publish a lot** in 3 steps: material and quantity, address and time slot, summary. The estimated cash gain is computed from the rate table.
- **Interactive map** (Leaflet + OpenStreetMap) with filters by distance and by material.
- **Booking workflow**: `En attente` (waiting) → `Réservé` (booked) → `Collecté` (collected), with cancellation and deletion.
- **Privacy by design**: the owner's name, phone number and exact address are only revealed to the owner and to the collector who booked the lot.
- **Dashboard** tailored to each role (published lots for households, booked lots for collectors).
- **Information pages**: how it works, materials and price guide, FAQ and contact form.
- **Server-side validation and permissions**: every rule is enforced in the API, not only in the UI.

## Tech stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 16](https://nextjs.org) (App Router, route handlers) |
| UI | React 19, Tailwind CSS 4 |
| Map | [Leaflet](https://leafletjs.com) with OpenStreetMap tiles |
| Database | PostgreSQL |
| DB driver | [`pg`](https://node-postgres.com) (plain SQL, parameterised queries) |
| Auth | Own implementation: `scrypt` password hashing, session cookies stored in PostgreSQL |
| Language | TypeScript |
| Lint / format | Biome |

## Prerequisites

- **Node.js 20.9 or newer** and npm (`node -v` to check)
- **PostgreSQL 14 or newer**, installed and running (`psql --version` to check)
- **Git**

## Getting started (first run)

### 1. Clone and install

```bash
git clone https://github.com/nouhaghram/binagreen.git
cd binagreen
npm install
```

### 2. Create the database and a user

Open `psql` as the PostgreSQL superuser (on Windows: *SQL Shell (psql)*; elsewhere: `psql -U postgres`) and run:

```sql
CREATE USER binagreen_user WITH PASSWORD 'choose_a_password';
CREATE DATABASE binagreen OWNER binagreen_user ENCODING 'UTF8';
\q
```

### 3. Create the tables

From the project root, run the two scripts **in this order**:

```bash
psql -U binagreen_user -d binagreen -f db/schema.sql
psql -U binagreen_user -d binagreen -f db/auth.sql
```

Check that it worked:

```bash
psql -U binagreen_user -d binagreen -c "\dt"
```

You should see three tables: `listings`, `users` and `sessions`.

> **Note:** do not run `db/seed.sql` after `auth.sql`. Listings now belong to a user (`owner_id`), so the old demo rows are no longer valid. Create demo data by signing up in the app (see below).

### 4. Configure the environment

Create a file named `.env.local` at the project root (next to `package.json`):

```env
DATABASE_URL=postgresql://binagreen_user:choose_a_password@localhost:5432/binagreen
```

If your password contains special characters (`@`, `#`, `/`, `:`), URL-encode them (for example `@` becomes `%40`). `.env.local` is git-ignored, so your password is never published.

### 5. Start the development server

```bash
npm run dev
```

Open the exact address printed in the terminal, normally <http://localhost:3000>.

Whenever you edit `.env.local`, stop the server (Ctrl+C) and start it again.

### Other commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build |
| `npm start` | Run the production build |
| `npm run lint` | Check the code with Biome |
| `npm run format` | Format the code with Biome |

## Using the app for the first time

To see the whole workflow you need two accounts. Use a normal window and a private/incognito window, which have separate cookies.

1. **Window 1**: go to `/login`, choose *Sign up*, pick **Household / Business**, and create an account.
2. Open `/publish` and publish a lot.
3. **Window 2**: sign up as a **Collector**, then open *Find pickups*. The lot appears with the owner shown as "Particulier (masqué)".
4. Click **Reserve**. The owner's name, phone number and address are now visible to this collector only.
5. In the collector's *Dashboard*, click **Marquer collecté** once the pickup is done. The household's dashboard updates too.

Always use the same address (`localhost`, not `127.0.0.1`) in both windows, because cookies are tied to the host name.

## Project structure

```
binagreen/
├── app/
│   ├── page.tsx                 # Home: gain estimator
│   ├── how-it-works/            # Step-by-step explanation (household / collector)
│   ├── materials/               # Price guide and sorting tips
│   ├── publish/                 # 3-step form to publish a lot
│   ├── pickups/                 # Map, filters and list of lots
│   ├── dashboard/               # Role-based dashboard
│   ├── login/                   # Sign in / sign up
│   ├── help/                    # FAQ and contact form
│   ├── layout.tsx               # Root layout (providers, header, footer)
│   └── api/
│       ├── auth/                # register, login, logout, me
│       └── listings/            # list, create, update status, delete
├── components/                  # Header, Footer, ListingsMap, StatusBadge
├── context/
│   ├── AuthContext.tsx          # Current user + login / logout
│   └── BinaContext.tsx          # Listings loaded from the API
├── lib/
│   ├── db.ts                    # PostgreSQL connection pool
│   ├── auth.ts                  # Password hashing and sessions
│   ├── listings.ts              # SQL row → JSON, input validation
│   ├── materials.ts             # Materials, rates and minimum quantities
│   ├── geo.ts                   # District centres, distance (Haversine)
│   ├── http.ts                  # JSON error helper
│   └── types.ts                 # Shared types
├── db/
│   ├── schema.sql               # listings table
│   └── auth.sql                 # users, sessions, ownership columns
└── .env.local                   # Your local secrets (not committed)
```

`lib/materials.ts` is the single source of truth for materials and rates: change a price or add a material there.

## Database

```
users                          sessions
├── id (PK)                    ├── id (PK, SHA-256 of the cookie token)
├── name                       ├── user_id → users.id
├── email (unique)             ├── expires_at
├── phone                      └── created_at
├── password_hash
├── role: foyer | collecteur
└── created_at

listings
├── id (PK)
├── material_key, quantity, unit, rate, gain
├── district, address, lat, lng
├── slot_day, slot_time
├── status: En attente | Réservé | Collecté
├── owner_id → users.id          (who published the lot)
├── collector_id → users.id      (who booked it, nullable)
└── created_at, booked_at, collected_at
```

The gain is calculated by the server at publication time and the rate is stored with the lot, so later price changes do not alter existing listings.

## API reference

All endpoints return JSON. Errors have the form `{ "error": "message" }`.

### Authentication

| Method | URL | Body | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | `name, email, phone, password, role` | Create an account and log in |
| `POST` | `/api/auth/login` | `email, password` | Log in |
| `POST` | `/api/auth/logout` | none | Log out |
| `GET` | `/api/auth/me` | none | Current user, or `null` |

### Listings

| Method | URL | Who | Description |
|---|---|---|---|
| `GET` | `/api/listings` | Anyone | List lots (contact details filtered by viewer) |
| `POST` | `/api/listings` | Household | Create a lot |
| `PATCH` | `/api/listings/:id` | See below | Body `{ "action": "book" \| "complete" \| "cancel" }` |
| `DELETE` | `/api/listings/:id` | Owner | Delete a lot (not while booked) |

Example:

```bash
curl -X PATCH http://localhost:3000/api/listings/1 \
  -H "Content-Type: application/json" \
  -d '{"action":"book"}'
```

(Requires the session cookie of a collector, so it is easier to test from the browser.)

## Roles and permissions

| Action | Who is allowed |
|---|---|
| View lots | Everyone |
| See owner name, phone and address | The owner, and the collector who booked the lot |
| Publish a lot | A logged-in household |
| Delete a lot | Its owner, and only if it is not booked |
| Book a lot | A logged-in collector |
| Mark as collected | The collector who booked it |
| Cancel a booking | The collector who booked it, or the owner |

These rules are checked in the API routes with SQL conditions, so hiding a button in the UI is never the only protection.

## Security notes

- Passwords are hashed with `scrypt` and a random salt; they are never stored in clear text.
- The session cookie is `httpOnly` and `sameSite=lax` (and `secure` in production). The database only stores a SHA-256 hash of the token.
- All SQL uses parameterised queries (protection against SQL injection).
- Inputs are validated on the server; the browser is never trusted.
- Never commit `.env.local`. It is already covered by `.gitignore`.

## Troubleshooting

| Problem | Likely cause and fix |
|---|---|
| `ERR_CONNECTION_REFUSED` | The dev server is not running, or it runs on another port. Use the address printed after `npm run dev`. |
| `500` on `/api/...` | Read the terminal running `npm run dev`: the real error is printed there. |
| `relation "users" does not exist` | `db/auth.sql` was not run. See step 3. |
| `password authentication failed` | Wrong password in `DATABASE_URL`. Restart the server after editing `.env.local`. |
| `database "binagreen" does not exist` | Step 2 was skipped. |
| Accents displayed as `RÃ©servÃ©` | Re-run the SQL scripts; they set `UTF8` encoding. |
| Logged out right after signing up | Use the same address everywhere (`localhost`), cookies are per host. |
| `Map container is being reused` | Make sure `components/ListingsMap.tsx` uses Leaflet directly with cleanup (`map.remove()`). |
| `FATAL: An unexpected Turbopack error` | Delete the `.next` folder and restart. If it persists, use `next dev --webpack`. |

## Roadmap

- Collector verification by an administrator (`verified` flag)
- Login rate limiting and "forgot password" by email
- Cleanup of expired sessions
- Distance computed from the collector's real position
- Carbon-savings tracker and badges
- Database migrations tool (Prisma or Drizzle)
- Deployment: Vercel for the app, a hosted PostgreSQL (Neon, Supabase...) for the data

## Team

BinaGreen, SUP'COM Tunis.
