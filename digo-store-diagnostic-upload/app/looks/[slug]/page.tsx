import { storefrontProduct } from "@/lib/storefront";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { looks, getLookSlots } from "@/lib/looks";
import { getActiveProducts } from "@/lib/supabase";
import { LookBuilder } from "@/components/LookBuilder";
export const dynamic = "force-dynamic";
export function generateMetadata({params}: {params: {slug: string}}): Metadata {
  const look = looks.find(l => l.slug === params.slug);
  if (!look) return {};
  const path = `/looks/${look.slug}`;
  return { title: look.title, description: look.subtitle, alternates: { canonical: path }, openGraph: { title: look.title, description: look.subtitle, url: path } };
}
export default async function LookPage({params}: {params: {slug: string}}) {
  const look = looks.find(l => l.slug === params.slug);
  if (!look) notFound();
  return <LookBuilder look={look} slots={getLookSlots(look, (await getActiveProducts()).map(storefrontProduct))} />;
}
