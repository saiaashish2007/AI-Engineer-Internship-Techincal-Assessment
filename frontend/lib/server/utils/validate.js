function isIsoDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function validateDateRange(startDate, endDate) {
  if (!isIsoDate(startDate) || !isIsoDate(endDate)) {
    throw new Error("Dates must be in YYYY-MM-DD format.");
  }

  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  const today = new Date();
  const todayUtc = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new Error("Invalid date range.");
  }
  if (start > end) {
    throw new Error("Start date must be before or equal to end date.");
  }
  if (end > todayUtc) {
    throw new Error("Date range for persisted records must not be in the future.");
  }

  const days = Math.floor((end - start) / (24 * 60 * 60 * 1000)) + 1;
  if (days > 31) {
    throw new Error("Date range must be 31 days or fewer.");
  }
}

export function requireNonEmptyLocation(location) {
  if (!location || typeof location !== "string" || !location.trim()) {
    throw new Error("Location is required.");
  }
}
