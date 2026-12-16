import type { Metadata } from "next";
import { storefrontProduct } from "@/lib/storefront";
import { getActiveProducts } from "@/lib/supabase";
import { ShopBrowser } from "@/components/ShopBrowser";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Shop", description: "Every piece currently listed, with its price.", alternates: { canonical: "/shop" } };
export default async function ShopPage() { return <ShopBrowser products={(await getActiveProducts()).map(storefrontProduct)} />; }
