import { absoluteUrl, SITE_NAME } from "./site";
import type { Product } from "./types";

// Only facts the product record actually holds. A field that is empty is left
// out rather than filled with a guess; stock and delivery are not stated here
// because the store has not published them yet.
export function productSummary(product: Product) {
  return [product.material, product.dimensions, product.weight].filter(Boolean).join(" · ");
}

export function productDescription(product: Product) {
  return (product.description?.trim() || productSummary(product) || product.name).slice(0, 300);
}

export function productJsonLd(product: Product) {
  const url = absoluteUrl(`/products/${product.slug}`);
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    url,
    description: productDescription(product),
    offers: {
      "@type": "Offer",
      url,
      price: (product.price_cents / 100).toFixed(2),
      priceCurrency: product.currency.toUpperCase(),
      seller: { "@type": "Organization", name: SITE_NAME }
    }
  };
  if (product.image_url) data.image = product.image_url;
  if (product.brand) data.brand = { "@type": "Brand", name: product.brand };
  if (product.style_code) data.sku = product.style_code;
  if (product.category) data.category = product.category;
  if (product.material) data.material = product.material;
  if (product.weight) data.weight = product.weight;
  if (product.dimensions) data.size = product.dimensions;
  return data;
}

// "</script>" inside a value would otherwise end the script tag early.
export function jsonLdString(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
