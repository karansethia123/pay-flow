# Project Structure

```
src/
  app/                          # Next.js App Router
    layout.tsx                  # Root layout, font setup (Geist, Nunito Sans, Montserrat)
    page.tsx                    # Landing page
    globals.css                 # Tailwind v4 + shadcn theme tokens (CSS-driven config)
    payment/
      page.tsx                  # /payment route — server component, mounts <PaymentShell>
    api/                        # Route handlers (server-only)
      check-user/route.ts       # POST: lookup Stripe customer by email + phone
      upsert-customer/route.ts  # POST: create or update a Stripe customer
      create-subscription/route.ts  # POST: create subscription, return client_secret
      webhooks/route.ts         # POST: verify + handle Stripe webhook events
  components/
    PaymentShell.tsx            # Top-level client component, owns email/phone/clientSecret state, mounts <Elements>
    ContactFields.tsx           # Email + phone inputs, triggers user check on blur
    StripePaymentForm.tsx       # PaymentElement + submit, calls prepareSubscription + confirmPayment
    SubmitButton.tsx            # Submit button with loading state
    UserStatusBanner.tsx        # Status banner driven by useUserCheck status
    ui/                         # shadcn/ui primitives — do not edit by hand; regenerate via shadcn CLI
  hooks/
    useUserCheck.ts             # Client hook: calls /api/check-user, tracks status, aborts in-flight requests
    useSubscription.ts          # Client hook: upsert customer + create subscription, returns client_secret
  lib/
    stripe.ts                   # Server-side Stripe singleton (uses STRIPE_SECRET_KEY)
    stripe-client.ts            # Browser-side stripePromise (loadStripe with publishable key)
    utils.ts                    # cn() helper, exported priceId constant
public/                         # Static assets (svgs)
```

## Organization rules

- **Routing**: pages and route handlers live under `src/app/**`. API endpoints are colocated under `src/app/api/<name>/route.ts`.
- **Components**: feature components live directly under `src/components/`. Reusable shadcn primitives live under `src/components/ui/`. Use PascalCase filenames matching the exported component name.
- **Hooks**: under `src/hooks/`, named `useXxx.ts`. Always client-side (`'use client'`).
- **Lib**: small, focused modules under `src/lib/`. Server-only modules (e.g. `stripe.ts`) must not be imported by client components.
- **Path alias**: prefer `@/components/...`, `@/hooks/...`, `@/lib/...` over relative paths.
- **Imports**: server SDKs (`stripe`) only in `src/lib/stripe.ts` and `src/app/api/**`. Client SDKs (`@stripe/react-stripe-js`, `@stripe/stripe-js`) only in client components.

## Component composition pattern (current payment flow)

`PaymentShell` is the orchestrator: it owns shared state (email, phone, clientSecret, customerId via `useUserCheck`) and mounts `<Elements>` once. Children receive narrow props and report back through callbacks (e.g. `onClientSecret`, `onEmailChange`). Follow this pattern when adding new flows: keep cross-cutting state in a single shell component, and keep child components purely presentational where possible.

## Adding new code

- New API endpoint → `src/app/api/<name>/route.ts`, validate inputs, return `NextResponse.json`.
- New client hook → `src/hooks/useXxx.ts` with `'use client'`.
- New shadcn/ui component → `pnpm dlx shadcn@latest add <name>` (writes to `src/components/ui/`).
- New feature component → `src/components/<Name>.tsx`, add `'use client'` if it uses state, effects, or browser APIs.
