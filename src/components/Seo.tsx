import { Helmet } from "react-helmet-async";
import { absoluteUrl, businessJsonLd, GEO, siteUrl, websiteJsonLd } from "@/lib/seo";

export function Seo({
  title,
  description,
  path = "/",
  image = "/photos/goba-exterior.webp",
  noindex = false,
  jsonLd,
}: {
  title: string;
  description: string;
  path?: string;
  image?: string;
  noindex?: boolean;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}) {
  const origin = siteUrl();
  const url = absoluteUrl(path, origin);
  const imageUrl = absoluteUrl(image, origin);
  const scripts = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];

  return (
    <Helmet>
      <html lang="en" />
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      <meta name="robots" content={noindex ? "noindex, nofollow" : "index, follow"} />
      <meta name="author" content="Aggiestays" />
      <meta name="geo.region" content="TZ" />
      <meta name="geo.placename" content="Dar es Salaam, Moshi" />
      <meta name="geo.position" content={`${GEO.darEsSalaam.lat};${GEO.darEsSalaam.lng}`} />
      <meta name="ICBM" content={`${GEO.darEsSalaam.lat}, ${GEO.darEsSalaam.lng}`} />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="Aggiestays" />
      <meta property="og:locale" content="en_US" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={imageUrl} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={imageUrl} />
      {!noindex && (
        <script type="application/ld+json">{JSON.stringify(businessJsonLd(origin))}</script>
      )}
      {!noindex && path === "/" && (
        <script type="application/ld+json">{JSON.stringify(websiteJsonLd(origin))}</script>
      )}
      {scripts.map((data, i) => (
        <script key={i} type="application/ld+json">{JSON.stringify(data)}</script>
      ))}
    </Helmet>
  );
}
