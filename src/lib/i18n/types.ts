export type Locale = "id" | "en";

export const DEFAULT_LOCALE: Locale = "id";
export const LOCALE_COOKIE_NAME = "dompetku_locale";
export const LOCALE_STORAGE_KEY = "dompetku_locale";

export function isLocale(value: unknown): value is Locale {
  return value === "id" || value === "en";
}

export function resolveLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

/**
 * Mengubah tipe literal string bersarang menjadi tipe `string` agar
 * kamus bahasa lain (mis. `en`) wajib memiliki struktur key yang identik dengan `id`.
 */
export type DeepString<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? readonly DeepString<U>[]
    : T extends object
      ? { readonly [K in keyof T]: DeepString<T[K]> }
      : T;

/**
 * Mengganti placeholder `{key}` dalam string template dengan nilai dari `params`.
 */
export function interpolate(
  template: string,
  params: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = params[key];
    return value !== undefined ? String(value) : match;
  });
}
