import { looks } from "@/lib/looks";
import { formatMoney } from "@/lib/money";
import { productSummary } from "@/lib/product-facts";
import { absoluteUrl, SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE } from "@/lib/site";
import { storefrontProduct } from "@/lib/storefront";
import { getActiveProducts } from "@/lib/supabase";

export const dynamic = "force-dynamic";

// A plain-text guide for AI readers: what the site is and where each fact lives.
// Everything below is read from the same records the pages use.
export async function GET() {
  const products = (await getActiveProducts()).map(storefrontProduct);
  const lines = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_TAGLINE}. ${SITE_DESCRIPTION}`,
    "",
    "## Main pages",
    "",
    `- [Shop](${absoluteUrl("/shop")}): every piece currently listed, with its price.`,
    `- [Reservation terms](${absoluteUrl("/reservation-terms")}): how reserving a piece works.`,
    `- [Sitemap](${absoluteUrl("/sitemap.xml")}): every public page.`,
    "",
    "## Scenes",
    "",
    ...looks.map((look) => `- [${look.title}](${absoluteUrl(`/looks/${look.slug}`)}): ${look.subtitle}`),
    "",
    "## Pieces",
    "",
    "Each product page states the name, price and currency, and the material, size, weight and style code where the record has them.",
    "",
    ...products.map((product) => {
      const facts = [formatMoney(product.price_cents, product.currency), product.brand, productSummary(product)].filter(Boolean).join("; ");
      return `- [${product.name}](${absoluteUrl(`/products/${product.slug}`)}): ${facts}`;
    }),
    ""
  ];
  return new Response(lines.join("\n"), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
