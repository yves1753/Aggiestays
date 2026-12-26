import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverless = Boolean(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME);
const dataDir = serverless ? "/tmp/aggiestays" : path.join(__dirname, "data");
const filePath = path.join(dataDir, "bookings.json");

function ensureStore() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, "[]", "utf8");
}

function readAll() {
  ensureStore();
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(bookings) {
  ensureStore();
  fs.writeFileSync(filePath, JSON.stringify(bookings, null, 2), "utf8");
}

export function listBookings() {
  return readAll().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function getBooking(id) {
  return readAll().find((b) => b.id === id) || null;
}

export function createBooking(data) {
  const bookings = readAll();
  const booking = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    ...data,
  };
  bookings.push(booking);
  writeAll(bookings);
  return booking;
}

export function updateBooking(id, patch) {
  const bookings = readAll();
  const index = bookings.findIndex((b) => b.id === id);
  if (index === -1) return null;
  bookings[index] = { ...bookings[index], ...patch, updatedAt: new Date().toISOString() };
  writeAll(bookings);
  return bookings[index];
}

export function findBookingByStripeSession(sessionId) {
  return readAll().find((b) => b.stripeSessionId === sessionId) || null;
}

export function findBookingByTxRef(txRef) {
  return readAll().find((b) => b.id === txRef || b.mobileTxRef === txRef) || null;
}
