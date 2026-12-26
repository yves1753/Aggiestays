export type PaymentMethod = "card" | "mobile_money" | "cash";
export type BookingStatus =
  | "pending_payment"
  | "pending_confirmation"
  | "confirmed"
  | "failed"
  | "cancelled";

export type Quote = {
  apartmentId: string;
  apartmentName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  nightlyUsd: number;
  totalUsd: number;
  totalTzs: number;
  usdToTzs: number;
};

export type Booking = {
  id: string;
  apartmentId: string;
  apartmentName: string;
  location?: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  guestName: string;
  email: string;
  phone: string;
  paymentMethod: PaymentMethod;
  currency: "USD" | "TZS" | null;
  amountUsd: number;
  amountTzs: number;
  status: BookingStatus;
  mobileMoneyNumber?: string;
  mobileNetwork?: string;
  createdAt: string;
  confirmedAt?: string;
};

export type MobileNetwork = "VODACOM" | "TIGO" | "AIRTEL";

export type PaymentsHealth = {
  ok: boolean;
  stripe: boolean;
  mobileMoney: boolean;
  apartments: number;
};

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

function guestError(message: string) {
  const text = message.toLowerCase();
  if (
    /stripe|flutterwave|flw_|secret_key|\.env|netlify|npm run|webhook|api key/.test(text)
  ) {
    return "Payment could not be completed. Please try another method or try again shortly.";
  }
  if (/failed to fetch|network|unavailable|503|500/.test(text)) {
    return "Payment could not be completed. Please try again shortly.";
  }
  return message;
}

export async function fetchPaymentsHealth() {
  const res = await fetch(`${API_BASE}/api/health`, {
    headers: { Accept: "application/json" },
  });
  const type = res.headers.get("content-type") || "";
  if (!res.ok || !type.includes("application/json")) {
    throw new Error("Payments API unavailable");
  }
  const data = (await res.json()) as PaymentsHealth;
  if (typeof data?.ok !== "boolean") {
    throw new Error("Payments API unavailable");
  }
  return data;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) {
      throw new Error(guestError(data.error || "Payment could not be completed. Please try again shortly."));
    }
    return data;
  } catch (err) {
    if (err instanceof Error && err.message && !/failed to fetch|network/i.test(err.message) && !/stripe|secret|\.env/i.test(err.message)) {
      throw err;
    }
    throw new Error(guestError(err instanceof Error ? err.message : "Payment could not be completed. Please try again shortly."));
  }
}

export function fetchQuote(input: {
  apartmentId: string;
  checkIn: string;
  checkOut: string;
}) {
  return request<Quote>("/api/quote", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function createCardCheckout(input: {
  apartmentId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  guestName: string;
  email: string;
  phone: string;
}) {
  return request<{ bookingId: string; url: string }>("/api/bookings/card", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function createMobileCheckout(input: {
  apartmentId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  guestName: string;
  email: string;
  phone: string;
  mobileMoneyNumber: string;
  mobileNetwork: MobileNetwork;
}) {
  return request<{
    bookingId: string;
    status: BookingStatus;
    redirectUrl?: string;
    message?: string;
  }>("/api/bookings/mobile", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function createCashBooking(input: {
  apartmentId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  guestName: string;
  email: string;
  phone: string;
}) {
  return request<{ bookingId: string; status: BookingStatus }>("/api/bookings/cash", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function fetchBooking(id: string) {
  return request<Booking>(`/api/bookings/${id}`);
}

export function syncStripeBooking(id: string, sessionId: string) {
  return request<Booking>(`/api/bookings/${id}/sync-stripe`, {
    method: "POST",
    body: JSON.stringify({ sessionId }),
  });
}

export function adminListBookings(adminKey: string) {
  return request<{ bookings: Booking[] }>("/api/admin/bookings", {
    headers: { "x-admin-key": adminKey },
  });
}

export function adminUpdateBooking(adminKey: string, id: string, action: "confirm" | "cancel") {
  return request<Booking>(`/api/admin/bookings/${id}/${action}`, {
    method: "PATCH",
    headers: { "x-admin-key": adminKey },
  });
}
