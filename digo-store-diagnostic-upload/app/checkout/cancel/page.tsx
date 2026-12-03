import { StoreCopy } from "@/components/StoreLanguage";
import Link from "next/link";
export default function CheckoutCancelPage() {
  return <main className="shell"><section className="panel" style={{ marginTop: 40 }}>
    <h1><StoreCopy text={"Checkout cancelled"}/></h1><p><StoreCopy text={"Your cart is saved. You can review it and try again."}/></p>
    <Link className="button primary" href="/checkout"><StoreCopy text={"Return to checkout"}/></Link>
  </section></main>;
}
