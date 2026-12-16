import type { MetadataRoute } from "next";
import { looks } from "@/lib/looks";
import { absoluteUrl } from "@/lib/site";
import { getActiveProducts } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getActiveProducts();
  return [
    { url: absoluteUrl("/") },
    { url: absoluteUrl("/shop") },
    { url: absoluteUrl("/reservation-terms") },
    ...looks.map((look) => ({ url: absoluteUrl(`/looks/${look.slug}`) })),
    ...products.map((product) => ({
      url: absoluteUrl(`/products/${product.slug}`),
      lastModified: product.created_at ? new Date(product.created_at) : undefined
    }))
  ];
}
