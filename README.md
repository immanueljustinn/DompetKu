# DompetKu

DompetKu is a personal finance tracker built for Indonesian Rupiah (IDR). You can try it immediately in Demo Mode with sample data stored in your browser, or sign in with Google to sync personal records to a Supabase PostgreSQL database.

Live demo: https://dompetku-tinzz.vercel.app

## How end users access the app

End users do not need a Supabase account or any technical setup. The developer who deploys DompetKu configures one Supabase project as the shared backend. Visitors can click **Try Demo Mode** to test the app locally, or click **Sign in with Google** to create an isolated personal account.

## Features

- Dashboard with four summary cards (total balance, income, expense, net cash flow), a 6-month cash flow trend chart, a category spending breakdown chart, due recurring reminders, budget progress, and the 5 most recent transactions.
- Multi-wallet management for cash, bank, and e-wallet accounts, including archive/delete actions and wallet-to-wallet transfers that do not count toward income or expense totals.
- Transaction recording and history with filters for month, type, wallet, category, and note search, plus a detail modal and delete confirmation dialog.
- Custom income and expense categories with icon and color pickers; categories already referenced by transactions are protected and can only be archived.
- Monthly budgets per expense category with color-coded progress (`<80%`, `80-99%`, and `>=100%`) and a copy-from-previous-month action.
- Recurring schedules (`daily`, `weekly`, `monthly`, `yearly`) with a due-items queue where you can confirm and record a transaction or skip the cycle.
- Global balance privacy toggle that masks amounts as `Rp ••••••` and syncs across browser tabs through `localStorage`.
- Light, dark, and system themes, along with Indonesian and English UI translations.
- Export to JSON backup and Excel (`.xlsx`) reports.
- Three-step onboarding wizard (profile preset, categories, and initial wallets) for new Google accounts.

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js `16.5.3` (App Router, `src/proxy.ts`), React `19.3.1`, TypeScript 5 |
| Styling and UI | Tailwind CSS `4.3.3`, shadcn (`@base-ui/react`), Lucide React, `next-themes` |
| Fonts | `Outfit`, `Hanken Grotesk`, `Source Code Pro` (`next/font/google`) |
| Charts and motion | Recharts `3.11.3`, Motion, GSAP, Lenis |
| Forms and validation | React Hook Form, Zod 4, `@hookform/resolvers`, `date-fns`, `sonner` |
| Auth and database | Supabase (`@supabase/supabase-js`, `@supabase/ssr`, PostgreSQL with Row Level Security) |
| Spreadsheet export | `write-excel-file` |

## Project structure

```text
.
├── docs/                  # PRD, design system notes, and task checklist
├── src/
│   ├── app/               # App Router pages, (main) shell, and /auth/callback route
│   ├── components/        # Feature views, dialogs, layout shell, and UI primitives
│   ├── lib/
│   │   ├── data/          # Repository interface, DemoRepository, SupabaseRepository
│   │   ├── i18n/          # Indonesian and English message dictionaries
│   │   └── supabase/      # Browser, server, and session proxy helpers
│   ├── types/             # Shared TypeScript finance domain types
│   └── proxy.ts           # Next.js 16 session refresh and route guard
└── supabase/
    └── migrations/
        └── 001_initial_schema.sql
```

## Run locally

You need Node.js and npm installed.

```bash
git clone https://github.com/immanueljustinn/DompetKu.git
cd DompetKu
npm install
```

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

If you only want to test Demo Mode, you can leave the Supabase variables empty and start the dev server right away. To test Google sign-in, complete the Supabase setup below first.

```bash
npm run dev
```

Open `http://localhost:3000`.

Available scripts:

```bash
npm run dev    # Start development server
npm run build  # Build production bundle
npm run start  # Start production server
npm run lint   # Run ESLint
```

## Set up Supabase (for developers and self-hosting)

Only the developer deploying DompetKu completes these steps, and only once per deployment.

1. Create a Supabase project and copy your project URL and anon key from **Project Settings > API** into `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

2. Open the Supabase **SQL Editor**, paste the contents of `supabase/migrations/001_initial_schema.sql`, and run it. The migration creates 6 tables (`profiles`, `wallets`, `categories`, `recurring_schedules`, `transactions`, `budgets`), indexes, triggers that sync wallet balances and create user profiles on signup, and RLS policies scoped to `auth.uid() = user_id`.

3. In Google Cloud Console, create an OAuth Client ID and add your Supabase callback URL as an Authorized Redirect URI:

```text
https://<project-ref>.supabase.co/auth/v1/callback
```

4. In Supabase **Authentication > Providers**, enable **Google** and paste the Client ID and Client Secret.

5. In Supabase **Authentication > URL Configuration**, set your Site URL (`http://localhost:3000` for local development) and add your redirect URLs:

```text
http://localhost:3000/auth/callback
https://<your-vercel-domain>/auth/callback
```

## Deploy to Vercel

1. Push this repository to GitHub and import it into Vercel.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the project Environment Variables.
3. Deploy the project.
4. Return to Supabase **Authentication > URL Configuration**, update the Site URL to your production Vercel domain, and verify `https://<your-vercel-domain>/auth/callback` is listed under Redirect URLs.

## Data storage and account isolation

Both modes share the same repository interface defined in `src/lib/data/`. Demo Mode uses `DemoRepository`, which reads and writes to `localStorage` and sets the `dompetku_demo` cookie so the route guard lets visitors browse the app without signing in. Authenticated sessions use `SupabaseRepository` with cookie-based auth refreshed inside `src/proxy.ts`. Every table in PostgreSQL enforces Row Level Security (`auth.uid() = user_id`), so each Google account can only read and modify its own records.
