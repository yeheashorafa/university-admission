# University Admission Frontend

A modern frontend application for a university admission system, built with **Next.js**, **TypeScript**, **Tailwind CSS**, and **React Query**.

This project provides a complete user interface for student admission workflows and admin management dashboards. It is prepared for integration with a Laravel backend API.

---

## Project Overview

The University Admission Frontend is designed to support the full admission process for students and administrators.

Students can browse programs, create an account, submit applications, upload documents, track admission status, and receive notifications.

Administrators can manage applications, review documents, handle manual review cases, manage users, configure programs, admission cycles, reports, settings, and legal policies.

---

## Main Features

### Student Portal

- Landing page
- Login and registration
- OTP verification flow
- Forgot and reset password pages
- Student dashboard
- Programs listing
- Program details page
- Admission application form
- Application submitted success page
- Document upload page
- Application status tracking
- Student profile page
- Student notifications page
- Unauthorized page
- Not found page

### Admin Portal

- Admin dashboard
- Applications list
- Application details
- Manual review page
- Document verification page
- Admin notifications
- Users management
- Programs management
- Admission cycles management
- Reports page
- Settings page
- Legal policies management

### Technical Features

- Next.js App Router
- TypeScript
- Tailwind CSS v4
- Responsive layouts
- Dark and light mode
- RTL-ready structure
- Multi-language routing support
- React Query setup
- Axios API client
- Auth store using Zustand
- Role guards for admin and student areas
- Loading and error pages
- API services structure ready for backend integration

---

## Tech Stack

- **Next.js 16**
- **React 19**
- **TypeScript**
- **Tailwind CSS v4**
- **React Query**
- **Axios**
- **Zustand**
- **next-intl**
- **Lucide React**
- **Sonner**
- **Radix UI**
- **shadcn/ui compatible setup**

---

## Project Structure

```txt
src/
  app/
    [locale]/
      admin/
      application/
      dashboard/
      documents/
      login/
      notifications/
      profile/
      programs/
      register/
      status/
      unauthorized/
    globals.css

  components/
    auth/
    common/
    layouts/
    providers/
    shared/
    ui/

  constants/
    query-keys.ts
    routes.ts

  features/
    admin/
    application/
    application-submitted/
    auth/
    dashboard/
    documents/
    landing/
    notifications/
    profile/
    programs/
    status/
    unauthorized/
    not-found/

  hooks/
    queries/
    use-auth.ts
    use-logout.ts

  i18n/
    routing.ts

  lib/
    api-client.ts
    api-error.ts
    auth-helpers.ts
    fonts.ts
    utils.ts

  services/
    admin.service.ts
    admin-programs.service.ts
    admin-users.service.ts
    application.service.ts
    auth.service.ts
    documents.service.ts
    health.service.ts
    notifications.service.ts
    profile.service.ts
    programs.service.ts

  stores/
    auth.store.ts

  types/
    api.ts

---

## Known Backend Integration Gaps

The following endpoints are referenced by the frontend but are **not documented** in
the backend's `docs/api.md` (the canonical API reference). They are flagged in code with
`PENDING_BACKEND_API` / `Backend Gap` comments and currently have no verified contract:

- **`POST /auth/verify-otp`** (`src/services/auth.service.ts`) — the documented auth flow
  uses email verification, not OTP. Confirm whether this endpoint exists before wiring the
  verify-OTP page.
- **`POST /student/profile/password`** (`src/services/profile.service.ts`) — the change
  password endpoint path is not in the docs; verify the exact route.
- **`GET /public/application-types`** (`src/lib/api/endpoints.ts`,
  `src/services/public-catalog.service.ts`) — there is no public route documented; only
  `GET /admin/application-types` exists. The public catalog call is currently disabled.
- **Reports export (PDF/Excel)** — `RecentExportsCard` is static mock data; no export
  endpoint is documented.

When the backend confirms these routes, replace the `PENDING_BACKEND_API` stubs with the
real calls following the patterns in `src/services/admin.service.ts` and
`src/hooks/queries/use-admin-queries.ts`.

## Hydration warning in development (`cz-shortcut-listen`)

The dev overlay may report a hydration mismatch whose only difference is
`cz-shortcut-listen="true"` on `<body>`. A browser extension (ColorZilla) adds that attribute before
React loads; the HTML sent by the server does not contain it. It is not a bug in this app: check in a
browser profile without extensions before investigating. A mismatch that lists anything else is ours.
