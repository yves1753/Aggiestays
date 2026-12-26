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
    areaServed: BUSINESS.areaServed.map((name) => ({ "@type": "City", name })),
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
      addressCountry: "TZ",
    },
    brand: BUSINESS.name,
  };
}
