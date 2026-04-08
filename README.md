# Ramas Admin

School administration app for managing terms, students, classes, bills, calendar events, and payments.

## Stack

- Next.js (App Router)
- TypeScript
- Tailwind CSS
- Supabase (Auth, Postgres, Storage)

## Features

- Admin login with Supabase email/password auth
- Session and term selection workflow
- Term calendar with key events
- Student registration with guardian profile fields
- Global bill catalog + class-level bill assignment
- Auto fee breakdown at registration
- Payment recording and history table
- Printable student invoice

## Local setup

1. Install dependencies:
   - `pnpm install`
2. Create environment file:
   - `.env.local`
3. Add required keys:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Run dev server:
   - `pnpm dev`

## Database scripts

Run scripts in order from the `scripts/` folder based on your environment state:

- `001_create_tables.sql`
- `002_term_tables.sql`
- `003_billing_and_student_profile.sql`
- `004_global_bills_and_class_links.sql`
- `005_remove_other_expenses.sql`

For existing projects, apply only the scripts that have not already been applied.

## Security notes

- Do **not** commit `.env.local` or any secret keys.
- Keep Supabase service-role keys out of frontend code.
- Rotate credentials immediately if any key is exposed.
- Review SQL changes before running in production.
- Use least privilege for database and storage policies.

## Deployment checklist

- Confirm auth works and protected routes redirect correctly.
- Confirm active term/session cookies are set and read correctly.
- Verify bill totals and payment balances in a staging environment.
- Recheck RLS and storage access policies before go-live.

## Scripts

- `pnpm dev` - start development server
- `pnpm build` - build for production
- `pnpm start` - run production build
