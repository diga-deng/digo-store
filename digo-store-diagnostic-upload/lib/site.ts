// One place for the public name and address of the site, so every page,
// the sitemap and the machine-readable product data say the same thing.
// The name shown on the pages today. Renaming the site is a separate change:
// when it happens, this line changes together with the visible pages.
export const SITE_NAME = "DIGO";
export const SITE_TAGLINE = "A life that feels like you";
export const SITE_DESCRIPTION =
  "Discover scenes, make them your own, and bring a little of that world home.";

// The one address search engines and AI readers should treat as the home of
// each page. Other domains redirect here. Override per environment if needed.
export const SITE_URL = (process.env.NEXT_PUBLIC_CANONICAL_URL || "https://didigaga.com").replace(/\/+$/, "");

export function absoluteUrl(path = "/") {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

// Pages that are private to one visitor or only make sense mid-purchase.
export const PRIVATE_PATHS = ["/admin", "/api/", "/checkout", "/saved"];
