# SalesExecutive

SalesExecutive is a responsive field sales management workspace for maintaining dealer records and tracking sales calls, payments and follow-ups.

**Cloudflare Pages:** [https://salesexecutive-8l4.pages.dev](https://salesexecutive-8l4.pages.dev)

## Features

- Dealer master records and searchable shop and salesperson selections
- Sales call outcomes, payment collection and follow-up tracking
- Searchable records directory
- Browser-local record storage (not synchronized across devices)

## Local development

```bash
npm install
npm run dev
```

## Deployment

Cloudflare Pages builds the `main` branch with `CF_PAGES=1 npm run build` and publishes the `out` directory.

## Technology

Next.js, React, TypeScript, Tailwind CSS and Motion.

The repository contains seed records; review them before using the application with real customer data.
