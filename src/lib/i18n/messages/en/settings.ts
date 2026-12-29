import type { DeepString } from "@/lib/i18n/types";
import type { idSettings } from "@/lib/i18n/messages/id/settings";

export const enSettings: DeepString<typeof idSettings> = {
  loadingAria: "Loading settings",
  title: "Settings",
  subtitle:
    "Manage your profile, language & theme preferences, app data, and account session.",
  profileHeading: "Profile & Account Status",
  badgeDemo: "Local Demo Mode",
  badgeCloud: "Cloud Synced",
  demoEmailDesc: "Sample data stored locally in this browser",
  cloudEmailFallback: "Connected Google account",
  demoSecurityNote:
    "While in Demo Mode, all changes are stored locally in your browser's localStorage. Sign in with Google anytime to save your data securely on Supabase.",
  cloudSecurityNote:
    "Your financial data is protected by Supabase Row Level Security (RLS) so only your account can view and modify it.",
  languageHeading: "Language",
  languageSubtitle:
    "Choose the interface language. Your own wallets, categories, and notes remain unchanged.",
  languageActiveLabel: "Active: {language}",
  languageRadiogroupAria: "Interface language options",
  languageIdLabel: "Bahasa Indonesia",
  languageIdDesc: "Tampilkan antarmuka dalam Bahasa Indonesia",
  languageEnLabel: "English",
  languageEnDesc: "Display the interface in English",
  languageSwitchedToast: "Language switched to English",
  themeHeading: "Appearance Theme",
  themeSubtitle: "Choose the color theme that feels most comfortable for you.",
  themeActiveLabel: "Active: {theme}",
  themeRadiogroupAria: "Appearance theme options",
  themeLightLabel: "Light",
  themeLightDesc: "Warm alabaster surfaces",
  themeDarkLabel: "Dark",
  themeDarkDesc: "Comfortable in low light",
  themeSystemLabel: "System",
  themeSystemDesc: "Follow device setting",
  themeToastLight: "Light theme enabled",
  themeToastDark: "Dark theme enabled",
  themeToastSystem: "Theme set to follow system",
  colorThemeHeading: "Theme Color",
  colorThemeSubtitle:
    "Choose a primary color palette crafted for both Light and Dark modes.",
  colorThemeActiveLabel: "Active: {color}",
  colorThemeRadiogroupAria: "App color theme options",
  colorThemeTerracotta: "Terracotta",
  colorThemeSage: "Sage",
  colorThemeOcean: "Ocean",
  colorThemeIndigo: "Indigo",
  colorThemePlum: "Plum",
  colorThemeAmber: "Amber",
  appInstallHeading: "Device App (PWA)",
  appInstallSubtitle:
    "Install DompetKu on your Android or device home screen to launch it full-screen like a native app.",
  appInstallBadgeInstalled: "Installed",
  appInstallBadgeReady: "Ready to Install",
  appInstallReadyTitle: "Install DompetKu on This Device",
  appInstallReadyDesc:
    "Faster access without the browser address bar, always up to date automatically.",
  appInstallAction: "Download App",
  appInstallInstalling: "Installing...",
  appInstallInstalledTitle: "DompetKu Is Installed",
  appInstallInstalledDesc:
    "You are currently running DompetKu in full-screen app mode on this device.",
  appInstallIosGuide:
    "On iPhone/iPad Safari: tap the Share button, then choose \"Add to Home Screen\".",
  appInstallManualGuide:
    "Open your browser menu (⋮ icon in the top-right), then select \"Install app\" or \"Add to Home screen\". Make sure the site is opened over HTTPS (e.g. Chrome on Android).",
  appInstallSuccessToast: "Installing DompetKu to your device.",
  appInstallDismissedToast: "App installation was cancelled.",
  dataHeading: "Data Management",
  dataDemoSubtitle:
    "Summary of local sample data currently stored in your browser.",
  dataCloudSubtitle: "Summary of your financial data stored on Supabase.",
  statWallets: "Wallets",
  statCategories: "Categories",
  statTransactions: "Transactions",
  statBudgets: "Budgets",
  statSchedules: "Schedules",
  exportTitle: "Download & Backup Data",
  exportSubtitle:
    "Download a full JSON backup, or a clean Excel (.xlsx) spreadsheet report with monthly filters.",
  downloadJson: "Download JSON",
  downloadExcelShort: "Download Excel",
  downloadExcelFull: "Download Excel (.xlsx)",
  preparingExport: "Preparing...",
  exportJsonSuccess: "JSON backup downloaded",
  exportJsonError: "Failed to export JSON data. Please try again.",
  exportXlsxEmpty: "No data available to export to Excel yet.",
  exportXlsxSuccess: "Excel (.xlsx) report downloaded",
  exportXlsxSuccessDesc:
    "Saved to {filename} (with built-in monthly filter in Excel).",
  exportXlsxError: "Failed to export Excel report. Please try again.",
  resetDemoTitle: "Reset Demo Sample Data",
  resetDemoSubtitle:
    "Restore all wallets, 6 months of transactions, budgets, and due schedules back to the initial sample data.",
  resetDemoAction: "Reset Demo Data",
  syncTitle: "Resync Data",
  syncSubtitle:
    "Fetch the latest data from Supabase if you accessed your account on another device.",
  syncAction: "Reload Data",
  syncing: "Syncing...",
  syncSuccess: "Data synced successfully.",
  syncError: "Failed to reload data. Check your internet connection.",
  sessionDemoHeading: "Exit Demo Mode",
  sessionCloudHeading: "Sign Out",
  sessionDemoSubtitle:
    "End your Demo Mode session and return to the landing page. Local sample data stays in your browser.",
  sessionCloudSubtitle:
    "End your session on this device and return to the landing page.",
  sessionDemoAction: "Exit Demo Mode",
  sessionCloudAction: "Sign Out",
  resetDialogTitle: "Reset Demo Mode Data?",
  resetDialogDescription:
    "All changes you made in Demo Mode (wallets, categories, transactions, budgets, and recurring schedules) will be reset to the initial sample data.",
  resetDialogConfirm: "Yes, Reset Data",
  signOutDemoDialogTitle: "Exit Demo Mode?",
  signOutCloudDialogTitle: "Sign Out of Account?",
  signOutDemoDialogDescription:
    "You will be redirected to the home page. You can enter Demo Mode again anytime.",
  signOutCloudDialogDescription:
    "Your Google account session in this browser will end. You will need to sign in again to access your data.",
  signOutDemoToast: "Exited Demo Mode.",
  signOutCloudToast: "You have been signed out.",
  signOutErrorToast: "Failed to sign out.",
};
