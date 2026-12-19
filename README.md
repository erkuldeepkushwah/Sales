# SalesExecutive

SalesExecutive is a responsive field sales management workspace for maintaining dealer records and tracking sales calls, payments and follow-ups.

**Cloudflare Pages:** [https://salesexecutive-8l4.pages.dev](https://salesexecutive-8l4.pages.dev)

## Features

- Dealer master records and searchable shop and salesperson selections
- Sales call outcomes, payment collection and follow-up tracking
- Searchable records directory
- Firebase Authentication with mobile-number/password login and Cloudflare D1 shared record synchronization

## Local development

```bash
npm install
npm run dev
```

## Deployment

Cloudflare Pages builds the `main` branch with `CF_PAGES=1 npm run build` and publishes the `out` directory.

## Firebase Authentication

Sales login uses the named Firebase app for project `sarkpe-d64ec`. In the Firebase console, enable Authentication → Sign-in method → Email/Password. The UI uses mobile numbers and passwords; internally each 10-digit mobile maps to a Sales-specific synthetic email. These numbers are not SMS-verified. Old browser-only accounts need to sign up again; business data remains in D1. Password recovery requires an administrator because the synthetic email cannot receive reset links.

The Pages API requires a valid Sales Firebase ID token. Registered Sales accounts continue to share the existing D1 records; this is not role-based access control. Google Sheets authorization uses its separate existing Firebase app.

## Technology

Next.js, React, TypeScript, Tailwind CSS and Motion.

The repository contains seed records; review them before using the application with real customer data.
