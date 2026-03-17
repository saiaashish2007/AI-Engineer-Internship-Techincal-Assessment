# AI Engineer Intern - Technical Assessment

This project completes **both**:

- **Tech Assessment #1 (Frontend)**
- **Tech Assessment #2 (Backend)**

It is built as **one full-stack weather app** with a React frontend and Node.js/Express backend.

## Built By

**Sai Bharadwaj**

## PM Accelerator Info

PM Accelerator (Product Manager Accelerator) is a career accelerator helping aspiring and experienced professionals break into product and AI product roles through hands-on projects, mentorship, and community support.

LinkedIn: [Product Manager Accelerator](https://www.linkedin.com/school/product-manager-accelerator/)

---

## Tech Stack

- Frontend: **React + Vite** (JavaScript)
- Backend: **Node.js + Express**
- Database: **SQLite** (`better-sqlite3`)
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
- SQLite persistence with full **CRUD**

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
  backend/
    src/
      server.js
      db.js
      services/
        geocode.js
        weather.js
        extras.js
      utils/
        validate.js
    package.json
  frontend/
    src/
      App.jsx
      main.jsx
      styles.css
    index.html
    vite.config.js
    package.json
```

---

## Run Locally

## 1) Start backend

```bash
cd "AI Engineering Internship Techincal Assessment/backend"
npm install
npm run dev
```

Backend runs on `http://localhost:4000`.

## 2) Start frontend

In a second terminal:

```bash
cd "AI Engineering Internship Techincal Assessment/frontend"
npm install
npm run dev
```

Frontend runs on `http://localhost:5173`.

---

## API Endpoints (Backend)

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
