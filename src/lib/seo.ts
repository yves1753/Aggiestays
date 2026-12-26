export const DEFAULT_SITE_URL = "https://aggiestays.netlify.app";

export const BUSINESS = {
  name: "Aggiestays",
  legalName: "Aggiestays",
  description:
    "Aggiestays is a luxury apartment rental company in Tanzania, offering fully furnished stays in Dar es Salaam and Moshi — including Goba Lastanza, Kijitonyama, Sinza Mapambano, Morocco Square, and Moshi Town.",
  telephone: "+255754255552",
  telephoneDisplay: "+255 754 255 552",
  whatsapp: "https://wa.me/255754255552",
  areaServed: ["Dar es Salaam", "Moshi"],
  neighborhoods: ["Goba Lastanza", "Kijitonyama", "Sinza Mapambano", "Morocco Square", "Moshi Town"],
};

/** City-level coordinates for local / map search (not a street address). */
export const GEO = {
  darEsSalaam: { lat: -6.7924, lng: 39.2083 },
  moshi: { lat: -3.3349, lng: 37.3404 },
};

export const PLACE_GEO: Record<string, { lat: number; lng: number; city: string }> = {
  "Goba Lastanza": { lat: -6.74, lng: 39.17, city: "Dar es Salaam" },
  Kijitonyama: { lat: -6.775, lng: 39.24, city: "Dar es Salaam" },
  "Sinza Mapambano": { lat: -6.78, lng: 39.23, city: "Dar es Salaam" },
  "Morocco Square": { lat: -6.778, lng: 39.266, city: "Dar es Salaam" },
  "Moshi Town": { lat: -3.335, lng: 37.34, city: "Moshi" },
};

export const APARTMENT_PATHS = [
  "/apartments/goba-lastanza",
  "/apartments/goba-lastanza-1br-pool",
  "/apartments/goba-lastanza-2br-duplex-pool",
  "/apartments/goba-lastanza-2br-luxury-pool",
  "/apartments/kijitonyama",
  "/apartments/sinza-mapambano",
  "/apartments/morocco-square",
  "/apartments/moshi-town",
];

export const PUBLIC_PATHS = ["/", "/apartments", "/locations", "/gallery", "/contact", ...APARTMENT_PATHS];

export function siteUrl() {
  const env = (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/$/, "");
  if (typeof window !== "undefined" && window.location?.origin) {
    const origin = window.location.origin.replace(/\/$/, "");
    if (!origin.includes("localhost") && !origin.includes("127.0.0.1")) return origin;
  }
  return env || DEFAULT_SITE_URL;
}

export function absoluteUrl(path = "/", origin = siteUrl()) {
  if (path.startsWith("http")) return path;
  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}

export function businessJsonLd(origin = siteUrl()) {
  return {
    "@context": "https://schema.org",
    "@type": ["LodgingBusiness", "VacationRental"],
    name: BUSINESS.name,
    legalName: BUSINESS.legalName,
    description: BUSINESS.description,
    url: origin,
    telephone: BUSINESS.telephone,
    image: absoluteUrl("/photos/goba-exterior.webp", origin),
    priceRange: "$$",
    currenciesAccepted: "USD, TZS",
    paymentAccepted: "Credit Card, Debit Card, Mobile Money, Cash",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Dar es Salaam",
      addressRegion: "Dar es Salaam",
      addressCountry: "TZ",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: GEO.darEsSalaam.lat,
      longitude: GEO.darEsSalaam.lng,
    },
    hasMap: `https://www.google.com/maps/search/?api=1&query=${GEO.darEsSalaam.lat},${GEO.darEsSalaam.lng}`,
    areaServed: [
      {
        "@type": "City",
        name: "Dar es Salaam",
        geo: { "@type": "GeoCoordinates", latitude: GEO.darEsSalaam.lat, longitude: GEO.darEsSalaam.lng },
      },
      {
        "@type": "City",
        name: "Moshi",
        geo: { "@type": "GeoCoordinates", latitude: GEO.moshi.lat, longitude: GEO.moshi.lng },
      },
    ],
    knowsAbout: [
      "luxury apartments Tanzania",
      "furnished apartments Dar es Salaam",
      "vacation rental Moshi",
      "Goba Lastanza apartments",
    ],
    contactPoint: {
      "@type": "ContactPoint",
      telephone: BUSINESS.telephone,
      contactType: "reservations",
      availableLanguage: ["en", "sw"],
    },
  };
}

export function websiteJsonLd(origin = siteUrl()) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: BUSINESS.name,
    url: origin,
    potentialAction: {
      "@type": "SearchAction",
      target: `${origin}/apartments`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function apartmentJsonLd(apt: {
  name: string;
  description: string;
  location: string;
  photos?: string[];
  id: string;
}, origin = siteUrl()) {
  const photo = apt.photos?.[0] ? absoluteUrl(apt.photos[0], origin) : absoluteUrl("/photos/goba-exterior.webp", origin);
  return {
    "@context": "https://schema.org",
    "@type": "Accommodation",
    name: apt.name,
    description: apt.description,
    url: absoluteUrl(`/apartments/${apt.id}`, origin),
    image: photo,
    address: {
      "@type": "PostalAddress",
      addressLocality: apt.location,
      addressRegion: PLACE_GEO[apt.location]?.city || "Dar es Salaam",
      addressCountry: "TZ",
    },
    geo: PLACE_GEO[apt.location]
      ? {
          "@type": "GeoCoordinates",
          latitude: PLACE_GEO[apt.location].lat,
          longitude: PLACE_GEO[apt.location].lng,
        }
      : undefined,
    brand: BUSINESS.name,
  };
}

export function faqJsonLd(faqs: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export function locationsJsonLd(origin = siteUrl()) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Aggiestays locations in Tanzania",
    itemListElement: Object.entries(PLACE_GEO).map(([name, geo], i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Place",
        name,
        address: {
          "@type": "PostalAddress",
          addressLocality: geo.city,
          addressCountry: "TZ",
        },
        geo: { "@type": "GeoCoordinates", latitude: geo.lat, longitude: geo.lng },
        url: absoluteUrl("/locations", origin),
      },
    })),
  };
}
