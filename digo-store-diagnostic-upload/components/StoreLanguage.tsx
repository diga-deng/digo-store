"use client";
import { useEffect, useSyncExternalStore } from "react";
import language, { type StoreLocale } from "@/public/scene-experience/store-language";
import commerce from "@/lib/store-copy.json";

function subscribe(update: () => void) {
  window.addEventListener("digo-language", update);
  return () => window.removeEventListener("digo-language", update);
}
const serverLocale = (): StoreLocale => "en";
function useLocale() {
  return useSyncExternalStore(subscribe, language.get, serverLocale);
}
const chinese: Record<string,string> = commerce;
export function useStoreCopy() {
  const locale = useLocale();
  return (text: string) => locale === "zh-CN" ? chinese[text] ?? language.t(text, locale) : text;
}
export function StoreCopy({text}: {text:string}) {
  const translate = useStoreCopy();
  return <>{translate(text)}</>;
}
export function LanguagePicker() {
  const locale = useLocale();
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  return <label className="store-lang"><span className="store-lang-code" aria-hidden="true">{locale === "en" ? "EN" : "中文"}</span>
    <svg aria-hidden="true" viewBox="0 0 12 12"><path d="m3 4.5 3 3 3-3"/></svg>
    <select aria-label="选择语言 / Select language" value={locale} onChange={e=>language.set(e.target.value as StoreLocale)}>
      <option lang="zh-CN" value="zh-CN">简体中文</option><option lang="en" value="en">English</option>
    </select></label>;
}
