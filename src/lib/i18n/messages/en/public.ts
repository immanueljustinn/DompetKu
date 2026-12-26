import type { DeepString } from "@/lib/i18n/types";
import type { idPublic } from "@/lib/i18n/messages/id/public";

export const enPublic: DeepString<typeof idPublic> = {
  auth: {
    googleDefaultLabel: "Sign in with Google",
    googleConnecting: "Connecting...",
    supabaseConfigErrorTitle: "Supabase configuration is incomplete.",
    supabaseConfigErrorDesc:
      "Make sure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are set in .env.local, or use Demo Mode.",
    googleLoginErrorTitle: "Failed to start Google sign-in.",
    googleLoginErrorDesc:
      "Check your Google OAuth configuration in the Supabase Dashboard.",
    demoDefaultLabel: "Try Demo Mode",
    demoLoading: "Loading Demo Data...",
    demoSuccessTitle: "Demo Mode active",
    demoSuccessDesc:
      "Sample data is stored locally in your browser and can be reset anytime.",
    demoErrorTitle: "Failed to activate Demo Mode. Please try again.",
  },
  login: {
    errorMissingCode:
      "Google authentication code was not found. Please try signing in again.",
    errorCallbackFailed:
      "Google sign-in failed or was cancelled. Please try again or use Demo Mode.",
    errorGeneric: "Something went wrong while signing in. Please try again.",
    homeShort: "Home",
    backToHome: "Back to Home",
    editorialAria: "DompetKu overview",
    headline: "Track Daily Spending, Stay on Budget.",
    subheadline:
      "Track income, expenses, and monthly budgets in one place.",
    sampleBalanceLabel: "Sample Demo Balance",
    sampleDelta: "+Rp 5.08M",
    featureWalletsLabel: "Wallets",
    featureWalletsValue: "Cash, Bank, E-Wallet",
    featureBudgetsLabel: "Budgets",
    featureBudgetsValue: "Monthly Limits",
    featureRecurringLabel: "Schedules",
    featureRecurringValue: "Recurring Reminders",
    authSectionAria: "Sign in options",
    cardTitle: "Sign in to DompetKu",
    cardSubtitleDesktop:
      "Sync with Google or jump straight into Demo Mode.",
    cardSubtitleMobile:
      "Sync your finances with Google, or try Demo Mode instantly without an account.",
    orDivider: "or",
    demoBoxTitleMobile: "No sign-up required",
    demoBoxDescDesktop:
      "Demo Mode runs locally in your browser and can be reset anytime.",
    demoBoxDescMobile:
      "Demo Mode runs locally in your browser with ready-to-use sample data.",
    footerLeft: "DompetKu • Personal Finance Tracker (IDR) • Made by tinzz",
    footerRight: "Synced with Supabase Auth and per-account RLS",
  },
  landing: {
    signIn: "Sign In",
    heroTitle: "Track Daily Spending, Stay on Budget.",
    heroSubtitle:
      "Track income, expenses, multi-wallets, monthly budgets, and recurring schedules in one app.",
    demoNote: "Demo Mode runs locally in your browser with no sign-up required.",
    previewTotalBalance: "Total Balance (3 Active Wallets)",
    previewDelta: "+Rp 5.08M",
    previewCashWallet: "Cash",
    previewIncome: "Income",
    previewExpense: "Expense",
    previewBudgetHeading: "Monthly Budget Progress",
    previewBudgetMonth: "Dec 2026",
    previewBudgetFood: "Food & Drinks",
    previewBudgetTransport: "Transport",
    previewBudgetBills: "Bills & Utilities",
    featuresTitle: "Built for clear, honest daily tracking",
    featuresSubtitle:
      "All core features work both in Demo Mode and when your Google account is synced with Supabase.",
    feature1Title: "Multi-Wallets & Transfers",
    feature1Desc:
      "Track Cash, Bank, and E-Wallet balances on one screen. Transfers between wallets are never double-counted as expenses.",
    feature2Title: "Monthly Budgets",
    feature2Desc:
      "Set spending limits per category with clear color-coded health indicators.",
    feature2Safe: "On Track <80%",
    feature2Warn: "80–99%",
    feature2Over: "≥100%",
    feature3Title: "Recurring Reminders",
    feature3Desc:
      "Set up salary, rent, or subscriptions once. When due, confirm with a single click or skip the cycle.",
    feature3ItemTitle: "Internet & WiFi",
    feature3ItemMeta: "Due today • Rp 350.000",
    feature3Confirm: "Confirm",
    feature4Title: "Cash Flow Charts",
    feature4Desc:
      "Monitor 6-month income and expense trends along with top spending categories in crisp tabular Rupiah.",
    feature4TrendLabel: "Last 6 Months Trend",
    feature4In: "In",
    feature4Out: "Out",
    ctaTitle: "Ready to organize your cash flow?",
    ctaDesc:
      "3 wallets, 6 months of history, ready to test without login, or sign in with Google so your personal ledger stays private to your account.",
    footerLeft: "DompetKu • Made by tinzz",
    footerRight: "Built with Next.js, Tailwind CSS, and Supabase",
  },
  onboarding: {
    brandTitle: "DompetKu Initial Setup",
    stepCounter: "Step {step} of 3",
    stepperAria: "Initial setup steps",
    step1Label: "Profile & Categories",
    step2Label: "Wallets",
    step3Label: "Summary",
    step1Title: "Welcome, {name}!",
    step1Subtitle:
      "Pick a profile that best matches your financial routine, then customize the categories you want to start with.",
    step2Title: "Your Wallets",
    step2Subtitle:
      "Add your everyday wallets (Cash, Bank Account, or E-Wallet). Initial balances are optional and can be adjusted later.",
    step3Title: "Setup Summary",
    step3Subtitle:
      "Review your selected wallets and categories before you start tracking in DompetKu.",
    friendFallback: "there",
    chooseProfileHeading: "1. Choose a Quick Profile",
    profileRadiogroupAria: "User financial profile",
    profileEmployeeLabel: "Employee",
    profileEmployeeDesc:
      "Monthly salary, bonuses, routine expenses & daily bills.",
    profileStudentLabel: "Student",
    profileStudentDesc:
      "Allowance, rent, daily meals, transport & education.",
    profileFreelancerLabel: "Freelancer / Self-Employed",
    profileFreelancerDesc:
      "Project or business income, investments, and flexible spending.",
    profileGeneralLabel: "General",
    profileGeneralDesc:
      "Full set of 14 standard categories for all-purpose tracking.",
    customizeCategoriesHeading: "2. Customize Categories ({count} selected)",
    customizeCategoriesHint: "Click chips to toggle on/off",
    expenseCount: "Expenses ({count})",
    incomeCount: "Income ({count})",
    pickProfilePrompt:
      "Choose one of the profiles above to preview a starter category set you can customize.",
    walletIndexLabel: "Wallet #{index}",
    removeWalletAria: "Remove wallet {index}",
    walletNameLabel: "Wallet Name",
    initialBalanceLabel: "Initial Balance",
    optionalLabel: "(Optional)",
    addWalletBtn: "Add Wallet ({count}/{max})",
    totalInitialBalance: "Total Initial Balance ({count} Wallets)",
    walletsToCreate: "Wallets to Create ({count})",
    categoriesToCreate: "Categories to Create ({count})",
    expenseSummaryLabel: "Expenses ({count}):",
    incomeSummaryLabel: "Income ({count}):",
    summaryFootnote:
      "You can add or edit wallets, categories, monthly budgets, and recurring schedules anytime inside the app.",
    selectedProfileLabel: "Profile: {label}",
    continueBtn: "Continue",
    savingBtn: "Saving Setup...",
    finishBtn: "Start Using DompetKu",
    valPickProfile: "Please select one of the profiles above to continue.",
    valMinExpense: "Select at least 1 Expense category.",
    valMinIncome: "Select at least 1 Income category.",
    valMinWallet: "Add at least 1 wallet to start tracking.",
    valWalletNameRequired: "Every wallet must have a name.",
    valWalletNameMax: "Wallet name \"{name}...\" must be at most 60 characters.",
    valWalletNameDup: "Duplicate wallet name \"{name}\". Please use a unique name.",
    valBalanceMin: "Initial balance for \"{name}\" cannot be less than Rp 0.",
    valBalanceMax: "Initial balance for \"{name}\" exceeds the maximum limit.",
    toastReadyTitle: "DompetKu is ready!",
    toastReadyDesc: "{wallets} wallets and {categories} categories have been set up.",
    toastSaveErrorTitle: "Failed to save initial setup.",
    toastSaveErrorFallback: "Please try again shortly.",
  },
};
