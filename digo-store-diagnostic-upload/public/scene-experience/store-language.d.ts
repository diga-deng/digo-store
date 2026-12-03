export type StoreLocale = "en" | "zh-CN";
declare const language: {
  get(): StoreLocale;
  set(locale: StoreLocale): void;
  t(value: string, locale?: StoreLocale): string;
  product(value: string, locale?: StoreLocale): string;
};
export default language;
