import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
const usePostgres = Boolean(databaseUrl);

let sqliteDb = null;
let pgPool = null;
let initialized = false;
let initPromise = null;

function normalizeRecord(row) {
  return {
    ...row,
    id: Number(row.id),
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    weather_payload:
      typeof row.weather_payload === "string"
        ? JSON.parse(row.weather_payload)
        : row.weather_payload
  };
}

function getSqlite() {
  if (sqliteDb) return sqliteDb;
  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  sqliteDb = new Database(path.join(dataDir, "weather.db"));
  return sqliteDb;
}

function getPostgresPool() {
  if (pgPool) return pgPool;
  pgPool = new Pool({
    connectionString: databaseUrl,
    ssl: databaseUrl.includes("localhost") ? false : { rejectUnauthorized: false }
  });
  return pgPool;
}

export async function initStorage() {
  if (initialized) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    if (usePostgres) {
      const pool = getPostgresPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS weather_requests (
          id SERIAL PRIMARY KEY,
          location_input TEXT NOT NULL,
          normalized_location TEXT NOT NULL,
          latitude DOUBLE PRECISION NOT NULL,
          longitude DOUBLE PRECISION NOT NULL,
          start_date TEXT NOT NULL,
          end_date TEXT NOT NULL,
          weather_payload JSONB NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
      `);
    } else {
      const db = getSqlite();
      db.exec(`
        CREATE TABLE IF NOT EXISTS weather_requests (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          location_input TEXT NOT NULL,
          normalized_location TEXT NOT NULL,
          latitude REAL NOT NULL,
          longitude REAL NOT NULL,
          start_date TEXT NOT NULL,
          end_date TEXT NOT NULL,
          weather_payload TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
      `);
    }
    initialized = true;
  })();

  return initPromise;
}

export async function listRequests() {
  await initStorage();
  if (usePostgres) {
    const pool = getPostgresPool();
    const { rows } = await pool.query("SELECT * FROM weather_requests ORDER BY created_at DESC");
    return rows.map(normalizeRecord);
  }
  const db = getSqlite();
  return db
    .prepare("SELECT * FROM weather_requests ORDER BY created_at DESC")
    .all()
    .map(normalizeRecord);
}

export async function getRequestById(id) {
  await initStorage();
  if (usePostgres) {
    const pool = getPostgresPool();
    const { rows } = await pool.query("SELECT * FROM weather_requests WHERE id = $1", [id]);
    return rows[0] ? normalizeRecord(rows[0]) : null;
  }
  const db = getSqlite();
  const row = db.prepare("SELECT * FROM weather_requests WHERE id = ?").get(id);
  return row ? normalizeRecord(row) : null;
}

export async function createRequest(record) {
  await initStorage();
  if (usePostgres) {
    const pool = getPostgresPool();
    const { rows } = await pool.query(
      `
      INSERT INTO weather_requests (
        location_input, normalized_location, latitude, longitude,
        start_date, end_date, weather_payload, created_at, updated_at
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      RETURNING *;
      `,
      [
        record.location_input,
        record.normalized_location,
        record.latitude,
        record.longitude,
        record.start_date,
        record.end_date,
        record.weather_payload,
        record.created_at,
        record.updated_at
      ]
    );
    return normalizeRecord(rows[0]);
  }
  const db = getSqlite();
  const info = db
    .prepare(
      `
      INSERT INTO weather_requests (
        location_input, normalized_location, latitude, longitude,
        start_date, end_date, weather_payload, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `
    )
    .run(
      record.location_input,
      record.normalized_location,
      record.latitude,
      record.longitude,
      record.start_date,
      record.end_date,
      JSON.stringify(record.weather_payload),
      record.created_at,
      record.updated_at
    );
  return getRequestById(info.lastInsertRowid);
}

export async function updateRequest(id, record) {
  await initStorage();
  if (usePostgres) {
    const pool = getPostgresPool();
    const { rows } = await pool.query(
      `
      UPDATE weather_requests
      SET location_input = $1, normalized_location = $2, latitude = $3, longitude = $4,
          start_date = $5, end_date = $6, weather_payload = $7, updated_at = $8
      WHERE id = $9
      RETURNING *;
      `,
      [
        record.location_input,
        record.normalized_location,
        record.latitude,
        record.longitude,
        record.start_date,
        record.end_date,
        record.weather_payload,
        record.updated_at,
        id
      ]
    );
    return rows[0] ? normalizeRecord(rows[0]) : null;
  }
  const db = getSqlite();
  const result = db
    .prepare(
      `
      UPDATE weather_requests
      SET location_input = ?, normalized_location = ?, latitude = ?, longitude = ?,
          start_date = ?, end_date = ?, weather_payload = ?, updated_at = ?
      WHERE id = ?
      `
    )
    .run(
      record.location_input,
      record.normalized_location,
      record.latitude,
      record.longitude,
      record.start_date,
      record.end_date,
      JSON.stringify(record.weather_payload),
      record.updated_at,
      id
    );
  if (!result.changes) return null;
  return getRequestById(id);
}

export async function deleteRequest(id) {
  await initStorage();
  if (usePostgres) {
    const pool = getPostgresPool();
    const result = await pool.query("DELETE FROM weather_requests WHERE id = $1", [id]);
    return result.rowCount > 0;
  }
  const db = getSqlite();
  const result = db.prepare("DELETE FROM weather_requests WHERE id = ?").run(id);
  return result.changes > 0;
}
