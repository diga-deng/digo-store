"use client";
import { useStoreCopy } from "@/components/StoreLanguage";
import Link from "next/link";
import { useId } from "react";
import { ArrowRight, RotateCcw, Clock3 } from "lucide-react";
import { formatMoney } from "@/lib/money";
import { reservationDescription, type PurchaseKind, type ReservationPlan } from "@/lib/purchase";

export function PurchaseOptions({ kind, plan, onKind, onPlan, total, deposit, currency = "usd", canReserve = true }: {
  kind: PurchaseKind; plan: ReservationPlan; onKind: (kind: PurchaseKind) => void;
  onPlan: (plan: ReservationPlan) => void; total: number; deposit: number; currency?: string; canReserve?: boolean;
}) {
  const tr = useStoreCopy();
  const group = useId();
  return <section className="purchase-section">
    <div className="purchase-section-heading"><h2>{tr("How would you like it?")}</h2><span className="preview-pill">{tr("Preview terms")}</span></div>
    <div className="purchase-options purchase-mode" aria-label={tr("Purchase type")}>
      <button className={kind === "reservation" ? "active" : ""} aria-pressed={kind === "reservation"} disabled={!canReserve} onClick={() => onKind("reservation")}>{tr("Reserve with a deposit")}</button>
      <button className={kind === "retail" ? "active" : ""} aria-pressed={kind === "retail"} onClick={() => onKind("retail")}>{tr("Pay in full")}</button>
    </div>
    {kind === "reservation" ? <>
      <fieldset className="reservation-choices"><legend>{tr("Choose your reservation")}</legend>
        {(["refundable", "committed"] as const).map(value => <label key={value} className={`reservation-choice ${plan === value ? "selected" : ""}`}>
          <input type="radio" name={group} value={value} checked={plan === value} onChange={() => onPlan(value)} />
          <span className="reservation-choice-copy"><span className="reservation-choice-title">{value === "refundable" ? <RotateCcw size={16}/> : <Clock3 size={16}/>}<strong>{tr(value === "refundable" ? "A · Refundable" : "B · Non-refundable")}</strong><b>{formatMoney(deposit,currency)}</b></span>
            <span>{tr(reservationDescription(value))}</span>
          </span>
        </label>)}
      </fieldset>
      <div className="deposit-breakdown"><div><span>{tr("Deposit today")}</span><strong>{formatMoney(deposit,currency)}</strong></div><div><span>{tr("Product balance later")}</span><strong>{formatMoney(Math.max(0,total-deposit),currency)}</strong></div></div>
      <p className="context-note">{tr("If Digo cannot supply your item, both options qualify for a deposit refund. Applicable consumer rights are unaffected. No automatic balance charge.")}</p>
      <div className="reservation-next"><Clock3 size={17}/><p><strong>{tr("After your deposit is confirmed")}</strong><span>{tr("You join the queue. Once your pieces are available, review the delivery details and pay the balance to prepare them for dispatch.")}</span></p></div>
      <Link href="/reservation-terms" className="text-link">{tr("Read reservation terms")} <ArrowRight size={14}/></Link>
    </> : <div className="reservation-next"><Clock3 size={18}/><p><strong>{tr("Full product price ·")} {formatMoney(total,currency)}</strong><span>{tr("Stock and delivery are not yet confirmed. Full-price checkout is currently available for testing only.")}</span></p></div>}
    <p className="purchase-fineprint">{tr("Shipping, tax and delivery dates must be confirmed before a real order. Paid reservations are not open yet.")}</p>
  </section>;
}
