export const DEFAULT_USD_TO_TZS = Number(process.env.USD_TO_TZS || 2600);

export const APARTMENTS = {
  "goba-lastanza": { name: "Goba Lastanza Residence", location: "Goba Lastanza", pricePerNightUsd: 120 },
  "goba-lastanza-1br-pool": { name: "Goba Lastanza One Bedroom", location: "Goba Lastanza", pricePerNightUsd: 100 },
  "goba-lastanza-2br-duplex-pool": { name: "Goba Lastanza Duplex", location: "Goba Lastanza", pricePerNightUsd: 150 },
  "goba-lastanza-2br-luxury-pool": { name: "Goba Lastanza Luxury 2BR", location: "Goba Lastanza", pricePerNightUsd: 160 },
  kijitonyama: { name: "Kijitonyama Apartment", location: "Kijitonyama", pricePerNightUsd: 90 },
  "sinza-mapambano": { name: "Sinza Mapambano Apartment", location: "Sinza Mapambano", pricePerNightUsd: 85 },
  "morocco-square": { name: "Morocco Square Duplex", location: "Morocco Square", pricePerNightUsd: 150 },
  "moshi-town": { name: "Moshi Town Apartment", location: "Moshi Town", pricePerNightUsd: 130 },
};

export function nightsBetween(checkIn, checkOut) {
  const start = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  const days = Math.round((end.getTime() - start.getTime()) / 86_400_000);
  return Number.isFinite(days) ? days : 0;
}

export function buildQuote({ apartmentId, checkIn, checkOut }) {
  const apt = APARTMENTS[apartmentId];
  if (!apt) {
    return { error: "Unknown apartment" };
  }
  if (!checkIn || !checkOut) {
    return { error: "Check-in and check-out dates are required" };
  }
  const nights = nightsBetween(checkIn, checkOut);
  if (nights < 1) {
    return { error: "Check-out must be after check-in" };
  }
  const usdToTzs = DEFAULT_USD_TO_TZS;
  const totalUsd = apt.pricePerNightUsd * nights;
  const totalTzs = Math.round(totalUsd * usdToTzs);
  return {
    quote: {
      apartmentId,
      apartmentName: apt.name,
      location: apt.location,
      checkIn,
      checkOut,
      nights,
      nightlyUsd: apt.pricePerNightUsd,
      totalUsd,
      totalTzs,
      usdToTzs,
    },
  };
}
