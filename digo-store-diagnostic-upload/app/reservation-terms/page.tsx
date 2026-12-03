import { StoreCopy } from "@/components/StoreLanguage";
import Link from "next/link";
import { RESERVATION_TERMS_VERSION } from "@/lib/purchase";

export default function ReservationTermsPage() {
  return <main className="transaction-shell terms-shell"><Link className="text-link" href="/checkout"><StoreCopy text={"← Back to your bag"}/></Link>
    <span className="small-label"><StoreCopy text={"DIGO · RESERVATIONS"}/></span><h1><StoreCopy text={"A little clarity before you commit."}/></h1>
    <p className="notice-banner"><StoreCopy text={"Preview terms · Real payments are closed. These options describe the proposed flow for testing; final terms will be published before paid reservations open."}/></p>
    <section><h2><StoreCopy text={"A · Refundable reservation"}/></h2><p><StoreCopy text={"Your deposit is credited toward the product price. You may cancel for a deposit refund before paying the balance. Terms for returns after full payment will be shown before that payment."}/></p></section>
    <section><h2><StoreCopy text={"B · Non-refundable reservation"}/></h2><p><StoreCopy text={"Your confirmed deposit places you in the procurement queue and is credited toward the product price. The deposit is not refundable if you simply change your mind after payment."}/></p><p><StoreCopy text={"If Digo cannot supply the agreed item, the deposit is refundable under either option. This does not limit applicable consumer rights. Selecting B does not promise a discount, priority or delivery date."}/></p></section>
    <section><h2><StoreCopy text={"What happens next"}/></h2><ol><li><StoreCopy text={"Review the pieces, reservation type and deposit before entering Stripe checkout."}/></li><li><StoreCopy text={"A reservation joins the queue only after payment is verified and the order is recorded."}/></li><li><StoreCopy text={"Once stock is confirmed, review the exact pieces, delivery window, shipping, tax and remaining balance."}/></li><li><StoreCopy text={"Choose to pay the balance in a separate checkout. Digo does not automatically debit it. Dispatch follows confirmed payment and fulfilment checks."}/></li></ol><p><StoreCopy text={"If stock is already available, this flow can move directly from confirmed deposit to balance review. No second deposit is required."}/></p></section>
    <section><h2><StoreCopy text={"Before real reservations open"}/></h2><p><StoreCopy text={"Digo will publish the merchant identity, customer support contact, reservation deadline, delivery commitment, cancellation method and refund timing. The current preview does not create a paid reservation, allocate stock or request a refund."}/></p></section>
    <p className="context-note"><StoreCopy text={"Version:"}/> {RESERVATION_TERMS_VERSION}</p>
  </main>;
}
