# Tech Stack

## Framework & runtime
- **Next.js 16** with the App Router (`src/app`), React Server Components enabled (`rsc: true` in `components.json`).
- **React 19** + **TypeScript 5** (strict mode).
- Module resolution: `bundler`. Path alias `@/*` → `./src/*`.

## Styling & UI
- **Tailwind CSS v4** via `@tailwindcss/postcss` (no `tailwind.config.*` — config is CSS-driven in `src/app/globals.css` using `@theme inline` and CSS variables).
- **shadcn/ui** (style: `radix-nova`, base color: `neutral`, CSS variables enabled). Components live in `src/components/ui`.
- **Radix UI** primitives, **lucide-react** icons, **tw-animate-css**, **next-themes**, **sonner** for toasts.
- `cn()` helper in `src/lib/utils.ts` (clsx + tailwind-merge) is the standard way to compose class names.

## Forms & validation
- **react-hook-form** + **zod** are available for form/validation work. Prefer them over hand-rolled state for new forms.

## Payments
- **stripe** (server SDK) — singleton in `src/lib/stripe.ts`. Throws on missing `STRIPE_SECRET_KEY`.
- **@stripe/stripe-js** + **@stripe/react-stripe-js** — `stripePromise` exported from `src/lib/stripe-client.ts`.
- Webhook route disables Next body parsing and verifies signatures using `STRIPE_WEBHOOK_SECRET`.

## Required env vars
- `STRIPE_SECRET_KEY` — server-side Stripe key.
- `STRIPE_WEBHOOK_SECRET` — webhook signature verification.
- `STRIPE_PRICE_ID` — price used by the payment page.
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` — client-side Stripe key.
- `NEXT_PUBLIC_APP_URL` — base URL used in `return_url` after payment confirmation.

## Package manager
- **pnpm** (lockfile: `pnpm-lock.yaml`, `pnpm-workspace.yaml` present). Use `pnpm` for installs.

## Common commands

```bash
pnpm install            # install deps
pnpm dev                # start Next.js dev server
pnpm build              # production build
pnpm start              # run the built app
pnpm lint               # ESLint (next/core-web-vitals + next/typescript configs)
pnpm dlx shadcn@latest add <component>   # add a shadcn/ui component
```

Note: do not run `pnpm dev` from automated tooling — it is long-running.

## Conventions
- Server-only code (Stripe secret SDK, webhook handling) stays in `src/app/api/**` route handlers or `src/lib/stripe.ts`. Never import `src/lib/stripe.ts` from client components.
- Client components must declare `'use client'` at the top of the file (see `PaymentShell`, `StripePaymentForm`, hooks).
- API routes return `NextResponse.json(...)` and validate required body fields with explicit 400 responses.
- Treat env vars on the server with `process.env.X!` only after a guard or where misconfig should fail loudly.
