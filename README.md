# AI Engineer Intern - Technical Assessment

This project completes **both**:

- **Tech Assessment #1 (Frontend)**
- **Tech Assessment #2 (Backend)**

It is built as **one full-stack Next.js app** (frontend + backend in one project and one URL).

## Built By

**Sai Bharadwaj**

## PM Accelerator Info

PM Accelerator (Product Manager Accelerator) is a career accelerator helping aspiring and experienced professionals break into product and AI product roles through hands-on projects, mentorship, and community support.

LinkedIn: [Product Manager Accelerator](https://www.linkedin.com/school/product-manager-accelerator/)

---

## Tech Stack

- Frontend: **Next.js (React)** (JavaScript)
- Backend: **Next.js API Routes** (Node runtime)
- Database: **PostgreSQL (production)** via `DATABASE_URL` with **SQLite fallback (local dev)**
- APIs:
  - Open-Meteo (current weather, 5-day forecast, historical range weather)
  - OpenStreetMap Nominatim (geocoding + reverse geocoding)
  - Wikipedia REST API (location summary)
  - OpenStreetMap link + YouTube search links for location enrichment

---

## Features Implemented

## Tech Assessment #1 (Frontend)

- Location input supported:
  - City/Town
  - Zip/Postal (through geocoder search input)
  - Landmark/free-text
  - GPS coordinates via **Use My Current Location** button (browser geolocation)
- Current weather display
- **5-day forecast** display
- Responsive UI for desktop/tablet/mobile
- Error handling examples:
  - Invalid location
  - API/network failure
  - Geolocation permission denied

## Tech Assessment #2 (Backend)

- RESTful APIs for weather + persistence
- PostgreSQL-ready persistence with full **CRUD** (auto-falls back to SQLite locally)

### CRUD Behavior

- **CREATE**: Stores `location + date range + resolved coordinates + returned weather range data`
- **READ**: Fetch all records or one record
- **UPDATE**: Update location/date range with re-validation and refreshed weather payload
- **DELETE**: Delete record by id

### Validations

- Date format: `YYYY-MM-DD`
- Start date must be before or equal to end date
- Date range must not be in the future
- Date range max 31 days
- Location must resolve through geocoding (with fuzzy/best match behavior)

### Additional API Integration (2.2)

- Map URL for selected location
- YouTube location/travel/weather video search URL
- Wikipedia short summary for the place

### Data Export (2.3)

- Export persisted records to:
  - **JSON**
  - **CSV**
  - **Markdown**

---

## Project Structure

```text
AI Engineering Internship Techincal Assessment/
  frontend/
    app/
      api/
        health/route.js
        weather/search/route.js
        requests/route.js
        requests/[id]/route.js
        exports/[format]/route.js
      globals.css
      layout.js
      page.js
    lib/server/
      storage.js
      services/
      utils/
    package.json
```

---

## Run Locally

## Start the single app

```bash
cd "AI Engineering Internship Techincal Assessment/frontend"
npm install
npm run dev
```

App runs on `http://localhost:3000` and all API routes are under `http://localhost:3000/api/...`.

### Optional: Postgres setup (recommended for Vercel)

Set `DATABASE_URL` in your environment (or Vercel Project Settings -> Environment Variables).

Example local `.env.local`:

```bash
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DBNAME?sslmode=require
```

If `DATABASE_URL` is not set, the app uses local SQLite automatically.

---

## API Endpoints (Same Next.js app)

- `GET /api/health`
- `POST /api/weather/search`
  - body: `{ "location": "Chicago" }`
  - or: `{ "lat": 41.88, "lon": -87.62 }`
- `POST /api/requests` (Create)
- `GET /api/requests` (Read all)
- `GET /api/requests/:id` (Read one)
- `PUT /api/requests/:id` (Update)
- `DELETE /api/requests/:id` (Delete)
- `GET /api/exports/json`
- `GET /api/exports/csv`
- `GET /api/exports/md`

---

## Responsive Design Techniques Used

- CSS Grid with `auto-fit/minmax` for forecast and cards
- Flex layouts with wrapping for controls
- Mobile media queries for typography and spacing
- Horizontal scroll fallback for wide table

---

## Notes

- No Python/Java frontend framework was used.
- Real weather data is fetched from external APIs (not static).
- Single URL architecture: frontend and backend are served from the same Next.js app.
