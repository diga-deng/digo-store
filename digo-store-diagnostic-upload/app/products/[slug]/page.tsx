import { StoreCopy } from "@/components/StoreLanguage";
import Image from "next/image";
import { JourneyActions } from "@/components/JourneyActions";
import Link from "next/link";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { notFound } from "next/navigation";
import { ProductPurchase } from "@/components/ProductPurchase";
import { formatMoney } from "@/lib/money";
import { getProductBySlug } from "@/lib/supabase";
import { storefrontProduct } from "@/lib/storefront";
import type { Metadata } from "next";
import { jsonLdString, productDescription, productJsonLd } from "@/lib/product-facts";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const product = await getProductBySlug(params.slug);
  if (!product) return {};
  const description = productDescription(product);
  const path = `/products/${product.slug}`;
  return {
    title: product.brand ? `${product.name} — ${product.brand}` : product.name,
    description,
    alternates: { canonical: path },
    openGraph: { title: product.name, description, url: path, images: product.image_url ? [product.image_url] : undefined }
  };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const product = await getProductBySlug(params.slug);
  if (!product) notFound();
  return <main className="look-detail-shell">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(productJsonLd(storefrontProduct(product))) }}/>
    <Link className="text-link back-link" href="/shop"><ArrowLeft size={16}/><StoreCopy text={"All pieces"}/></Link>
    <div className="look-detail-grid product-detail-grid">
      <section><div className="piece-detail-photo">{product.image_url ? <Image src={product.image_url} alt={product.name} width={1200} height={1200} priority/> : <div className="catalog-type-visual"><span><StoreCopy text={"DIGO ·"}/> <StoreCopy text={product.category ?? "Accessory"}/></span><strong>{product.material ?? product.name}</strong><small><StoreCopy text={"Style"}/> {product.style_code ?? "—"} <StoreCopy text={"· Product photo coming soon"}/></small></div>}</div>
        <div className="styling-note"><span className="small-label"><StoreCopy text={"THE DETAILS"}/></span><dl className="piece-specs">{[["Material",product.material],["Size",product.dimensions],["Weight",product.weight],["Style",product.style_code]].map(([key,value]) => value ? <div key={key}><dt><StoreCopy text={key ?? ""}/></dt><dd>{value}</dd></div> : null)}</dl></div>
      </section>
      <section className="look-builder"><span className="small-label"><StoreCopy text={product.brand || 'BRAND NOT YET SUPPLIED'}/></span><h1>{product.name}</h1><p className="piece-price">{formatMoney(product.price_cents,product.currency)} <span><StoreCopy text={"Full product price ·"}/> {product.currency.toUpperCase()}</span></p>
        <p className="builder-intro">{product.material}{product.dimensions ? ` · ${product.dimensions}` : ""}</p>
        <div className="delivery-panel"><CalendarDays size={19}/><div><strong><StoreCopy text={"Stock and delivery to be confirmed"}/></strong><p><StoreCopy text={"Choose how you would like to buy. A reservation is a place in the queue, not a promise of immediate dispatch."}/></p></div></div>
        <JourneyActions product={storefrontProduct(product)}/>
        <ProductPurchase product={storefrontProduct(product)}/>
      </section>
    </div>
  </main>;
}
