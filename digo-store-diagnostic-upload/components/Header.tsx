"use client";
import { useStoreCopy, LanguagePicker } from "@/components/StoreLanguage";
import { Sun, Bookmark, CalendarDays, ShoppingBag, Search, UserRound } from "lucide-react";
import { useCart } from "./CartProvider";
export function Header() {
  const tr = useStoreCopy();
  const cart = useCart();
  return <><header className="topbar editorial-topbar world-store-header"><div className="store-brand"><a href="/" className="brand" aria-label={tr("DIGO home")}>DIGO</a><LanguagePicker/></div>
    <nav className="nav" aria-label={tr("Shopping")}><a href="/#/search" className="header-icon" aria-label={tr("Search")}><Search size={20}/></a><button className="header-icon bag-button" onClick={() => cart.setOpen(true)} aria-label={`${tr("Open bag")} · ${cart.count}`}><ShoppingBag size={21}/><span>{cart.count}</span></button><a href="/#/account" className="header-icon" aria-label={tr("Account")}><UserRound size={20}/></a></nav>
  </header><nav className="world-store-lanes journey-store-nav digo-stage-nav" aria-label={tr("Main navigation")}><a href="/" aria-label={tr("Discover")}><Sun/><span>{tr("Discover")}</span></a><a href="/#/wardrobe" aria-label={tr("Wardrobe")}><Bookmark/><span>{tr("Wardrobe")}</span></a><a href="/#/plans" aria-label={tr("Plans")}><CalendarDays/><span>{tr("Plans")}</span></a></nav></>;
}
