export const COLOR_THEME_IDS = [
  "terracotta",
  "sage",
  "ocean",
  "indigo",
  "plum",
  "amber",
] as const;

export type ColorThemeId = (typeof COLOR_THEME_IDS)[number];

export const DEFAULT_COLOR_THEME: ColorThemeId = "terracotta";
export const COLOR_THEME_STORAGE_KEY = "dompetku_color_theme";
export const COLOR_THEME_COOKIE_NAME = "dompetku_color_theme";

export interface ColorThemePreset {
  readonly id: ColorThemeId;
  readonly swatchLight: string;
  readonly swatchDark: string;
  readonly checkOnLight: string;
  readonly checkOnDark: string;
  readonly themeColorLight: string;
  readonly themeColorDark: string;
}

export const COLOR_THEME_PRESETS: readonly ColorThemePreset[] = [
  {
    id: "terracotta",
    swatchLight: "#B4432C",
    swatchDark: "#FFB4A4",
    checkOnLight: "#FFFFFF",
    checkOnDark: "#640D00",
    themeColorLight: "#FFF8F4",
    themeColorDark: "#151310",
  },
  {
    id: "sage",
    swatchLight: "#3B7A57",
    swatchDark: "#96D9B0",
    checkOnLight: "#FFFFFF",
    checkOnDark: "#05381F",
    themeColorLight: "#F5FAF6",
    themeColorDark: "#101512",
  },
  {
    id: "ocean",
    swatchLight: "#167496",
    swatchDark: "#8BD3F0",
    checkOnLight: "#FFFFFF",
    checkOnDark: "#003447",
    themeColorLight: "#F4F9FC",
    themeColorDark: "#0F1418",
  },
  {
    id: "indigo",
    swatchLight: "#4D5DB8",
    swatchDark: "#B8C3FF",
    checkOnLight: "#FFFFFF",
    checkOnDark: "#121E63",
    themeColorLight: "#F6F7FC",
    themeColorDark: "#11131A",
  },
  {
    id: "plum",
    swatchLight: "#94447F",
    swatchDark: "#F0B0DF",
    checkOnLight: "#FFFFFF",
    checkOnDark: "#480E3B",
    themeColorLight: "#FBF6FA",
    themeColorDark: "#161115",
  },
  {
    id: "amber",
    swatchLight: "#A16600",
    swatchDark: "#F5C16C",
    checkOnLight: "#FFFFFF",
    checkOnDark: "#422600",
    themeColorLight: "#FCF9F2",
    themeColorDark: "#15130E",
  },
] as const;

const COLOR_THEME_SET: ReadonlySet<string> = new Set(COLOR_THEME_IDS);

export function isColorThemeId(value: unknown): value is ColorThemeId {
  return typeof value === "string" && COLOR_THEME_SET.has(value);
}

export function resolveColorTheme(value: unknown): ColorThemeId {
  return isColorThemeId(value) ? value : DEFAULT_COLOR_THEME;
}

export function getColorThemePreset(id: ColorThemeId): ColorThemePreset {
  return (
    COLOR_THEME_PRESETS.find((preset) => preset.id === id) ??
    COLOR_THEME_PRESETS[0]
  );
}

/**
 * Script inline ringan yang berjalan sebelum first paint untuk memasang
 * `data-color-theme` pada <html> dan mencegah FOUC saat reload.
 */
export const COLOR_THEME_INIT_SCRIPT = `(function(){try{var k=${JSON.stringify(
  COLOR_THEME_STORAGE_KEY
)};var valid=${JSON.stringify(
  COLOR_THEME_IDS
)};var v=null;try{v=window.localStorage.getItem(k);}catch(e){}if(!v||valid.indexOf(v)===-1){var m=document.cookie.match(new RegExp("(?:^|; )"+k+"=([^;]*)"));if(m)v=decodeURIComponent(m[1]);}if(v&&valid.indexOf(v)!==-1&&v!==${JSON.stringify(
  DEFAULT_COLOR_THEME
)}){document.documentElement.dataset.colorTheme=v;}}catch(e){}})();`;
