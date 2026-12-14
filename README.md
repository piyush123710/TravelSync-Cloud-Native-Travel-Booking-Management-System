# TravelSync — Cloud-Native Travel Booking & Management System

TravelSync is a full-stack travel booking, multi-leg itinerary planning, and customer management platform built with React 19, TypeScript, Redux Toolkit, React Router, Tailwind CSS, Express, and Firebase (Firestore & Google Authentication).

## Core Features

- **Overview Dashboard (`/`)**: Executive metrics across 15,480 synthetic archive reservations and live user bookings, curated international travel corridors, active workspace trips, and a real-time booking event feed.
- **Bookings & Global Archive (`/bookings`)**:
  - **My Workspace**: Create, edit, inspect, filter, transition statuses (`Pending` → `Confirmed` → `Checked In` → `Completed` / `Cancelled`), and delete reservations persisted in Firebase Firestore.
  - **Global Archive (15,480 Records)**: Search, filter by status, service type, and airport hub, sort, paginate, inspect multi-leg itineraries, export filtered CSVs, and clone archive records into your personal workspace.
- **Multi-Leg Itinerary Planner (`/itineraries`)**: View and manage chronological flight, rail, hotel, and ground transfer segments for workspace bookings or look up any archive PNR (`TS-10001` through `TS-25480`).
- **Travelers Directory (`/customers`)**: Manage traveler profiles, loyalty tiers (`Standard`, `Silver`, `Gold`, `Platinum`), preferred cabins, home hubs, and passport verification status in Firestore, with one-click reservation creation.
- **Operations & Analytics (`/analytics`)**: Aggregated volume breakdowns by service category, outbound/inbound hub traffic, and an interactive REST API latency benchmark tool.

## Architecture & Tech Stack

- **Frontend**: React 19, TypeScript, Redux Toolkit (`@reduxjs/toolkit`), React Router (`react-router-dom`), Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js + Express (`server.ts`) serving REST APIs and Vite middleware in development
- **Database & Auth**: Firebase Firestore (`firebase-blueprint.json`, hardened `firestore.rules`) and Firebase Google Sign-In

## Express REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check and total catalog record count |
| `GET` | `/api/catalog/bookings` | Paginated, searchable, and filterable query across 15,480 synthetic records |
| `GET` | `/api/catalog/bookings/:pnr` | Single reservation detail with generated multi-leg itinerary segments |
| `GET` | `/api/catalog/stats` | Aggregated counts, revenue volume, service breakdown, and hub traffic |
| `GET` | `/api/catalog/export.csv` | CSV export for filtered archive reservations |
| `GET` | `/api/routes/featured` | Featured international travel corridors |
| `GET` | `/api/events` | Recent booking lifecycle events |
| `POST` | `/api/events` | Publish a new booking lifecycle event |

## Firestore Data Model & Security

Collections defined in `firebase-blueprint.json` and enforced by `firestore.rules`:
- `/users/{userId}` — Owner-scoped user profile metadata
- `/customers/{customerId}` — Owner-isolated traveler directory records
- `/bookings/{bookingId}` — Owner-scoped reservations with status transition and terminal-state locking (`Completed` / `Cancelled`)
- `/bookings/{bookingId}/legs/{legId}` — Multi-leg itinerary segments gated by parent booking ownership and status

## Project Scripts

```bash
# Start full-stack development server (Express + Vite on port 3000)
npm run dev

# Type-check codebase
npm run lint

# Build production client bundle
npm run build

# Start production server
npm start
```

## Security Verification

Lint Firestore security rules with ESLint:

```bash
npx eslint firestore.rules
```

Review `firestore.rules` and `security_spec.md` in the Firebase Console before sharing the application broadly.
