/** Nightly USD rates used by the client for quotes. The server recomputes totals from the same IDs. */
export const DEFAULT_USD_TO_TZS = 2600;

export const NIGHTLY_USD: Record<string, number> = {
  "goba-lastanza": 120,
  "goba-lastanza-1br-pool": 100,
  "goba-lastanza-2br-duplex-pool": 150,
  "goba-lastanza-2br-luxury-pool": 160,
  kijitonyama: 90,
  "sinza-mapambano": 85,
  "morocco-square": 150,
  "moshi-town": 130,
};

export function nightsBetween(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  const start = new Date(`${checkIn}T00:00:00`);
  const end = new Date(`${checkOut}T00:00:00`);
  const days = Math.round((end.getTime() - start.getTime()) / 86_400_000);
  return Number.isFinite(days) ? days : 0;
}

export function quoteStay(apartmentId: string, checkIn: string, checkOut: string, usdToTzs = DEFAULT_USD_TO_TZS) {
  const nightlyUsd = NIGHTLY_USD[apartmentId];
  const nights = nightsBetween(checkIn, checkOut);
  if (!nightlyUsd || nights < 1) return null;
  const totalUsd = nightlyUsd * nights;
  const totalTzs = Math.round(totalUsd * usdToTzs);
  return { nightlyUsd, nights, totalUsd, totalTzs, usdToTzs };
}

export function formatUsd(amount: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount);
}

export function localISODate(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export function formatTzs(amount: number) {
  return `TZS ${new Intl.NumberFormat("en-TZ", { maximumFractionDigits: 0 }).format(amount)}`;
}
