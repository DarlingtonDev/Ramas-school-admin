# The Ramas School Admin Platform

The Ramas School Admin Platform is the internal web application used to manage student records, academic sessions, billing, and payment operations for The Ramas Private School.

## Overview

This platform supports day-to-day school administration workflows, including:

- Secure administrator login
- Session and term-based operations
- Student registration and profile management
- Class configuration and fee setup
- Bill assignment (class bills and new intake rules)
- Payment collection and balance tracking
- Calendar planning for term activities
- Invoice generation for students

## Core Modules

### 1) Authentication and Access

- Admin sign-in and sign-out
- Protected routes for authorized use
- Session-aware navigation

### 2) Session and Term Management

- Academic session creation
- First, Second, and Third term setup
- Active session/term selection for scoped operations

### 3) Student Management

- Student onboarding with complete profile details
- Parent information capture
- Student detail updates and record maintenance
- Student billing and invoice view

### 4) Billing and Finance

- Bill catalog management
- Class-level bill assignment
- New intake bill handling
- Class-specific uniform fee support
- Outstanding and collected finance tracking

### 5) Payments

- Quick payment recording
- Student payment history
- Outstanding balance updates

### 6) Academic Calendar

- Term event planning (start dates, exams, breaks, holidays, end-of-term)

## Environment Setup

Create a `.env.local` file in the project root with:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Database Setup

Use the SQL scripts in the `scripts/` folder based on your environment:

- New database setup:
  - `000_full_schema.sql`
- Existing database upgrades:
  - Apply required incremental scripts up to current version
  - Ensure production security script is applied:
    - `007_harden_rls_for_production.sql`

## Operational Notes

- This platform is intended for authorized school administrative use.
- Database access policies must remain properly configured for authenticated access.
- Credentials and secrets must not be committed to version control.

## Run Commands

- `pnpm dev` - Run development server
- `pnpm build` - Build for production
- `pnpm start` - Run production build
